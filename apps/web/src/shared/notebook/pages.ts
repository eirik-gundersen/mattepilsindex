import { useMemo } from 'react'
import { fileId, type FileStore } from '#/shared/state/files'
import { useHydrated, type Row, type Store } from '#/shared/state/store'
import { splitMath } from './splitMath'

/** En notatside. `blocks` er dokumentet fra editoren (BlockNote), som JSON. */
export type Page = {
  title: string
  icon?: string
  blocks: unknown[]
  createdAt: number
  /** Lagt i papirkurven (ms). */
  trashedAt?: number
}

export type NotePage = Row<Page>

/** Det vi bruker av blokkene. Editoren eier formatet, så alt er valgfritt. */
export type Inline = { type: string; text?: string; href?: string; styles?: Record<string, unknown>; content?: Inline[]; props?: { tex?: string } }
export type Block = { type?: string; props?: Record<string, unknown>; content?: Inline[] | { rows?: { cells?: unknown[] }[] }; children?: Block[] }

export const UNTITLED = 'Uten tittel'
export const TRASH_DAYS = 30

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function createNotebook({ code, store, files, onPageCreated }: {
  code: string
  store: Store
  files: FileStore
  onPageCreated?: () => void
}) {
  const usePage = (id: string) => store.useRow<Page>('pages', id)

  /** Sidene som ikke er i papirkurven, sist endret først, og de som er det. */
  function usePages(): { pages: NotePage[]; trash: NotePage[] } {
    const hydrated = useHydrated()
    const rows = store.useRows<Page>('pages')
    return useMemo(() => {
      const list = hydrated ? [...rows].sort((a, b) => b.updatedAt - a.updatedAt) : []
      return { pages: list.filter((p) => !p.trashedAt), trash: list.filter((p) => p.trashedAt) }
    }, [hydrated, rows])
  }

  function createPage(init: Partial<Page> = {}): string {
    const id = newId()
    store.put<Page>('pages', id, { title: '', blocks: [], ...init, createdAt: Date.now() })
    return id
  }

  /** En tom side, laget av brukeren. */
  function newPage(): string {
    onPageCreated?.()
    return createPage()
  }

  function savePage(id: string, patch: Partial<Page>) {
    // En ventende editorlagring kan komme etter at siden er slettet i en annen fane.
    if (store.row<Page>('pages', id)) store.put<Page>('pages', id, patch)
  }
  const trashPage = (id: string) => store.put<Page>('pages', id, { trashedAt: Date.now() })
  const restorePage = (id: string) => store.put<Page>('pages', id, { trashedAt: undefined })

  /** Sletter siden for godt, og bildene ingen andre sider bruker. */
  async function deletePage(id: string) {
    store.remove('pages', id)
    await pruneFiles()
  }

  /** Sider som har ligget i papirkurven lenger enn TRASH_DAYS, slettes. */
  async function emptyOldTrash(now = Date.now()) {
    const old = store.rows<Page>('pages').filter((p) => p.trashedAt && now - p.trashedAt > TRASH_DAYS * 864e5)
    for (const p of old) store.remove('pages', p.id)
    if (old.length) await pruneFiles()
  }

  // En import må lagre bildene og siden før opprydding kan se etter ubrukte filer.
  let fileWrites = Promise.resolve()
  function withFileWrites<T>(write: () => Promise<T>): Promise<T> {
    const result = fileWrites.then(write)
    fileWrites = result.then(() => {}, () => {})
    return result
  }

  async function pruneFiles() {
    try {
      await withFileWrites(() => files.prune(store.rows<Page>('pages').flatMap((p) => fileRefs(p.blocks as Block[]))))
    } catch {}
  }

  /** Typen for blokker som dras fra samlingen. */
  const BLOCKS_MIME = `application/x-${code}-blocks`

  const INSERT = `${code}:sett-inn`
  /** Ber editoren på siden som er åpen, sette inn blokkene der man sist skrev. */
  const insertIntoPage = (blocks: Block[]) => window.dispatchEvent(new CustomEvent(INSERT, { detail: blocks }))
  /** Lytter etter «Sett inn». Gir en funksjon som slutter å lytte. */
  function onInsert(fn: (blocks: Block[]) => void) {
    const h = (e: Event) => fn((e as CustomEvent<Block[]>).detail)
    window.addEventListener(INSERT, h)
    return () => window.removeEventListener(INSERT, h)
  }

  return {
    files, usePage, usePages, createPage, newPage, savePage, trashPage, restorePage, deletePage, emptyOldTrash,
    BLOCKS_MIME, insertIntoPage, onInsert, withFileWrites,
  }
}

export type Notebook = ReturnType<typeof createNotebook>

/** Referansene til lagrede filer («fil:<id>») i blokkene. */
export function fileRefs(blocks: Block[] = []): string[] {
  const out: string[] = []
  const walk = (bs: Block[]) => {
    for (const b of bs) {
      const url = b.props?.url
      if (typeof url === 'string' && fileId(url)) out.push(url)
      if (b.children) walk(b.children)
    }
  }
  walk(blocks)
  return out
}

function inlineText(content: Inline[] = []): string {
  return content
    .map((c) => (c.type === 'text' ? (c.text ?? '') : c.type === 'link' ? inlineText(c.content) : c.props?.tex ? `$${c.props.tex}$` : ''))
    .join('')
}

/** Teksten i blokkene, én linje per blokk. Til søk og forhåndsvisning. */
export function blocksText(blocks: Block[] = []): string {
  const lines: string[] = []
  const walk = (bs: Block[]) => {
    for (const b of bs) {
      if (Array.isArray(b.content)) lines.push(inlineText(b.content))
      else if (b.content?.rows) for (const r of b.content.rows) lines.push((r.cells ?? []).map((c) => inlineText(cellContent(c))).join(' | '))
      if (b.type === 'formula' && typeof b.props?.tex === 'string') lines.push(`$$${b.props.tex}$$`)
      if (typeof b.props?.caption === 'string' && b.props.caption) lines.push(b.props.caption)
      if (b.children) walk(b.children)
    }
  }
  walk(blocks)
  return lines.filter((l) => l.trim()).join('\n')
}

const cellContent = (c: unknown): Inline[] => (Array.isArray(c) ? c : ((c as { content?: Inline[] })?.content ?? []))

/** Tekst med $…$ til innholdet i en blokk: tekst og formler. */
export function textToInline(text: string): Inline[] {
  return splitMath(text).flatMap((p): Inline[] =>
    p.math ? [{ type: 'math', props: { tex: p.tex } }] : p.text ? [{ type: 'text', text: p.text, styles: {} }] : [],
  )
}

/** Én blokk per avsnitt, og egen formelblokk for $$…$$ alene på en linje. */
export function textToBlocks(text: string): Block[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n\s*|\n(?=\s*[-*] )/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => {
      const display = /^(\$\$|\\\[)([\s\S]+)(\$\$|\\\])$/.exec(para)
      if (display) return { type: 'formula', props: { tex: display[2].trim() } }
      const bullet = /^[-*] (.*)$/s.exec(para)
      return { type: bullet ? 'bulletListItem' : 'paragraph', content: textToInline((bullet ? bullet[1] : para).replace(/\n/g, ' ')) }
    })
}

// ── Dra og slipp, og «Sett inn» ──
// Et notat som dras inn i editoren, er HTML editoren kjenner igjen: formler som .nb-math og .nb-formula med TeX i
// data-tex (se schema.tsx). «Sett inn» sender blokkene til editoren på siden som er åpen.

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

function inlineHtml(content: Inline[] = []): string {
  return content
    .map((c) => {
      if (c.type === 'text') return esc(c.text ?? '')
      if (c.type === 'link') return `<a href="${esc(c.href ?? '')}">${inlineHtml(c.content)}</a>`
      if (c.type === 'math') return `<span class="nb-math" data-tex="${esc(c.props?.tex ?? '')}">${esc(`$${c.props?.tex ?? ''}$`)}</span>`
      return ''
    })
    .join('')
}

export function blocksToHtml(blocks: Block[]): string {
  return blocks
    .map((b) => {
      const inner = Array.isArray(b.content) ? inlineHtml(b.content) : ''
      const level = Number(b.props?.level ?? 2)
      if (b.type === 'heading') return `<h${level}>${inner}</h${level}>`
      if (b.type === 'quote') return `<blockquote>${inner}</blockquote>`
      if (b.type === 'bulletListItem') return `<ul><li>${inner}</li></ul>`
      if (b.type === 'formula') return `<div class="nb-formula" data-tex="${esc(String(b.props?.tex ?? ''))}">${esc(`$$${String(b.props?.tex ?? '')}$$`)}</div>`
      return `<p>${inner}</p>`
    })
    .join('')
}

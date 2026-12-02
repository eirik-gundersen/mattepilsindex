// Notatsidene (samlingen «pages»). Innholdet er blokkene fra editoren som JSON. Editoren selv ligger i
// components/notes/, og lastes bare på notatsidene. Her er det som ikke trenger den: lagring, søk og
// sider laget av sidenotater.
import { useMemo } from 'react'
import { useHydrated, type Row } from '#/shared/state/store'
import { fileId } from '#/shared/state/files'
import { trackPageCreated } from './analytics'
import { splitMath } from './noteFormat'
import type { SideNote } from './notes'
import { files, store, type Page } from './store'
import { formatTime } from './time'

export type NotePage = Row<Page>

/** Det vi bruker av blokkene. Editoren eier formatet, så alt er valgfritt. */
export type Inline = { type: string; text?: string; href?: string; styles?: Record<string, unknown>; content?: Inline[]; props?: { tex?: string } }
export type Block = { type?: string; props?: Record<string, unknown>; content?: Inline[] | { rows?: { cells?: unknown[] }[] }; children?: Block[] }

export const UNTITLED = 'Uten tittel'
export const TRASH_DAYS = 30

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** Sidene som ikke er i papirkurven, sist endret først, og de som er det. */
export function usePages(): { pages: NotePage[]; trash: NotePage[] } {
  const hydrated = useHydrated()
  const rows = store.useRows<Page>('pages')
  return useMemo(() => {
    const list = hydrated ? [...rows].sort((a, b) => b.updatedAt - a.updatedAt) : []
    return { pages: list.filter((p) => !p.trashedAt), trash: list.filter((p) => p.trashedAt) }
  }, [hydrated, rows])
}

export function createPage(init: Partial<Page> = {}): string {
  const id = newId()
  store.put<Page>('pages', id, { title: '', blocks: [], ...init, createdAt: Date.now() })
  return id
}

/** En tom side, laget av brukeren. */
export function newPage(): string {
  trackPageCreated(null)
  return createPage()
}

export const savePage = (id: string, patch: Partial<Page>) => store.put<Page>('pages', id, patch)
export const trashPage = (id: string) => store.put<Page>('pages', id, { trashedAt: Date.now() })
export const restorePage = (id: string) => store.put<Page>('pages', id, { trashedAt: undefined })

/** Sletter siden for godt, og bildene ingen andre sider bruker. */
export async function deletePage(id: string) {
  store.remove('pages', id)
  await pruneFiles()
}

/** Sider som har ligget i papirkurven lenger enn TRASH_DAYS, slettes. */
export async function emptyOldTrash(now = Date.now()) {
  const old = store.rows<Page>('pages').filter((p) => p.trashedAt && now - p.trashedAt > TRASH_DAYS * 864e5)
  for (const p of old) store.remove('pages', p.id)
  if (old.length) await pruneFiles()
}

async function pruneFiles() {
  try {
    await files.prune(store.rows<Page>('pages').flatMap((p) => fileRefs(p.blocks as Block[])))
  } catch {}
}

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

const txt = (text: string): Inline => ({ type: 'text', text, styles: {} })
const link = (text: string, href: string): Inline => ({ type: 'link', href, content: [txt(text)] })

/** Et sidenotat: sitatet og teksten. */
export function sideNoteBlocks(n: Pick<SideNote, 'quote' | 'text'>): Block[] {
  return [...(n.quote ? [{ type: 'quote', content: textToInline(n.quote) }] : []), ...textToBlocks(n.text)]
}

/** Lenken til et tidspunkt i en video. */
export const videoHref = (video: string, at?: number) => `/video/${video}${at === undefined ? '' : `?t=${Math.floor(at)}`}`

/**
 * Et videonotat: lenke til tidspunktet først i avsnittet, så teksten. Med `title` står videoen i lenken, så notatet
 * gir mening alene.
 */
export function commentBlocks(c: { video: string; at?: number; text: string }, title?: string): Block[] {
  const label = [c.at === undefined ? '' : formatTime(c.at), title ?? ''].filter(Boolean).join(' · ') || 'Video'
  const [first, ...rest] = textToBlocks(c.text)
  const head = link(label, videoHref(c.video, c.at))
  if (first?.type === 'paragraph' && Array.isArray(first.content)) return [{ type: 'paragraph', content: [head, txt('  '), ...first.content] }, ...rest]
  return [{ type: 'paragraph', content: [head] }, ...(first ? [first] : []), ...rest]
}

/** Et øvingsforsøk med notat: temaet og vurderingen, så notatet. */
export function attemptBlocks(a: { topic: string; bredde: number; dybde: number; kommunikasjon: number; note?: string }, label: string): Block[] {
  return [
    { type: 'paragraph', content: [link(label, `/tema/${a.topic}`), txt(` · bredde ${a.bredde}, dybde ${a.dybde}, kommunikasjon ${a.kommunikasjon}`)] },
    ...textToBlocks(a.note ?? ''),
  ]
}

/** Overskrift med lenke, og blokkene under. Til «Lag side». */
export const section = (title: string, href: string, blocks: Block[]): Block[] => [{ type: 'heading', props: { level: 2 }, content: [link(title, href)] }, ...blocks]

/**
 * Sidenotatene som blokker: en overskrift med lenke per side, og sitat og notat under. `label` gir navnet på siden.
 * Rekkefølgen er den notatene ble skrevet i.
 */
export function notesToBlocks(notes: SideNote[], label: (page: string, section?: string) => string): Block[] {
  const pages = [...new Set([...notes].sort((a, b) => a.createdAt - b.createdAt).map((n) => n.page))]
  return pages.flatMap((page) =>
    section(
      label(page),
      page,
      notes
        .filter((n) => n.page === page)
        .sort((a, b) => a.createdAt - b.createdAt)
        .flatMap(sideNoteBlocks),
    ),
  )
}

// ── Dra og slipp, og «Sett inn» ──
// Et notat som dras inn i editoren, er HTML editoren kjenner igjen: formler som .nb-math og .nb-formula med TeX i
// data-tex (se components/notes/schema.tsx). «Sett inn» sender blokkene til editoren på siden som er åpen.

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

/** Typen for blokker som dras fra samlingen. */
export const BLOCKS_MIME = 'application/x-ttt4265-blocks'

const INSERT = 'ttt4265:sett-inn'
/** Ber editoren på siden som er åpen, sette inn blokkene der man sist skrev. */
export const insertIntoPage = (blocks: Block[]) => window.dispatchEvent(new CustomEvent(INSERT, { detail: blocks }))
/** Lytter etter «Sett inn». Gir en funksjon som slutter å lytte. */
export function onInsert(fn: (blocks: Block[]) => void) {
  const h = (e: Event) => fn((e as CustomEvent<Block[]>).detail)
  window.addEventListener(INSERT, h)
  return () => window.removeEventListener(INSERT, h)
}

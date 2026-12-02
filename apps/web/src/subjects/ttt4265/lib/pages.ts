// Notatsidene (samlingen «pages»). Innholdet er blokkene fra editoren som JSON. Editoren selv ligger i
// components/notes/, og lastes bare på notatsidene. Her er det som ikke trenger den: lagring, søk og
// sider laget av sidenotater.
import { useMemo } from 'react'
import { useHydrated, type Row } from '#/shared/state/store'
import { fileId } from '#/shared/state/files'
import { splitMath } from './noteFormat'
import type { SideNote } from './notes'
import { files, store, type Page } from './store'

export type NotePage = Row<Page>

/** Det vi bruker av blokkene. Editoren eier formatet, så alt er valgfritt. */
type Inline = { type: string; text?: string; href?: string; styles?: Record<string, unknown>; content?: Inline[]; props?: { tex?: string } }
type Block = { type?: string; props?: Record<string, unknown>; content?: Inline[] | { rows?: { cells?: unknown[] }[] }; children?: Block[] }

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

/**
 * Sidenotatene som blokker: en overskrift med lenke per side, og sitat og notat under. `label` gir navnet på siden.
 * Rekkefølgen er den notatene ble skrevet i.
 */
export function notesToBlocks(notes: SideNote[], label: (page: string, section?: string) => string): Block[] {
  const pages = [...new Set([...notes].sort((a, b) => a.createdAt - b.createdAt).map((n) => n.page))]
  return pages.flatMap((page) => [
    { type: 'heading', props: { level: 2 }, content: [{ type: 'link', href: page, content: [{ type: 'text', text: label(page), styles: {} }] }] },
    ...notes
      .filter((n) => n.page === page)
      .sort((a, b) => a.createdAt - b.createdAt)
      .flatMap((n): Block[] => [...(n.quote ? [{ type: 'quote', content: textToInline(n.quote) }] : []), ...textToBlocks(n.text)]),
  ])
}

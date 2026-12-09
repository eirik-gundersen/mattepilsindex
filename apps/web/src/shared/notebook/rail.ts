// Oppføringene i samlingen på notatsidene (NotesRail.tsx): sidenotater og videonotater som grupper. Egen fil uten
// React, så den kan testes. Faget kan legge til egne oppføringer (TTT4265: øvingen).
import { noteToHtml, quoteToHtml } from '#/shared/sidenotes/noteFormat'
import type { SideNote, SideNotesApi } from '#/shared/sidenotes/notes'
import type { Row } from '#/shared/state/store'
import type { Comment } from '#/shared/video/comments'
import { formatTime } from '#/shared/video/time'
import { commentBlocks, sideNoteBlocks } from './notes'
import type { Block } from './pages'

export type RailItem = {
  id: string
  kind: string
  /** Det som vises, som HTML (escapet). */
  html: string
  meta?: string
  /** Notatet alene, med lenke til der det kom fra, til «Sett inn» og dra. */
  blocks: Block[]
  /** Notatet under en overskrift for gruppen, til «Lag side». */
  inGroup: Block[]
  at: number
  /** Tidspunkt i videoen. */
  pos?: number
  open: () => void
}
/** `href` er stien med fag, f.eks. «/tdt4160/tema/4». */
export type RailGroup = { key: string; kind: string; title: string; href: string; items: RailItem[]; at: number }
export type RailEntry = { group: Omit<RailGroup, 'items' | 'at'>; item: RailItem }

export const when = (ms: number) => new Date(ms).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })

/** Sidenotatene, gruppert på siden de hører til. `go` går til en sti med fag. */
export function sideNoteEntries(notes: SideNote[], api: SideNotesApi, label: (page: string) => string, go: (path: string) => void): RailEntry[] {
  return notes.map((n) => {
    const title = label(n.page)
    return {
      group: { key: `side:${n.page}`, kind: 'side', title, href: api.pathOf(n.page) },
      item: {
        id: n.id,
        kind: 'side',
        html: (n.quote ? `<blockquote class="sn-quote">${quoteToHtml(n.quote)}</blockquote>` : '') + (n.text ? `<div class="sn-noted">${noteToHtml(n.text)}</div>` : ''),
        meta: `${when(n.createdAt)}${n.done ? ' · ferdig' : ''}`,
        blocks: [{ type: 'paragraph', content: [{ type: 'link', href: n.page, content: [{ type: 'text', text: title, styles: {} }] }] }, ...sideNoteBlocks(n)],
        inGroup: sideNoteBlocks(n),
        at: n.createdAt,
        open: () => {
          api.showNoteOnPage(n.id)
          go(api.pathOf(n.page))
        },
      },
    }
  })
}

/**
 * Et videonotat. `title` er navnet på videoen, `href` den interne stien uten fag til tidspunktet (lenken i notatboka),
 * `page` stien med fag til videoen og `open` spiller av fra tidspunktet.
 */
export function commentEntry(c: Row<Comment>, { title, href, page, open }: { title: string; href: string; page: string; open: () => void }): RailEntry {
  return {
    group: { key: `video:${c.video}`, kind: 'video', title, href: page },
    item: {
      id: c.id,
      kind: 'video',
      html: (c.at === undefined ? '' : `<span class="nbr-stamp">${formatTime(c.at)}</span> `) + noteToHtml(c.text),
      meta: when(c.createdAt),
      blocks: commentBlocks(c, href, title),
      inGroup: commentBlocks(c, href),
      at: c.createdAt,
      pos: c.at,
      open,
    },
  }
}

/** Gruppene, sist endret først. I en videogruppe står notatene i rekkefølgen i videoen, ellers nyeste først. */
export function groupEntries(entries: RailEntry[]): RailGroup[] {
  const groups = new Map<string, RailGroup>()
  for (const { group, item } of entries) {
    const cur = groups.get(group.key) ?? { ...group, items: [], at: 0 }
    cur.items.push(item)
    cur.at = Math.max(cur.at, item.at)
    groups.set(group.key, cur)
  }
  for (const g of groups.values()) g.items.sort((a, b) => (g.kind === 'video' ? (a.pos ?? Infinity) - (b.pos ?? Infinity) || a.at - b.at : b.at - a.at))
  return [...groups.values()].sort((a, b) => b.at - a.at)
}

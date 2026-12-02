// Notater fra temasider, videoer og øving, som blokker i TTT4265-notatboka.
import { createNotebook, textToBlocks, textToInline, type Block, type Inline } from '#/shared/notebook/pages'
import { trackPageCreated } from './analytics'
import type { SideNote } from './notes'
import { files, store } from './store'
import { formatTime } from './time'

export const notebook = createNotebook({ code: 'ttt4265', store, files, onPageCreated: () => trackPageCreated(null) })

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

// Notater fra temasider, videoer og øving, som blokker i TTT4265-notatboka. Sidenotater og videonotater er felles
// (src/shared/notebook/notes.ts). Øvingen er bare i faget.
import { link, section, sideNoteBlocks, commentBlocks as videoCommentBlocks } from '#/shared/notebook/notes'
import { createNotebook, textToBlocks, type Block, type Inline } from '#/shared/notebook/pages'
import { trackPageCreated } from './analytics'
import type { SideNote } from './notes'
import { files, store } from './store'

export { section, sideNoteBlocks }

export const notebook = createNotebook({ code: 'ttt4265', store, files, onPageCreated: () => trackPageCreated(null) })

const txt = (text: string): Inline => ({ type: 'text', text, styles: {} })

/** Lenken til et tidspunkt i en video. */
export const videoHref = (video: string, at?: number) => `/video/${video}${at === undefined ? '' : `?t=${Math.floor(at)}`}`

/** Et videonotat, med lenke til tidspunktet. Med `title` står videoen i lenken, så notatet gir mening alene. */
export const commentBlocks = (c: { video: string; at?: number; text: string }, title?: string): Block[] => videoCommentBlocks(c, videoHref(c.video, c.at), title)

/** Et øvingsforsøk med notat: temaet og vurderingen, så notatet. */
export function attemptBlocks(a: { topic: string; bredde: number; dybde: number; kommunikasjon: number; note?: string }, label: string): Block[] {
  return [
    { type: 'paragraph', content: [link(label, `/tema/${a.topic}`), txt(` · bredde ${a.bredde}, dybde ${a.dybde}, kommunikasjon ${a.kommunikasjon}`)] },
    ...textToBlocks(a.note ?? ''),
  ]
}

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

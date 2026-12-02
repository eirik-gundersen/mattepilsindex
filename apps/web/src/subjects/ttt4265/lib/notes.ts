// Sidenotatene. All lagring av notater skjer her (samlingen «notes»). Et notat hører til en side og kan ha et sitat
// fra den. Visningen er components/SideNotes.tsx og NotesPanel.tsx.
import { useMemo } from 'react'
import { useHydrated, type Row } from '#/shared/state/store'
import { markdownPath } from '#/shared/context/context'
import { trackNoteAdded } from './analytics'
import type { Quote } from './quote'
import { store, type Note, type TopicState } from './store'

export type SideNote = Row<Note>
/** Det som er skrevet, men ikke lagt til. Et sitat tar med seg stedet det kom fra, også om man bytter side. */
export type Draft = { text: string } & Partial<Quote> & { page?: string; section?: string }

export const MAX_NOTE = 4000
export const EMPTY_DRAFT: Draft = { text: '' }
const BASE = '/ttt4265'

/** Siden en intern sti hører til: '/ttt4265/tema/4' → '/tema/4'. */
export const pageOf = (pathname: string) => pathname.replace(BASE, '').replace(/\/+$/, '') || '/'
export const pathOf = (page: string) => (page === '/' ? BASE : BASE + page)

/** Nyeste først. */
export function useNotes(): SideNote[] {
  const hydrated = useHydrated()
  const rows = store.useRows<Note>('notes')
  return useMemo(() => (hydrated ? [...rows].sort((a, b) => b.createdAt - a.createdAt) : []), [hydrated, rows])
}

/** Antall notater som ikke er krysset av, per side og per «side#seksjon». */
export function useNoteCounts(): Record<string, number> {
  const notes = useNotes()
  return useMemo(() => {
    const out: Record<string, number> = {}
    for (const n of notes) {
      if (n.done) continue
      out[n.page] = (out[n.page] ?? 0) + 1
      if (n.section) out[`${n.page}#${n.section}`] = (out[`${n.page}#${n.section}`] ?? 0) + 1
    }
    return out
  }, [notes])
}

/** Legger til notatet, eller returnerer undefined hvis det verken har tekst eller sitat. */
export function addNote(draft: Draft, page: string): string | undefined {
  const text = draft.text.trim().slice(0, MAX_NOTE)
  if (!text && !draft.quote) return undefined
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  store.put<Note>('notes', id, {
    text,
    page: draft.page ?? page,
    section: draft.section,
    quote: draft.quote,
    before: draft.before,
    createdAt: Date.now(),
  })
  trackNoteAdded(draft.page ?? page, text, !!draft.quote)
  return id
}

export const editNote = (id: string, text: string) => store.put<Note>('notes', id, { text: text.slice(0, MAX_NOTE) })
export const setNoteDone = (id: string, done: boolean) => store.put<Note>('notes', id, { done: done || undefined })
export const removeNote = (id: string) => store.remove('notes', id)
export const restoreNote = (n: SideNote) => store.put<Note>('notes', n.id, n)
/** Ber SideNotes vise notatet på siden det hører til, etter at man har gått dit. */
export const showNoteOnPage = (id: string) => store.set('ui:vis-notat', id)

/**
 * Notatet som før lå i et felt på temasiden, blir et sidenotat. Det gamle blir liggende urørt. Tidsstempelet finnes
 * også etter sletting, så et notat som er slettet, kommer ikke tilbake.
 */
export function migrateTopicNotes() {
  const times = store.times()
  for (const t of store.rows<TopicState>('topics')) {
    const id = `tema-${t.id}`
    if (t.note?.trim() && !times[`notes/${id}`]) store.put<Note>('notes', id, { text: t.note, page: `/tema/${t.id}`, createdAt: t.updatedAt })
  }
}

/** Notatene som tekst til en chatbot, med lenke til markdown-versjonen av sidene. */
export function notesToPrompt(notes: SideNote[], origin: string, label: (page: string) => string) {
  const pages = [...new Set(notes.map((n) => n.page))]
  const body = pages.map((page) => {
    const list = notes
      .filter((n) => n.page === page)
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((n) => [n.quote && `> ${n.quote}`, n.text].filter(Boolean).join('\n\n'))
    return `## ${label(page)}\n\n${origin}${markdownPath(page)}\n\n${list.join('\n\n---\n\n')}`
  })
  return `Her er notatene mine. Les sidene de hører til, svar på det jeg lurer på, og rett det som er feil.\n\n${body.join('\n\n')}\n`
}

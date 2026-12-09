// Sidenotatene. All lagring av notater skjer her, i samlingen «notes» i fagets lager. Et notat hører til en side og kan
// ha et sitat fra den. Visningen er SideNotes.tsx og NotesPanel.tsx. Faget lager sitt eget sett med createSideNotes.
import { useMemo } from 'react'
import { markdownPath } from '#/shared/context/context'
import { useHydrated, type Row, type Store } from '#/shared/state/store'
import type { Quote } from './quote'

export type Note = {
  text: string
  /** Siden notatet hører til, f.eks. «/tema/4». */
  page: string
  /** id-en til delen av siden. */
  section?: string
  /** Teksten det er notert til, med formler som $tex$, og litt av det som står foran (quote.ts). */
  quote?: string
  before?: string
  done?: boolean
  createdAt: number
}

export type SideNote = Row<Note>
/** Det som er skrevet, men ikke lagt til. Et sitat tar med seg stedet det kom fra, også om man bytter side. */
export type Draft = { text: string } & Partial<Quote> & { page?: string; section?: string }

export const MAX_NOTE = 4000
export const EMPTY_DRAFT: Draft = { text: '' }

/**
 * Notatknappen (kortet i hjørnet). `right` og `bottom` er avstanden i piksler fra kanten når den er dratt et annet sted
 * enn standardplassen. `hidden` er satt når den er skjult med høyreklikk; den vises igjen fra bunnteksten og notatsidene.
 */
export type TabState = { hidden?: boolean; right?: number; bottom?: number }
const DEFAULT_TAB: TabState = {}

/**
 * Notatene til ett fag. `base` er den interne stien til faget, f.eks. «/ttt4265». `onAdd` kalles når et notat er lagt
 * til (analyse).
 */
export function createSideNotes(store: Store, { base, onAdd }: { base: string; onAdd?: (page: string, text: string, quote: boolean) => void }) {
  /** Siden en intern sti hører til: '/ttt4265/tema/4' → '/tema/4'. */
  const pageOf = (pathname: string) => pathname.replace(base, '').replace(/\/+$/, '') || '/'
  const pathOf = (page: string) => (page === '/' ? base : base + page)

  /** Nyeste først. */
  function useNotes(): SideNote[] {
    const hydrated = useHydrated()
    const rows = store.useRows<Note>('notes')
    return useMemo(() => (hydrated ? [...rows].sort((a, b) => b.createdAt - a.createdAt) : []), [hydrated, rows])
  }

  /** Antall notater som ikke er krysset av, per side og per «side#seksjon». */
  function useNoteCounts(): Record<string, number> {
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
  function addNote(draft: Draft, page: string): string | undefined {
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
    onAdd?.(draft.page ?? page, text, !!draft.quote)
    return id
  }

  return {
    store,
    base,
    pageOf,
    pathOf,
    useNotes,
    useNoteCounts,
    addNote,
    editNote: (id: string, text: string) => store.put<Note>('notes', id, { text: text.slice(0, MAX_NOTE) }),
    setNoteDone: (id: string, done: boolean) => store.put<Note>('notes', id, { done: done || undefined }),
    removeNote: (id: string) => store.remove('notes', id),
    restoreNote: (n: SideNote) => store.put<Note>('notes', n.id, n),
    /** Ber SideNotes vise notatet på siden det hører til, etter at man har gått dit. */
    showNoteOnPage: (id: string) => store.set('ui:vis-notat', id),
    /** Plassen til notatknappen, og om den er skjult (ui:notat-knapp). */
    useTab: () => store.useStored<TabState>('ui:notat-knapp', DEFAULT_TAB),
  }
}

export type SideNotesApi = ReturnType<typeof createSideNotes>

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

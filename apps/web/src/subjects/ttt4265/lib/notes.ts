// Sidenotatene i TTT4265, i samlingen «notes». Lagringen og visningen er felles med andre fag (src/shared/sidenotes).
// Her er det som bare gjelder faget: stien, analysen og flyttingen av de gamle temanotatene.
import { createSideNotes, type Note } from '#/shared/sidenotes/notes'
import { trackNoteAdded } from './analytics'
import { store, type TopicState } from './store'

export { EMPTY_DRAFT, MAX_NOTE, notesToPrompt, type Draft, type SideNote } from '#/shared/sidenotes/notes'

export const sideNotes = createSideNotes(store, { base: '/ttt4265', onAdd: trackNoteAdded })
export const { pageOf, pathOf, useNotes, useNoteCounts, addNote, editNote, setNoteDone, removeNote, restoreNote, showNoteOnPage } = sideNotes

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

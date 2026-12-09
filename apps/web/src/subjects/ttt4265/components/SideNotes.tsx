// Sidenotatene i TTT4265. Selve notatene er felles (src/shared/sidenotes/SideNotes.tsx). Her er det som bare gjelder
// faget: hvilken side notatene hører til under øving, og at de er skjult i en muntlig runde uten hjelpemidler.
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { SideNotes as Notes, type Place } from '#/shared/sidenotes/SideNotes'
import { lazyFresh } from '#/shared/staleChunks'
import { useHydrated } from '#/shared/state/store'
import type { Deck } from '../lib/deck'
import { migrateTopicNotes, pageOf, sideNotes } from '../lib/notes'
import type { Round } from '../lib/oral'
import { store } from '../lib/store'

const loadPanel = () => import('./NotesPanel')
const NotesPanel = lazyFresh(loadPanel)

/**
 * Siden notatene gjelder. Under øving er det temaet man har foran seg. I en muntlig runde er notatene om temaet
 * skjult (`locked`) til fasiten vises. Under øving viser ikke kortet i hjørnet utdrag av notatene (`quiet`).
 */
function usePlace(): Place {
  const route = useLocation({ select: (l) => pageOf(l.pathname) })
  const cards = useLocation({ select: (l) => 'modus' in l.search && l.search.modus === 'sporsmal' })
  const [round] = store.useStored<Round | null>('ui:runde', null)
  const [deck] = store.useStored<Deck | null>('ui:bunke', null)
  const hydrated = useHydrated()
  if (!hydrated || route !== '/ov') return { route, page: route, locked: false, quiet: route === '/ov' }
  if (cards) {
    const topic = deck?.order[deck.pos]?.split('.')[0]
    return { route, page: topic ? `/tema/${topic}` : route, locked: false, quiet: true }
  }
  return round ? { route, page: `/tema/${round.topic}`, locked: round.phase !== 'review', quiet: true } : { route, page: route, locked: false, quiet: true }
}

export function SideNotes() {
  const place = usePlace()
  const navigate = useNavigate()
  useEffect(migrateTopicNotes, [])
  return <Notes api={sideNotes} place={place} Panel={NotesPanel} loadPanel={loadPanel} go={(path) => navigate({ to: path as '/ttt4265' })} />
}

// Sidenotatene i TDT4160, som i TTT4265: marker tekst og noter til den, eller trykk M hvor som helst. Panelet står til
// høyre og blir stående mens man bytter side. Felles kode i src/shared/sidenotes. M fordi N er «neste oppgave» i øvingen.
// En eksamensoppgave er merket med data-note-page (Problem.tsx), så notater til den hører til eksamenen også under Øv.
import { useLocation, useNavigate } from '@tanstack/react-router'
import { SideNotes as Notes, type Place } from '#/shared/sidenotes/SideNotes'
import { lazyFresh } from '#/shared/staleChunks'
import { pageOf, sideNotes } from '../lib/notes'

const loadPanel = () => import('./NotesPanel')
const NotesPanel = lazyFresh(loadPanel)

/** Under øving og flashkort viser ikke kortet i hjørnet utdrag av notatene, så det ikke røper noe. */
function usePlace(): Place {
  const route = useLocation({ select: (l) => pageOf(l.pathname) })
  return { route, page: route, locked: false, quiet: route === '/ov' || route === '/flashkort' }
}

export function SideNotes() {
  const place = usePlace()
  const navigate = useNavigate()
  return <Notes api={sideNotes} place={place} Panel={NotesPanel} loadPanel={loadPanel} go={(path) => navigate({ to: path as '/tdt4160' })} root="#innhold" shortcut="m" />
}

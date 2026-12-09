// Panelet med sidenotatene i TDT4160. Selve panelet er felles (src/shared/sidenotes/NotesPanel.tsx). Egen fil som lastes
// først når panelet åpnes: noteLabel drar inn alt innholdet.
import { Link } from '@tanstack/react-router'
import { NoteIcon } from '#/shared/sidenotes/Icon'
import { NotesPanel, type PanelProps } from '#/shared/sidenotes/NotesPanel'
import { noteLabel } from '../lib/noteLabel'
import { sideNotes } from '../lib/notes'

export default function Panel(props: PanelProps) {
  return (
    <NotesPanel
      {...props}
      api={sideNotes}
      label={noteLabel}
      notebookLink={
        <Link to="/tdt4160/notater" className="sn-text" title="Egne notatsider med bilder og formler">
          <NoteIcon name="page" /> Notatsider
        </Link>
      }
    />
  )
}

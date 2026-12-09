// Panelet med sidenotatene i TDT4160. Selve panelet er felles (src/shared/sidenotes/NotesPanel.tsx). På et tema viser det
// også notatene fra forelesningene til temaet: notatene under opptakene og sidenotater på videosiden, som i TTT4265.
// Egen fil som lastes først når panelet åpnes: noteLabel drar inn alt innholdet.
import { Link } from '@tanstack/react-router'
import { NoteIcon } from '#/shared/sidenotes/Icon'
import { noteToHtml } from '#/shared/sidenotes/noteFormat'
import { NotesPanel, type PanelProps, type Related } from '#/shared/sidenotes/NotesPanel'
import type { Row } from '#/shared/state/store'
import { byTime, type Comment } from '#/shared/video/comments'
import { formatTime } from '#/shared/video/time'
import { lectures, partName, topicsOfLecture, videoKey, type Lecture } from '../data/lectures'
import { noteLabel } from '../lib/noteLabel'
import { sideNotes } from '../lib/notes'
import { store } from '../lib/store'

export default function Panel(props: PanelProps) {
  return (
    <NotesPanel
      {...props}
      api={sideNotes}
      label={noteLabel}
      useRelated={useLectureNotes}
      notebookLink={
        <Link to="/tdt4160/notater" className="sn-text" title="Egne notatsider med bilder og formler">
          <NoteIcon name="page" /> Notatsider
        </Link>
      }
    />
  )
}

/** På et tema: forelesningene til temaet, med notatene under hvert opptak. */
function useLectureNotes(page: string): Related[] {
  const rows = store.useRows<Comment>('comments')
  const [, kind, id] = page.split('/')
  if (kind !== 'tema' || !id) return []
  return lectures
    .filter((l) => (topicsOfLecture(l) as string[]).includes(id))
    .map((l) => ({
      page: `/video/${l.id}`,
      heading: `Fra videoen: ${noteLabel(`/video/${l.id}`)}`,
      items: l.videos.flatMap((_, i) =>
        rows
          .filter((c) => c.video === videoKey(l, i + 1) && c.text.trim())
          .sort(byTime)
          .map((c) => <LectureComment key={c.id} comment={c} l={l} part={i + 1} />),
      ),
    }))
}

/** Et notat fra under et opptak. Det redigeres på videosiden; her er det en lenke til tidspunktet. */
function LectureComment({ comment: c, l, part }: { comment: Row<Comment>; l: Lecture; part: number }) {
  const name = partName(l, part).toLowerCase()
  return (
    <li className="sn-note">
      <div className="sn-body">
        <div className="sn-noted" dangerouslySetInnerHTML={{ __html: noteToHtml(c.text) }} />
        <div className="sn-meta">
          <Link
            to="/tdt4160/video/$id"
            params={{ id: l.id }}
            search={{ ...(part === 2 ? { time: 2 } : {}), ...(c.at === undefined ? {} : { t: Math.floor(c.at) }) }}
            className="sn-text"
          >
            {c.at === undefined ? 'Gå til videoen' : `Gå til ${formatTime(c.at)}`}
            {name && `, ${name}`}
          </Link>
        </div>
      </div>
    </li>
  )
}

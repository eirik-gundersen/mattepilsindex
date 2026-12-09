// Panelet med sidenotatene i TTT4265. Selve panelet er felles (src/shared/sidenotes/NotesPanel.tsx). Her er navnene på
// sidene, og på et tema også notatene fra videoene til temaet: kommentarene under videoen og sidenotater på videosiden.
// Egen fil som lastes først når panelet åpnes: noteLabel drar inn alt innholdet.
import { Link } from '@tanstack/react-router'
import { NoteIcon } from '#/shared/sidenotes/Icon'
import { noteToHtml } from '#/shared/sidenotes/noteFormat'
import { NotesPanel, type PanelProps, type Related } from '#/shared/sidenotes/NotesPanel'
import type { Row } from '#/shared/state/store'
import { noteLabel, relatedVideos } from '../lib/noteLabel'
import { sideNotes, type SideNote } from '../lib/notes'
import { store, type Comment } from '../lib/store'
import { formatTime } from '../lib/time'

export default function Panel(props: PanelProps) {
  return (
    <NotesPanel
      {...props}
      api={sideNotes}
      label={noteLabel}
      useRelated={useVideoNotes}
      sectionLabel={sectionLabel}
      notebookLink={
        <Link to="/ttt4265/notater" className="sn-text" title="Alle notatene, og egne sider med bilder og formler">
          <NoteIcon name="page" /> Notatsider
        </Link>
      }
    />
  )
}

/** Delen av et kapittel i pensum. */
const sectionLabel = (n: SideNote) => (n.section && n.page.startsWith('/pensum/') ? noteLabel(n.page, n.section).split(' · ').slice(1).join(' · ') : undefined)

/** På et tema: videoene til temaet, med kommentarene under hver video. Ikke i en runde uten hjelpemidler. */
function useVideoNotes(page: string, locked: boolean): Related[] {
  const comments = store.useRows<Comment>('comments')
  const videoIds = locked ? [] : relatedVideos(page)
  return videoIds.map((v) => ({
    page: `/video/${v}`,
    heading: `Fra videoen: ${noteLabel(`/video/${v}`)}`,
    items: comments
      .filter((c) => c.video === v && c.text.trim())
      .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || a.createdAt - b.createdAt)
      .map((c) => <VideoComment key={c.id} comment={c} />),
  }))
}

/** Et notat fra under en video. Det redigeres på videosiden; her er det en lenke til tidspunktet. */
function VideoComment({ comment: c }: { comment: Row<Comment> }) {
  return (
    <li className="sn-note">
      <div className="sn-body">
        <div className="sn-noted" dangerouslySetInnerHTML={{ __html: noteToHtml(c.text) }} />
        <div className="sn-meta">
          <Link to="/ttt4265/video/$id" params={{ id: c.video }} search={c.at === undefined ? {} : { t: Math.floor(c.at) }} className="sn-text">
            {c.at === undefined ? 'Gå til videoen' : `Gå til ${formatTime(c.at)}`}
          </Link>
        </div>
      </div>
    </li>
  )
}

// Forelesningsopptakene, gruppert som på Canvas. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/video').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/tdt4160/components/Icon'
import { Progress, Win } from '#/subjects/tdt4160/components/ui'
import { fmtDate, groupOf, lectureKinds, lectures, partName, topicsOfLecture, videoKey, type Lecture } from '#/subjects/tdt4160/data/lectures'
import { store, type VideoState } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/video/')({
  head: () => ({ meta: [{ title: 'Video · TDT4160' }] }),
  component: Videos,
})

const allKeys = lectures.flatMap((l) => l.videos.map((_, i) => videoKey(l, i + 1)))

function Videos() {
  const hydrated = useHydrated()
  const rows = store.useRows<VideoState>('videos')
  const seen = new Set(hydrated ? rows.filter((r) => r.seen).map((r) => r.id) : [])

  return (
    <Win title="Video" icon="play" as="h1" status={['Opptakene ligger i Panopto og krever NTNU-innlogging.']}>
      <p className="muted" style={{ margin: 0 }}>
        Alle forelesningsopptakene fra høsten 2026. De fleste forelesningene har to opptak, første og andre time. Merk dem som sett etter hvert.
      </p>
      <Progress done={allKeys.filter((k) => seen.has(k)).length} total={allKeys.length} label="Opptak du har sett" />
      {lectureKinds.map((g) => (
        <section key={g.kind} className="stack" style={{ gap: 6 }}>
          <h2 className="video-group">
            {g.name} <span className="muted">{g.about}</span>
          </h2>
          <ul className="files sunken" style={{ padding: 0 }}>
            {lectures
              .filter((l) => groupOf(l) === g.kind)
              .map((l) => (
                <li key={l.id}>
                  <LectureRow l={l} seen={seen} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </Win>
  )
}

function LectureRow({ l, seen }: { l: Lecture; seen: Set<string> }) {
  const topics = topicsOfLecture(l)
  const done = l.videos.every((_, i) => seen.has(videoKey(l, i + 1)))
  return (
    <Link to="/tdt4160/video/$id" params={{ id: l.id }} className={`file video-row${done ? ' is-seen' : ''}`}>
      <span className="video-code">{l.kind === 'gjest' ? 'G' : l.code}</span>
      <span className="file-main">
        <span className="file-name">{l.title}</span>
        <span className="file-sub muted">
          {[l.date && fmtDate(l.date), topics.length ? topics.map((t) => `T${t}`).join(' ') : ''].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="file-end video-parts">
        {l.videos.map((v, i) => {
          const s = seen.has(videoKey(l, i + 1))
          return (
            <span key={v.panopto} className={`video-part${s ? ' on' : ''}`} title={`${partName(l, i + 1) || 'Opptak'}${s ? ', sett' : ''}`}>
              {s ? '✓' : <Icon name="play" />}
              {v.duration ?? (l.videos.length > 1 ? `${i + 1}. time` : 'Opptak')}
            </span>
          )
        })}
      </span>
    </Link>
  )
}

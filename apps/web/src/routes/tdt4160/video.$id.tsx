// Én forelesning: Panopto-spilleren (bredden velges ved å dra i kantene), første/andre time, «sett» og temaene den hører til.
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { ResizablePlayer } from '#/subjects/tdt4160/components/ResizablePlayer'
import { Win } from '#/subjects/tdt4160/components/ui'
import { fmtDate, getLecture, lectures, panoptoEmbed, panoptoViewer, partName, topicsOfLecture, videoKey, type Lecture } from '#/subjects/tdt4160/data/lectures'
import { topicNames } from '#/subjects/tdt4160/data/topics'
import { store, type VideoState } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/video/$id')({
  loader: ({ params }) => {
    const l = getLecture(params.id)
    if (!l) throw notFound()
    return { title: `${l.code === 'Gjest' ? '' : `${l.code} `}${l.title}` }
  },
  // ?time=2 viser andre time.
  validateSearch: (s: Record<string, unknown>): { time?: number } => (Number(s.time) === 2 ? { time: 2 } : {}),
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Video'} · TDT4160` }] }),
  component: Page,
})

function Page() {
  const l = getLecture(Route.useParams().id)
  return l ? <LecturePage key={l.id} l={l} /> : null
}

function LecturePage({ l }: { l: Lecture }) {
  const hydrated = useHydrated()
  const time = Route.useSearch({ select: (s) => s.time })
  const part = time === 2 && l.videos.length > 1 ? 2 : 1
  const video = l.videos[part - 1]
  const key = videoKey(l, part)
  const rows = store.useRows<VideoState>('videos')
  const isSeen = (k: string) => hydrated && !!rows.find((r) => r.id === k)?.seen
  const seen = isSeen(key)
  const topics = topicsOfLecture(l)
  const i = lectures.indexOf(l)
  const prev = lectures[i - 1]
  const next = lectures[i + 1]
  const title = `${l.kind === 'gjest' ? '' : `${l.code} `}${l.title}`

  return (
    <Win
      title={title}
      icon="play"
      as="h1"
      menu={
        <>
          <Link to="/tdt4160/video">← Alle videoer</Link>
          {l.date && <span>{fmtDate(l.date)}</span>}
          {video.duration && <span>{video.duration}</span>}
        </>
      }
    >
      {l.videos.length > 1 && (
        <nav className="tabs video-tabs" aria-label="Del av forelesningen">
          {l.videos.map((v, n) => {
            const s = isSeen(videoKey(l, n + 1))
            return (
              <Link
                key={v.panopto}
                to="/tdt4160/video/$id"
                params={{ id: l.id }}
                search={n === 0 ? {} : { time: 2 }}
                aria-current={part === n + 1 ? 'page' : undefined}
                replace
              >
                {partName(l, n + 1)}
                {s && <span aria-label="sett"> ✓</span>}
              </Link>
            )
          })}
        </nav>
      )}

      <ResizablePlayer>
        <div className="video-player">
          <iframe key={video.panopto} src={panoptoEmbed(video.panopto)} title={`${title}${partName(l, part) ? `, ${partName(l, part).toLowerCase()}` : ''}`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
        </div>
      </ResizablePlayer>

      <div className="row">
        <button type="button" className={`btn${seen ? ' on' : ''}`} aria-pressed={seen} disabled={!hydrated} onClick={() => store.put<VideoState>('videos', key, { seen: !seen })}>
          {seen ? '✓ Sett' : 'Merk som sett'}
        </button>
        <a href={panoptoViewer(video.panopto)} target="_blank" rel="noreferrer" className="btn btn-sm">
          Åpne i Panopto ↗
        </a>
        <span className="muted" style={{ fontSize: '0.8125rem' }}>
          Ser du ingen video, logg inn i Panopto først.
        </span>
      </div>

      {topics.length > 0 && (
        <div className="stack" style={{ gap: 6 }}>
          <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Temaer</span>
          <div className="chips">
            {topics.map((t) => (
              <Link key={t} to="/tdt4160/tema/$id" params={{ id: t }} className="chip">
                T{t} {topicNames[t]}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="row video-nav">
        {prev ? (
          <Link to="/tdt4160/video/$id" params={{ id: prev.id }} className="btn btn-sm">
            ← {prev.kind === 'gjest' ? 'Gjest' : prev.code} {prev.title}
          </Link>
        ) : (
          <span />
        )}
        <span style={{ flex: 1 }} />
        {next && (
          <Link to="/tdt4160/video/$id" params={{ id: next.id }} className="btn btn-sm">
            {next.kind === 'gjest' ? 'Gjest' : next.code} {next.title} →
          </Link>
        )}
      </div>
    </Win>
  )
}

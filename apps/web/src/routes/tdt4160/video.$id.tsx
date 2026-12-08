// Én forelesning: Panopto-spilleren (bredden velges ved å dra i kantene), første/andre time, «sett» og temaene den hører til.
// Opptaket merkes som sett av seg selv når det meste er spilt av (src/shared/video). Stripen under viser hva du har sett.
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { useMarkOpened } from '#/shared/video/opened'
import { playbackSample, remoteEmbed } from '#/shared/video/panopto'
import { useVideoWatch } from '#/shared/video/useVideoWatch'
import { canAutoMark } from '#/shared/video/watch'
import { ResizablePlayer } from '#/subjects/tdt4160/components/ResizablePlayer'
import { WatchStrip } from '#/subjects/tdt4160/components/WatchStrip'
import { Win } from '#/subjects/tdt4160/components/ui'
import { fmtDate, getLecture, lectures, panoptoEmbed, panoptoViewer, partName, topicsOfLecture, videoKey, type Lecture } from '#/subjects/tdt4160/data/lectures'
import { topicNames } from '#/subjects/tdt4160/data/topics'
import { setVideoSeen, store, type VideoState } from '#/subjects/tdt4160/lib/store'
import { EMBED_ID, coverage } from '#/subjects/tdt4160/lib/videos'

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
  const row = hydrated ? rows.find((r) => r.id === key) : undefined
  const auto = seen && row?.seenBy === 'auto'
  const pct = coverage(row?.watch)

  const { record } = useVideoWatch(store, key)
  useMarkOpened(store, key)
  // Panopto sender avspillingstilstanden til siden som bygde inn spilleren, så adressen må med i lenken.
  const frame = useRef<HTMLIFrameElement>(null)
  const [host, setHost] = useState('')
  useEffect(() => {
    setHost(window.location.origin)
    const onMessage = (event: MessageEvent) => {
      const sample = playbackSample(event, frame.current?.contentWindow ?? null, EMBED_ID)
      if (sample) record(sample)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [record])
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
                activeOptions={{ exact: true }}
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
          {host && <iframe ref={frame} key={video.panopto} src={remoteEmbed(panoptoEmbed(video.panopto), host, EMBED_ID)} title={`${title}${partName(l, part) ? `, ${partName(l, part).toLowerCase()}` : ''}`} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />}
        </div>
        {hydrated && row?.watch && <WatchStrip watch={row.watch} seen={seen} />}
      </ResizablePlayer>

      <div className="row">
        <button
          type="button"
          className={`btn seen-btn${seen ? ' on' : ''}`}
          aria-pressed={seen}
          disabled={!hydrated}
          title={auto ? 'Merket av seg selv ut fra hva du har spilt av. Trykk for å overstyre.' : row?.seenBy === 'manual' || (row?.seen !== undefined && !row.seenBy) ? 'Ditt eget valg. Trykk for å endre.' : 'Merkes av seg selv når det meste er spilt av. Du kan også velge selv.'}
          onClick={() => setVideoSeen(key, !seen)}
        >
          {seen ? '✓ Sett' : 'Merk som sett'}
          {auto && <span className="seen-auto">auto</span>}
        </button>
        <a href={panoptoViewer(video.panopto)} target="_blank" rel="noreferrer" className="btn btn-sm">
          Åpne i Panopto ↗
        </a>
        {hydrated && <span className="watch-text">{watchText(seen, pct, canAutoMark(row))}</span>}
      </div>
      <p className="muted" style={{ fontSize: '0.8125rem', margin: 0 }}>
        Ser du ingen video, logg inn i Panopto først.
      </p>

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

function watchText(seen: boolean, pct: number, auto: boolean) {
  if (seen) return pct ? `${pct} % spilt av` : ''
  if (!auto) return pct ? `${pct} % spilt av · merkes ikke av seg selv, siden du valgte selv` : ''
  return pct ? `${pct} % spilt av · blir sett av seg selv når nesten alt er spilt` : 'Blir merket som sett av seg selv når du har spilt det meste'
}

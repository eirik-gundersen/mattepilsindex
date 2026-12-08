// Én video med sett-knapp, samtaletemaer og kommentarer.
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { playbackSample, playbackTime, remoteEmbed } from '#/shared/video/panopto'
import { useVideoWatch } from '#/shared/video/useVideoWatch'
import { CinemaPlayer } from '#/subjects/ttt4265/components/CinemaPlayer'
import { Comments } from '#/subjects/ttt4265/components/Comments'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { Links } from '#/subjects/ttt4265/components/Links'
import { Missing } from '#/subjects/ttt4265/components/Missing'
import { PrevNext } from '#/subjects/ttt4265/components/PrevNext'
import { getVideo, getVideoModule, panoptoEmbed, panoptoViewer, videos, type Video } from '#/subjects/ttt4265/data/videos'
import { useMarkOpened } from '#/subjects/ttt4265/lib/lastVideo'
import { topicsOfVideo } from '#/subjects/ttt4265/lib/links'
import { trackVideoSeen, trackVideoStarted } from '#/subjects/ttt4265/lib/analytics'
import { setVideoSeen, store, type VideoState } from '#/subjects/ttt4265/lib/store'

const EMBED_ID = 'ttt4265-player'

export const Route = createFileRoute('/ttt4265/video/$id')({
  loader: ({ params }) => {
    const video = getVideo(params.id)
    if (!video) throw notFound()
    return { title: video.title }
  },
  // ?t=90 starter videoen 90 sekunder inn (lenker fra notatene).
  validateSearch: (s: Record<string, unknown>): { t?: number } => {
    const t = Number(s.t)
    return Number.isFinite(t) && t >= 0 ? { t } : {}
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Video'} · TTT4265` }] }),
  component: Page,
  notFoundComponent: Missing,
})

function Page() {
  const video = getVideo(Route.useParams().id)
  return video ? <VideoPage key={video.id} video={video} /> : <Missing />
}

function VideoPage({ video }: { video: Video }) {
  const hydrated = useHydrated()
  const row = store.useRow<VideoState>('videos', video.id)
  const seen = row?.seen ?? false
  const { record, reset } = useVideoWatch(store, video.id, {
    onStarted: () => trackVideoStarted(video.id),
    onAutoSeen: (watch) => trackVideoSeen(video.id, 'auto', 'video', watch),
  })
  useMarkOpened(video.id)
  // `n` gjør at samme tidspunkt kan startes flere ganger.
  const t = Route.useSearch({ select: (s) => s.t })
  const [start, setStart] = useState<{ at?: number; n: number }>({ at: t, n: 0 })
  // Ny lenke med tidspunkt mens videoen er åpen.
  useEffect(() => {
    if (t !== undefined) setStart((s) => (s.at === t ? s : { at: t, n: s.n + 1 }))
  }, [t])
  const player = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const currentTime = useRef<number | undefined>(undefined)
  const [host, setHost] = useState('')
  useEffect(() => {
    setHost(window.location.origin)
    const onMessage = (event: MessageEvent) => {
      const time = playbackTime(event, frame.current?.contentWindow ?? null, EMBED_ID)
      if (time !== undefined) currentTime.current = time
      const sample = playbackSample(event, frame.current?.contentWindow ?? null, EMBED_ID)
      if (sample) record(sample)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [record])
  const module = getVideoModule(video.module)!
  const topics = topicsOfVideo(video.id)
  const i = videos.indexOf(video)
  const prev = videos[i - 1]
  const next = videos[i + 1]

  return (
    <main className="wrap page stack">
      <div className={`topic-head a-${module.area}`}>
        <h1>{video.title}</h1>
        <button
          type="button"
          className="btn seen-btn"
          disabled={!hydrated}
          aria-pressed={seen}
          title={row?.seenBy === 'auto' && seen ? 'Merket automatisk ut fra avspilte deler. Trykk for å overstyre.' : row?.seen !== undefined && row?.seenBy !== 'auto' ? 'Manuelt valg. Trykk for å endre.' : video.panopto ? 'Merker automatisk når det meste er spilt av. Du kan også velge selv.' : 'Merk videoen som sett.'}
          onClick={() => {
            setVideoSeen(video.id, !seen)
            if (!seen) trackVideoSeen(video.id, 'manuell', 'video', row?.watch)
          }}
        >
          <Icon name={seen ? 'l2' : 'none'} />
          Sett{seen && row?.seenBy === 'auto' ? ' · auto' : ''}
        </button>
      </div>

      {video.panopto ? (
        <div ref={player}>
          <CinemaPlayer>
            {host && (
              <iframe
                ref={frame}
                key={start.n}
                src={remoteEmbed(panoptoEmbed(video.panopto, start.at), host, EMBED_ID)}
                title={video.title}
                allow="autoplay; fullscreen; picture-in-picture"
              />
            )}
          </CinemaPlayer>
          <p className="small muted">
            Krever ofte NTNU-innlogging.{' '}
            <a href={panoptoViewer(video.panopto)} target="_blank" rel="noreferrer">
              Panopto <Icon name="external" />
            </a>
          </p>
        </div>
      ) : (
        <div className="box box-key">
          <p>
            <strong>Denne videoen ligger bare i Canvas.</strong>
          </p>
          <a href={module.canvas} target="_blank" rel="noreferrer" className="btn btn-primary">
            Canvas <Icon name="external" />
          </a>
        </div>
      )}

      <Links topics={topics} />

      <Comments
        video={video.id}
        getCurrentTime={video.panopto ? () => currentTime.current : undefined}
        onSeek={
          video.panopto
            ? (at) => {
                currentTime.current = undefined
                reset()
                setStart((s) => ({ at, n: s.n + 1 }))
                player.current?.scrollIntoView({ block: 'nearest' })
              }
            : undefined
        }
      />

      <PrevNext
        label="Andre videoer"
        prev={prev && <Link to="/ttt4265/video/$id" params={{ id: prev.id }} className="btn"><Icon name="left" /> <span>{prev.title}</span></Link>}
        next={next && <Link to="/ttt4265/video/$id" params={{ id: next.id }} className="btn"><span>{next.title}</span> <Icon name="right" /></Link>}
      />
    </main>
  )
}

// Én video med sett-knapp, samtaletemaer og kommentarer.
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { CinemaPlayer } from '#/subjects/ttt4265/components/CinemaPlayer'
import { Comments } from '#/subjects/ttt4265/components/Comments'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { Links } from '#/subjects/ttt4265/components/Links'
import { Missing } from '#/subjects/ttt4265/components/Missing'
import { PrevNext } from '#/subjects/ttt4265/components/PrevNext'
import { getVideo, getVideoModule, panoptoEmbed, panoptoViewer, videos, type Video } from '#/subjects/ttt4265/data/videos'
import { useMarkOpened } from '#/subjects/ttt4265/lib/lastVideo'
import { playbackTime, remoteEmbed } from '#/subjects/ttt4265/lib/panopto'
import { topicsOfVideo } from '#/subjects/ttt4265/lib/links'
import { store, type VideoState } from '#/subjects/ttt4265/lib/store'

export const Route = createFileRoute('/ttt4265/video/$id')({
  loader: ({ params }) => {
    const video = getVideo(params.id)
    if (!video) throw notFound()
    return { title: video.title }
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
  const seen = store.useRow<VideoState>('videos', video.id)?.seen ?? false
  useMarkOpened(video.id)
  // `n` gjør at samme tidspunkt kan startes flere ganger.
  const [start, setStart] = useState<{ at?: number; n: number }>({ n: 0 })
  const player = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const currentTime = useRef<number | undefined>(undefined)
  const [host, setHost] = useState('')
  useEffect(() => {
    setHost(window.location.origin)
    const onMessage = (event: MessageEvent) => {
      const time = playbackTime(event, frame.current?.contentWindow ?? null)
      if (time !== undefined) currentTime.current = time
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])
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
          onClick={() => store.put<VideoState>('videos', video.id, { seen: !seen })}
        >
          <Icon name={seen ? 'l2' : 'none'} />
          Sett
        </button>
      </div>

      {video.panopto ? (
        <div ref={player}>
          <CinemaPlayer>
            {host && (
              <iframe
                ref={frame}
                key={start.n}
                src={remoteEmbed(panoptoEmbed(video.panopto, start.at), host)}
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

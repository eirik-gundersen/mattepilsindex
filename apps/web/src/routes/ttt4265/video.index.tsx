// Alle videomodulene, med sett/ikke sett og antall kommentarer. Ingen iframes her.
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { getVideo, getVideoModule, videoModules, videos } from '#/subjects/ttt4265/data/videos'
import { trackVideoSeen } from '#/subjects/ttt4265/lib/analytics'
import { useCommentCounts } from '#/subjects/ttt4265/lib/comments'
import { latest, nextUnseen, whenText } from '#/subjects/ttt4265/lib/lastVideo'
import { setVideoSeen, store, type VideoState } from '#/subjects/ttt4265/lib/store'

export const Route = createFileRoute('/ttt4265/video/')({
  head: () => ({ meta: [{ title: 'Video · TTT4265' }] }),
  component: Videos,
})

function Videos() {
  const hydrated = useHydrated()
  const rows = store.useRows<VideoState>('videos')
  const seen = new Set(hydrated ? rows.filter((r) => r.seen).map((r) => r.id) : [])
  const comments = useCommentCounts()
  const last = hydrated ? latest(rows) : undefined
  const lastVideo = last && getVideo(last.id)
  const next = last && seen.has(last.id) ? nextUnseen(last.id, seen) : undefined
  const seenCount = videos.filter((v) => seen.has(v.id)).length

  return (
    <main className="wrap page stack">
      <h1 className="sr-only">Video</h1>
      <div className="meter" role="img" aria-label={`${seenCount} av ${videos.length} videoer sett`}>
        <span className="count">
          {seenCount}/{videos.length}
        </span>
        <div className="bar">{seenCount > 0 && <span className="lvl-2" style={{ width: `${(100 * seenCount) / videos.length}%` }} />}</div>
      </div>
      {last && lastVideo && (
        <div className="last">
          <Link to="/ttt4265/video/$id" params={{ id: last.id }} className={`card a-${getVideoModule(lastVideo.module)!.area}`}>
            <span className="num">
              <Icon name="play" />
            </span>
            <span className="card-body">
              <span className="small muted">Sist åpnet · {whenText(last.at, Date.now())}</span>
              <span className="card-title">{lastVideo.title}</span>
            </span>
          </Link>
          {next && (
            <Link to="/ttt4265/video/$id" params={{ id: next.id }} className={`card a-${getVideoModule(next.module)!.area}`}>
              <span className="num">
                <Icon name="right" />
              </span>
              <span className="card-body">
                <span className="small muted">Neste</span>
                <span className="card-title">{next.title}</span>
              </span>
            </Link>
          )}
        </div>
      )}
      {videoModules.map((m) => {
        const list = videos.filter((v) => v.module === m.id)
        return (
          <section key={m.id} className={`a-${m.area}`}>
            <h2 className="area-head">
              <a href={m.canvas} target="_blank" rel="noreferrer" title="Åpne i Canvas">
                {m.title} <Icon name="external" />
              </a>
            </h2>
            <ul className="videos">
              {list.map((v) => {
                const n = comments[v.id] ?? 0
                return (
                  <li key={v.id} className={v.id === last?.id ? 'is-last' : undefined}>
                    <button
                      type="button"
                      className="check-btn"
                      disabled={!hydrated}
                      aria-pressed={seen.has(v.id)}
                      aria-label={`Sett: ${v.title}`}
                      title={seen.has(v.id) ? 'Sett' : 'Ikke sett'}
                      onClick={() => {
                        const on = !seen.has(v.id)
                        setVideoSeen(v.id, on)
                        if (on) trackVideoSeen(v.id, 'manuell', 'oversikt', rows.find((r) => r.id === v.id)?.watch)
                      }}
                    >
                      <Icon name="l2" />
                    </button>
                    <Link to="/ttt4265/video/$id" params={{ id: v.id }} className="video-link">
                      {v.title}
                    </Link>
                    {v.id === last?.id && <span className="video-meta">Sist</span>}
                    {!v.panopto && (
                      <span className="video-meta" title="Bare i Canvas">
                        <Icon name="lock" />
                        <span className="sr-only">Bare i Canvas</span>
                      </span>
                    )}
                    {n > 0 && (
                      <span className="video-meta" title="Kommentarer">
                        <Icon name="comment" /> {n}
                        <span className="sr-only">{n === 1 ? 'kommentar' : 'kommentarer'}</span>
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </main>
  )
}

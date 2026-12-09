// Forelesningsopptakene, gruppert som på Canvas, med sist åpnet og neste usette øverst. Hvert opptak kan krysses av
// her, eller merkes som sett av seg selv når det er spilt av (src/shared/video). Markdown: context.ts ('/video').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { whenText } from '#/shared/video/opened'
import { Icon } from '#/subjects/tdt4160/components/Icon'
import { Progress, Win } from '#/subjects/tdt4160/components/ui'
import { fmtDate, groupOf, lectureKinds, lectures, partName, topicsOfLecture, videoKey, type Lecture } from '#/subjects/tdt4160/data/lectures'
import { useCommentCounts } from '#/subjects/tdt4160/lib/comments'
import { setVideoSeen, store, type VideoState } from '#/subjects/tdt4160/lib/store'
import { coverage, getPart, latestPart, nextUnseenPart, partTitle, type Part } from '#/subjects/tdt4160/lib/videos'

export const Route = createFileRoute('/tdt4160/video/')({
  head: () => ({ meta: [{ title: 'Video · TDT4160' }] }),
  component: Videos,
})

const allKeys = lectures.flatMap((l) => l.videos.map((_, i) => videoKey(l, i + 1)))

function Videos() {
  const hydrated = useHydrated()
  const rows = store.useRows<VideoState>('videos')
  const notes = useCommentCounts()
  const seen = new Set(hydrated ? rows.filter((r) => r.seen).map((r) => r.id) : [])
  const watched: Record<string, number> = {}
  if (hydrated) for (const r of rows) watched[r.id] = coverage(r.watch)
  const last = hydrated ? latestPart(rows) : undefined
  const lastPart = last && getPart(last.id)
  // Neste er det første usette etter det du så sist. Har du ikke sett det ferdig, er det fortsatt det du holder på med.
  const next = last && seen.has(last.id) ? nextUnseenPart(last.id, seen) : undefined

  return (
    <Win title="Video" icon="play" as="h1" status={['Opptakene ligger i Panopto og krever NTNU-innlogging.']}>
      <p className="muted" style={{ margin: 0 }}>
        Alle forelesningsopptakene fra høsten 2026. De fleste har to opptak, første og andre time. Et opptak blir merket som sett av seg selv når du har spilt det meste, eller du kan krysse av her.
      </p>
      <Progress done={allKeys.filter((k) => seen.has(k)).length} total={allKeys.length} label="Opptak du har sett" />
      {lastPart && last && (
        <div className="resume">
          <PartCard p={lastPart} label={`Sist åpnet · ${whenText(last.at, Date.now())}`} icon={<Icon name="play" />} pct={seen.has(lastPart.id) ? undefined : watched[lastPart.id]} />
          {next && <PartCard p={next} label="Neste" icon="→" />}
        </div>
      )}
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
                  <LectureRow l={l} seen={seen} watched={watched} notes={notes} last={last?.id} disabled={!hydrated} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </Win>
  )
}

function PartCard({ p, label, icon, pct }: { p: Part; label: string; icon: React.ReactNode; pct?: number }) {
  return (
    <Link to="/tdt4160/video/$id" params={{ id: p.lecture.id }} search={p.part === 2 ? { time: 2 } : {}} className="resume-card">
      <span className="resume-ico">{icon}</span>
      <span className="file-main">
        <span className="file-sub">{label}</span>
        <span className="file-name">{partTitle(p)}</span>
        {pct ? (
          <span className="resume-bar" aria-label={`${pct} % spilt av`}>
            <i style={{ width: `${pct}%` }} />
          </span>
        ) : null}
      </span>
    </Link>
  )
}

function LectureRow({ l, seen, watched, notes, last, disabled }: { l: Lecture; seen: Set<string>; watched: Record<string, number>; notes: Record<string, number>; last?: string; disabled: boolean }) {
  const topics = topicsOfLecture(l)
  // Notatene til opptakene (videosiden), for alle delene til sammen.
  const n = l.videos.reduce((sum, _, i) => sum + (notes[videoKey(l, i + 1)] ?? 0), 0)
  const done = l.videos.every((_, i) => seen.has(videoKey(l, i + 1)))
  return (
    <div className={`video-row${done ? ' is-seen' : ''}`}>
      <Link to="/tdt4160/video/$id" params={{ id: l.id }} className="file">
        <span className="video-code">{l.kind === 'gjest' ? 'G' : l.code}</span>
        <span className="file-main">
          <span className="file-name">{l.title}</span>
          <span className="file-sub muted">
            {[l.date && fmtDate(l.date), topics.length ? topics.map((t) => `T${t}`).join(' ') : '', n ? `${n} ${n === 1 ? 'notat' : 'notater'}` : ''].filter(Boolean).join(' · ')}
          </span>
        </span>
      </Link>
      <span className="video-parts">
        {l.videos.map((v, i) => {
          const key = videoKey(l, i + 1)
          const s = seen.has(key)
          const pct = s ? 0 : (watched[key] ?? 0)
          const name = partName(l, i + 1) || 'Opptak'
          return (
            <button
              key={v.panopto}
              type="button"
              className={`video-part${s ? ' on' : ''}${key === last ? ' is-last' : ''}`}
              aria-pressed={s}
              disabled={disabled}
              aria-label={`Sett: ${l.code} ${name.toLowerCase()}`}
              title={s ? `${name}: sett. Trykk for å fjerne.` : pct ? `${name}: ${pct} % spilt av. Trykk for å merke som sett.` : `${name}: trykk for å merke som sett.`}
              style={pct ? ({ '--p': `${pct}%` } as React.CSSProperties) : undefined}
              onClick={() => setVideoSeen(key, !s)}
            >
              <span className="video-check" aria-hidden="true">{s ? '✓' : ''}</span>
              {v.duration ?? (l.videos.length > 1 ? `${i + 1}. time` : 'Opptak')}
            </button>
          )
        })}
      </span>
    </div>
  )
}

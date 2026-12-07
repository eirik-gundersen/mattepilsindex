// Forsiden: oppgavetypene rangert etter hvor ofte og hvor tungt de kommer på eksamen (som TTK4115),
// med hvordan eksamen er bygget opp. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/').
import { Link, createFileRoute } from '@tanstack/react-router'
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/tdt4160/components/Icon'
import { Dot, Win } from '#/subjects/tdt4160/components/ui'
import { exams, problemAnchor, problems } from '#/subjects/tdt4160/data/exams'
import { taskTypes } from '#/subjects/tdt4160/data/tasktypes'
import { topicNames, topicIds } from '#/subjects/tdt4160/data/topics'
import { tierInfo, type Exam, type TaskType, type Tier } from '#/subjects/tdt4160/data/types'
import { usePageAnchor } from '#/subjects/tdt4160/lib/anchor'
import { drills } from '#/subjects/tdt4160/lib/drill'
import { knownOf, occurrences } from '#/subjects/tdt4160/lib/exams'
import riscvCss from '#/subjects/tdt4160/riscv.css?url'
import { setTaskTypeDone, store, useLevels, type Level, type TaskTypeState } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/')({
  head: () => ({ links: [{ rel: 'stylesheet', href: riscvCss }] }),
  component: Prioritert,
})

// Editoren (CodeMirror) og simulatoren hentes først når man nærmer seg verkstedet.
const RiscVLab = lazy(() => import('#/subjects/tdt4160/components/RiscV').then((m) => ({ default: m.RiscVLab })))

/** Verkstedet nederst på forsiden: skriv og kjør RISC-V uten å gå til en egen side. */
function Lab() {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setNear(true), { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [near])
  const waiting = <div className="lab-bench lab-wait" aria-hidden="true" />
  return (
    <section ref={ref} className="lab" aria-labelledby="lab-title">
      <header className="lab-head">
        <p className="lab-kicker">Verksted</p>
        <h2 id="lab-title">Kjør RISC-V rett her</h2>
        <p className="lab-sub">RV32IM med ecall for utskrift. Koden lagres og er den samme som på RISC-V-siden.</p>
      </header>
      {near ? <Suspense fallback={waiting}><RiscVLab /></Suspense> : waiting}
    </section>
  )
}

const news = [
  'Spørretime 14. des. 13:15 i F1',
  'Hjelpemidler: RISC-V Reference Card og ordliste',
  '«Forklar» gir egne poeng',
]

/** Kunngjøringene som ett punkt som toner over til neste hvert 5. sekund. Alle står i lista (og leses av
 *  skjermlesere), men bare ett vises. Står stille mens man peker på det. */
function News() {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused || news.length < 2) return
    const t = setInterval(() => setI((n) => (n + 1) % news.length), 5000)
    return () => clearInterval(t)
  }, [paused])
  return (
    <ul className="news" aria-label="Nytt" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {news.map((n, k) => (
        <li key={n} className={k === i ? 'on' : undefined}>
          {n}
        </li>
      ))}
    </ul>
  )
}

function openTaskType(anchor: string) {
  const details = document.getElementById(anchor)
  if (!(details instanceof HTMLDetailsElement)) return
  details.open = true
  details.scrollIntoView({ block: 'start' })
}

function Prioritert() {
  const hydrated = useHydrated()
  const anchor = usePageAnchor()
  const rows = store.useRows<TaskTypeState>('tasktypes')
  const levels = useLevels('problems')
  const [hideDone, setHideDone] = store.useStored<boolean>('ui:skjul-gjort', false)
  const done = new Set(hydrated ? rows.filter((r) => r.done).map((r) => r.id) : [])
  const next = taskTypes.find((t) => !done.has(t.id))
  const drill = next?.drill ?? 'koding'
  const reviewCount = hydrated ? problems.filter((p) => levels[p.key] === 0 || levels[p.key] === 1).length : 0
  const tiers = [1, 2, 3, 4] as Tier[]
  const recent = exams.filter((e) => e.relevance === 1)

  useEffect(() => {
    if (anchor.startsWith('t-')) openTaskType(anchor)
  }, [anchor, hydrated])

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-text">
          <h1 id="hero-title">TDT4160 Datamaskiner.</h1>
          <News />
        </div>
        <div className="hero-art">
          <div className="hero-card">
            <p className="hero-card-title">Fortsett</p>
            <div className="row hero-actions">
              {next ? (
                <a
                  href={`#t-${next.id}`}
                  className="btn btn-primary"
                  onClick={(event) => {
                    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
                    openTaskType(`t-${next.id}`)
                  }}
                >
                  Neste: {next.title}
                </a>
              ) : (
                <span>Alt krysset av.</span>
              )}
              {reviewCount > 0 && (
                <Link to="/tdt4160/ov" search={{ modus: 'oppgaver', vurdering: 'repeter' }} className="btn">
                  Repeter ({reviewCount})
                </Link>
              )}
              <Link to="/tdt4160/ov" search={{ modus: 'drill', type: drill }} className="btn">
                Drill: {drills[drill].title}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="cols">
        <div className="stack">
          <Register done={done} hydrated={hydrated} hideDone={hideDone} setHideDone={setHideDone} />

          {!taskTypes.length && <p className="empty">Oppgavetypene lastes inn …</p>}
          {tiers.map((tier) => {
            const list = taskTypes.filter((t) => t.tier === tier && (!hideDone || !done.has(t.id) || anchor === `t-${t.id}`))
            if (!list.length) return null
            return (
              <Win
                key={tier}
                id={`niva-${tier}`}
                title={`Nivå ${tier} · ${tierInfo[tier].name}`}
                icon={tier === 1 ? 'star' : 'chip'}
                dim={tier > 2}
                className="tier"
              >
                <div className="stack" style={{ gap: 6 }}>
                  {list.map((t) => (
                    <TaskTypeItem key={t.id} t={t} done={done.has(t.id)} hydrated={hydrated} levels={levels} />
                  ))}
                </div>
              </Win>
            )
          })}
        </div>

        <div className="stack">
          <Anatomy exams={recent} />
          <div className="mid-art">
          <Win title="Drill" icon="computer">
            <ul className="icons">
              <li>
                <Link to="/tdt4160/ov" search={{ modus: 'drill', type: 'koding' }} className="icon-tile">
                  <Icon name="chip" large />
                  <span className="icon-name">Maskinkode</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/ov" search={{ modus: 'drill', type: 'flyttall' }} className="icon-tile">
                  <Icon name="chip" large />
                  <span className="icon-name">Flyttall</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/ov" search={{ modus: 'drill', type: 'cache' }} className="icon-tile">
                  <Icon name="chip" large />
                  <span className="icon-name">Cache</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/riscv" className="icon-tile">
                  <Icon name="computer" large />
                  <span className="icon-name">Kjør RISC-V</span>
                </Link>
              </li>
            </ul>
          </Win>
          </div>
        </div>
      </div>

      <Lab />
    </>
  )
}

/** Poengene oppgavetypen har gitt i settene med dagens pensum. Summen over alle typene er alle poengene i de settene. */
const recentPoints = (t: TaskType) => occurrences(t).filter((r) => r.exam.relevance === 1).reduce((n, r) => n + (r.problem.points ?? 0), 0)
const plain = (tex: string) => tex.replace(/\$/g, '')

/**
 * Oppgavetypene som et register: én bit per type, med nivåene som felt (som instruksjonsformatene på Reference Card).
 * Mest signifikante bit er den viktigste typen. Gjort = 1. Ved lasting skrives registeret bit for bit.
 */
function Register({ done, hydrated, hideDone, setHideDone }: { done: Set<string>; hydrated: boolean; hideDone: boolean; setHideDone: (v: boolean) => void }) {
  const [boot, setBoot] = useState(true)
  useEffect(() => {
    if (!hydrated) return
    const id = window.setTimeout(() => setBoot(false), 1600)
    return () => window.clearTimeout(id)
  }, [hydrated])

  const n = taskTypes.length
  if (!n) return null
  const tiers = ([1, 2, 3, 4] as Tier[]).map((tier) => taskTypes.filter((t) => t.tier === tier)).filter((list) => list.length)
  const pts = new Map(taskTypes.map((t) => [t.id, recentPoints(t)]))
  const sum = (list: TaskType[]) => list.reduce((s, t) => s + (pts.get(t.id) ?? 0), 0)
  const totalPts = sum(taskTypes)
  const donePts = sum(taskTypes.filter((t) => done.has(t.id)))
  const pct = totalPts ? Math.round((donePts / totalPts) * 100) : 0
  const sets = exams.filter((e) => e.relevance === 1).length

  // Registerverdien i hex: første type er bit n−1.
  const bits = taskTypes.map((t) => (done.has(t.id) ? '1' : '0')).join('')
  const padded = bits.padStart(Math.ceil(n / 4) * 4, '0')
  const hex = padded.replace(/[01]{4}/g, (b) => parseInt(b, 2).toString(16).toUpperCase())

  const open = tiers.find((list) => list.some((t) => !done.has(t.id)))
  const openLeft = open ? sum(open.filter((t) => !done.has(t.id))) : 0
  const widest = Math.max(...tiers.map((l) => l.length))

  return (
    <Win title="Oppgavetyper" icon="chip">
      <div className="reg-lcd" aria-live="polite">
        <span className="reg-hex">
          <span className="reg-name">x{n}</span> = 0x{hex}
        </span>
        <span className="reg-pct">
          <strong>{pct}&nbsp;%</strong> av poengene
        </span>
      </div>

      <div
        className={`reg ${hydrated ? 'live' : ''} ${hydrated && boot ? 'boot' : ''}`}
        style={{ '--tpl': tiers.map((l) => `minmax(4.5rem, ${l.length}fr)`).join(' '), '--cols-sm': widest } as CSSProperties}
      >
        {tiers.map((list) => {
          const tier = list[0].tier
          const first = taskTypes.indexOf(list[0])
          const d = list.filter((t) => done.has(t.id)).length
          const full = d === list.length
          const label = `Nivå ${tier} ${tierInfo[tier].name}`
          const hidden = hideDone && full
          return (
            <div
              key={tier}
              className={`reg-field ${full ? 'full' : ''}`}
              style={{ '--span': list.length } as CSSProperties}
              role="group"
              aria-label={`${label}: ${d} av ${list.length} gjort, ${sum(list)} poeng`}
            >
              <span className="reg-idx" aria-hidden>
                <span>{n - 1 - first}</span>
                {list.length > 1 && <span>{n - first - list.length}</span>}
              </span>
              <span className="reg-bits">
                {list.map((t, j) => {
                  const on = done.has(t.id)
                  const i = first + j
                  return (
                    <a
                      key={t.id}
                      href={`#t-${t.id}`}
                      className={`reg-bit ${on ? 'on' : ''}`}
                      style={{ '--i': i } as CSSProperties}
                      title={`${plain(t.title)} (${pts.get(t.id)} p)`}
                      aria-label={`${plain(t.title)}, ${on ? 'gjort' : 'ikke gjort'}`}
                      onClick={(event) => {
                        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
                        openTaskType(`t-${t.id}`)
                      }}
                    >
                      <span key={on ? 1 : 0} className="reg-face">
                        {on ? 1 : 0}
                      </span>
                    </a>
                  )
                })}
              </span>
              {hidden ? (
                <span className="reg-label">
                  {tierInfo[tier].name} <span className="reg-count">{d}/{list.length}</span>
                </span>
              ) : (
                <a className="reg-label" href={`#niva-${tier}`}>
                  {tierInfo[tier].name} <span className="reg-count">{d}/{list.length}</span>
                </a>
              )}
            </div>
          )
        })}
      </div>

      <div className="reg-foot">
        <span className="muted">
          {open ? (
            <>
              {openLeft} p igjen i nivå {open[0].tier}. Poengene er fra de {sets} siste settene.
            </>
          ) : (
            <>Alle {n} sitter. Det er alle poengene i de {sets} siste settene.</>
          )}
        </span>
        <label className="row" style={{ gap: 6 }}>
          <input type="checkbox" checked={hydrated && hideDone} onChange={(e) => setHideDone(e.target.checked)} />
          Skjul gjort
        </label>
      </div>
    </Win>
  )
}

function TaskTypeItem({ t, done, hydrated, levels }: { t: TaskType; done: boolean; hydrated: boolean; levels: Record<string, Level | undefined> }) {
  const refs = occurrences(t)
  const recent = refs.filter((r) => r.exam.relevance === 1)
  return (
    <details className="tt ux-anchor" id={`t-${t.id}`}>
      <summary>
        <span className="row" style={{ gap: 8, flexWrap: 'nowrap', minWidth: 0 }}>
          <span className="tt-title" style={done ? { textDecoration: 'line-through' } : undefined}>
            <Tex>{t.title}</Tex>
          </span>
        </span>
        <span className="tt-tags">
          {refs.length > 0 && <span className="tag">{hydrated ? knownOf(refs, levels) : 0}/{refs.length} kan</span>}
          {t.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </span>
        <span className="tt-task">
          <Tex>{t.task}</Tex>
        </span>
      </summary>
      <div className="tt-body">
        <div className="row">
          <label className="row" style={{ gap: 6, fontWeight: 700 }}>
            <input type="checkbox" checked={hydrated && done} disabled={!hydrated} onChange={(e) => setTaskTypeDone(t.id, e.target.checked)} />
            Kan denne
          </label>
        </div>
        <nav className="row tt-go" aria-label="Gå videre">
          {recent.length > 0 && (
            <Link to="/tdt4160/ov" search={{ modus: 'oppgaver', type: t.id }} className="btn btn-primary">
              Øv på oppgavene ({refs.length})
            </Link>
          )}
          {t.drill && (
            <Link to="/tdt4160/ov" search={{ modus: 'drill', type: t.drill }} className="btn">
              Drill
            </Link>
          )}
          <Link to="/tdt4160/tema/$id" params={{ id: t.topic }} className="btn">
            Pensum: T{t.topic} {topicNames[t.topic]}
          </Link>
        </nav>
        <div>
          <h3>Metode</h3>
          <ol className="steps">
            {t.method.map((m, i) => (
              <li key={i}>
                <Md>{m}</Md>
              </li>
            ))}
          </ol>
        </div>
        {t.traps.length > 0 && (
          <div>
            <h3>Feller</h3>
            <ul className="traps">
              {t.traps.map((m) => (
                <li key={m}>
                  <Tex>{m}</Tex>
                </li>
              ))}
            </ul>
          </div>
        )}
        {refs.length > 0 && (
          <div>
            <h3>På eksamen</h3>
            <div className="chips">
              {refs.map((r) => (
                <Link key={r.key} to="/tdt4160/eksamen/$id" params={{ id: r.exam.id }} hash={problemAnchor(r.problem.id)} className={`chip ${r.exam.relevance > 1 ? 'stale' : ''}`}>
                  <Dot level={hydrated ? levels[r.key] : undefined} />
                  {r.exam.id.toUpperCase()} {r.problem.id}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </details>
  )
}

/** Hvordan de siste eksamenene fordeler poengene på temaene: én stolpe per eksamen. */
function Anatomy({ exams }: { exams: Exam[] }) {
  if (!exams.length) return null
  return (
    <Win title="Poeng per oppgave" icon="floppy">
      <div className="stack" style={{ gap: 8 }}>
        {exams.map((e) => {
          const parts = e.sections.map((s) => ({
            s,
            pts: s.problems.reduce((n, p) => n + (p.points ?? 0), 0),
            topic: s.problems[0]?.topic,
          }))
          const total = parts.reduce((n, p) => n + p.pts, 0) || 1
          return (
            <Link key={e.id} to="/tdt4160/eksamen/$id" params={{ id: e.id }} className="anat" aria-label={`${e.id.toUpperCase()}: ${parts.map((p) => `${p.s.title} ${p.pts} poeng`).join(', ')}`}>
              <span className="anat-name">{e.id.toUpperCase()}</span>
              <span className="anat-bar">
                {parts.map((p) => (
                  <i key={p.s.num} className={`tc-${p.topic}`} style={{ flexGrow: p.pts }} title={`${p.s.num}. ${p.s.title}: ${p.pts} p`}>
                    {p.pts / total > 0.07 ? p.s.num : ''}
                  </i>
                ))}
              </span>
            </Link>
          )
        })}
      </div>
      <ul className="legend">
        {topicIds.map((id) => (
          <li key={id}>
            <i className={`tc-${id}`} /> T{id} {topicNames[id]}
          </li>
        ))}
      </ul>
    </Win>
  )
}

// Øv: tilfeldige eksamensoppgaver, kontrollspørsmål som kort, og drill som lager nye oppgaver.
// Modus og utvalg ligger i adressen, så de kan lenkes til. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/ov').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import { ProblemCard, SectionContext } from '#/subjects/tdt4160/components/Problem'
import { QuestionItem } from '#/subjects/tdt4160/components/Question'
import { Win } from '#/subjects/tdt4160/components/ui'
import { problems, type ProblemRef } from '#/subjects/tdt4160/data/exams'
import { taskTypes } from '#/subjects/tdt4160/data/tasktypes'
import { topicIds, topicNames, topics } from '#/subjects/tdt4160/data/topics'
import type { DrillId, TopicId } from '#/subjects/tdt4160/data/types'
import { drills, seeded, type DrillTask } from '#/subjects/tdt4160/lib/drill'
import { occurrences } from '#/subjects/tdt4160/lib/exams'
import { questionKey, store, useLevels, type DrillEvent, type Level } from '#/subjects/tdt4160/lib/store'

type Modus = 'oppgaver' | 'sporsmal' | 'drill'
type Search = { modus?: Modus; type?: string; tema?: TopicId }

const drillIds = Object.keys(drills) as DrillId[]
const isTopic = (v: unknown): v is TopicId => typeof v === 'string' && (topicIds as string[]).includes(v)

export const Route = createFileRoute('/tdt4160/ov')({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...((s.modus === 'sporsmal' || s.modus === 'drill' || s.modus === 'oppgaver') && { modus: s.modus }),
    ...(typeof s.type === 'string' && s.type && { type: s.type }),
    ...(isTopic(s.tema) && { tema: s.tema }),
  }),
  head: () => ({ meta: [{ title: 'Øv · TDT4160' }] }),
  component: Practice,
})

function Practice() {
  const { modus = 'oppgaver', type, tema } = Route.useSearch()
  return (
    <div className="stack" style={{ gap: 0 }}>
      <h1 className="sr-only">Øv</h1>
      <nav className="tabs" aria-label="Øvingsform">
        {(
          [
            ['oppgaver', 'Eksamensoppgaver'],
            ['sporsmal', 'Kontrollspørsmål'],
            ['drill', 'Drill'],
          ] as const
        ).map(([m, text]) => (
          <Link
            key={m}
            to="/tdt4160/ov"
            search={m === 'oppgaver' ? {} : { modus: m }}
            activeProps={{ 'aria-current': modus === m ? 'page' : undefined, className: '' }}
            inactiveProps={{ 'aria-current': modus === m ? 'page' : undefined }}
          >
            {text}
          </Link>
        ))}
      </nav>
      <div className="tab-panel">
        {modus === 'drill' ? (
          <Drill type={drillIds.includes(type as DrillId) ? (type as DrillId) : 'koding'} />
        ) : modus === 'sporsmal' ? (
          <Cards tema={tema} />
        ) : (
          <Problems type={type} tema={tema} />
        )}
      </div>
    </div>
  )
}

/** Plukker tilfeldig, men oftest det du ikke kan ennå. */
function pickWeighted<T>(list: T[], level: (t: T) => Level | undefined, avoid?: T): T | undefined {
  const pool = list.length > 1 && avoid ? list.filter((t) => t !== avoid) : list
  const weight = (t: T) => ({ 0: 6, 1: 4, 2: 1 } as const)[level(t) ?? 0] + (level(t) === undefined ? 2 : 0)
  const sum = pool.reduce((n, t) => n + weight(t), 0)
  let r = Math.random() * sum
  for (const t of pool) if ((r -= weight(t)) < 0) return t
  return pool[0]
}

function Problems({ type, tema }: { type?: string; tema?: TopicId }) {
  const navigate = Route.useNavigate()
  const hydrated = useHydrated()
  const levels = useLevels('problems')
  const [scope, setScope] = store.useStored<'nye' | 'alle'>('ui:ov-utvalg', 'nye')
  const tt = taskTypes.find((t) => t.id === type)

  const pool = useMemo(() => {
    let list: ProblemRef[] = tt ? occurrences(tt) : problems.filter((p) => !p.problem.outOfScope)
    if (tema) list = list.filter((p) => p.problem.topic === tema)
    if (!tt && scope === 'nye') list = list.filter((p) => p.exam.relevance === 1)
    return list
  }, [tt, tema, scope])

  const [current, setCurrent] = useState<ProblemRef | undefined>()
  const next = () => setCurrent((prev) => pickWeighted(pool, (p) => levels[p.key], prev))
  // Ny oppgave når utvalget endres (og første gang etter hydrering, så vurderingene teller).
  useEffect(() => {
    if (hydrated) setCurrent(pickWeighted(pool, (p) => levels[p.key]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, hydrated])

  const set = (s: Search) => navigate({ search: { modus: 'oppgaver', ...s }, replace: true, resetScroll: false })

  return (
    <>
      <div className="row">
        <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
          Type
          <select className="select" value={type ?? ''} onChange={(e) => set({ type: e.target.value || undefined, tema })}>
            <option value="">Alle</option>
            {taskTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tier}. {t.title}
              </option>
            ))}
          </select>
        </label>
        <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
          Tema
          <select className="select" value={tema ?? ''} onChange={(e) => set({ type, tema: isTopic(e.target.value) ? e.target.value : undefined })}>
            <option value="">Alle</option>
            {topicIds.map((id) => (
              <option key={id} value={id}>
                T{id} {topicNames[id]}
              </option>
            ))}
          </select>
        </label>
        {!tt && (
          <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
            <input type="checkbox" checked={!hydrated || scope === 'nye'} onChange={(e) => setScope(e.target.checked ? 'nye' : 'alle')} />
            Bare samme pensum som nå
          </label>
        )}
        <span className="muted" style={{ fontSize: '0.8125rem' }}>
          {pool.length} oppgaver
        </span>
      </div>

      {!current ? (
        <p className="empty">{hydrated ? 'Ingen oppgaver i utvalget.' : 'Laster …'}</p>
      ) : (
        <div key={current.key} className="stack" style={{ gap: 10 }}>
          <div className="row spread">
            <Link to="/tdt4160/eksamen/$id" params={{ id: current.exam.id }} hash={`s-${current.section.num}`} style={{ fontSize: '0.875rem' }}>
              {current.exam.title}, oppgave {current.section.num}: {current.section.title}
            </Link>
            <button type="button" className="btn btn-primary" onClick={next}>
              Neste oppgave ►
            </button>
          </div>
          <SectionContext section={current.section} />
          <ProblemCard p={current} withSource />
        </div>
      )}
    </>
  )
}

function Cards({ tema }: { tema?: TopicId }) {
  const navigate = Route.useNavigate()
  const hydrated = useHydrated()
  const levels = useLevels('questions')
  const pool = useMemo(() => topics.filter((t) => !tema || t.id === tema).flatMap((t) => t.questions.map((q) => ({ t, q, key: questionKey(t.id, q.id) }))), [tema])
  type Card = (typeof pool)[number]
  const [current, setCurrent] = useState<Card | undefined>()
  useEffect(() => {
    if (hydrated) setCurrent(pickWeighted(pool, (c) => levels[c.key]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, hydrated])

  return (
    <>
      <div className="row">
        <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
          Tema
          <select
            className="select"
            value={tema ?? ''}
            onChange={(e) => navigate({ search: { modus: 'sporsmal', tema: isTopic(e.target.value) ? e.target.value : undefined }, replace: true, resetScroll: false })}
          >
            <option value="">Alle</option>
            {topicIds.map((id) => (
              <option key={id} value={id}>
                T{id} {topicNames[id]}
              </option>
            ))}
          </select>
        </label>
        <span className="muted" style={{ fontSize: '0.8125rem' }}>
          {pool.length} spørsmål · {hydrated ? pool.filter((c) => levels[c.key] === 2).length : 0} kan
        </span>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-primary" onClick={() => setCurrent((prev) => pickWeighted(pool, (c) => levels[c.key], prev))} disabled={!current}>
          Neste spørsmål ►
        </button>
      </div>
      {current ? (
        <div className="sunken" key={current.key}>
          <p className="muted" style={{ fontSize: '0.8125rem', marginBottom: 6 }}>
            <Link to="/tdt4160/tema/$id" params={{ id: current.t.id }}>
              T{current.t.id} {current.t.title}
            </Link>
          </p>
          <QuestionItem topic={current.t.id} q={current.q} n={current.t.questions.indexOf(current.q) + 1} />
        </div>
      ) : (
        <p className="empty">{hydrated ? 'Ingen spørsmål i utvalget.' : 'Laster …'}</p>
      )}
    </>
  )
}

function Drill({ type }: { type: DrillId }) {
  const navigate = Route.useNavigate()
  const drill = drills[type]
  const [seed, setSeed] = useState<number | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<ReturnType<DrillTask['check']> | null>(null)
  const [reveal, setReveal] = useState(false)
  const [streak, setStreak] = useState(0)

  // Oppgaven lages først i nettleseren, så server og klient ikke viser forskjellige tall.
  useEffect(() => setSeed(Math.floor(Math.random() * 2 ** 31)), [type])
  const task = useMemo(() => (seed === null ? null : drill.make(seeded(seed))), [drill, seed])

  const fresh = () => {
    setSeed(Math.floor(Math.random() * 2 ** 31))
    setAnswers({})
    setResult(null)
    setReveal(false)
  }
  const check = () => {
    if (!task) return
    const r = task.check(answers)
    setResult(r)
    setStreak((s) => (r.ok ? s + 1 : 0))
    store.log<DrillEvent>('drill', { drill: type, ok: r.ok })
    if (r.ok) setReveal(true)
  }

  return (
    <>
      <div className="row" role="group" aria-label="Øvelse">
        {drillIds.map((id) => (
          <button
            key={id}
            type="button"
            className="btn btn-sm"
            aria-pressed={id === type}
            onClick={() => {
              setAnswers({})
              setResult(null)
              setReveal(false)
              setStreak(0)
              navigate({ search: { modus: 'drill', type: id }, replace: true, resetScroll: false })
            }}
          >
            {drills[id].title}
          </button>
        ))}
      </div>
      <Win title={`${drill.title.toUpperCase()}.EXE`} icon="chip" status={[drill.blurb, `Rekke: ${streak}`]}>
        {!task ? (
          <p className="empty">Lager oppgave …</p>
        ) : (
          <form
            className="stack"
            style={{ gap: 12 }}
            onSubmit={(e) => {
              e.preventDefault()
              check()
            }}
          >
            <div className="sunken">
              <Md>{task.prompt}</Md>
            </div>
            {type === 'koding' && (
              <p className="muted" style={{ fontSize: '0.8125rem' }}>
                Drillen følger standard RISC-V: funct7 = 0100000 for sub og sra. Tabellene på d25, k25 og k26 har gitt 0110000 for sub, så bruk tabellen hvis eksamen har en.
              </p>
            )}
            <div className="fields">
              {task.inputs.map((inp) => {
                const st = result ? (result.perInput[inp.id] ? 'ok' : 'bad') : ''
                return (
                  <label key={inp.id} className={`field ${st}`} style={task.inputs.length === 1 ? { gridColumn: '1 / -1' } : undefined}>
                    <span>{inp.label}</span>
                    <input
                      className={inp.mono ? 'mono' : ''}
                      value={answers[inp.id] ?? ''}
                      placeholder={inp.placeholder}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      onChange={(e) => {
                        setAnswers((a) => ({ ...a, [inp.id]: e.target.value }))
                        setResult(null)
                      }}
                    />
                  </label>
                )
              })}
            </div>
            <div className="row">
              <button type="submit" className="btn btn-primary">
                Sjekk
              </button>
              <button type="button" className="btn" onClick={() => setReveal(!reveal)} aria-expanded={reveal}>
                {reveal ? 'Skjul løsning' : 'Vis løsning'}
              </button>
              <button type="button" className="btn" onClick={fresh}>
                Ny oppgave
              </button>
              <span role="status" className={`verdict ${result ? (result.ok ? 'ok' : 'bad') : ''}`}>
                {result ? (result.ok ? 'RIKTIG!' : 'Ikke helt') : ''}
              </span>
            </div>
            {reveal && (
              <div className="answer">
                <span className="answer-label">Løsning</span>
                <Md>{task.solution}</Md>
                {task.steps.length > 0 && (
                  <ol className="steps">
                    {task.steps.map((s, i) => (
                      <li key={i}>
                        <Md>{s}</Md>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </form>
        )}
      </Win>
    </>
  )
}

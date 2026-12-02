// Øv: tilfeldige eksamensoppgaver, kontrollspørsmål som kort, og drill som lager nye oppgaver.
// Modus og utvalg ligger i adressen, så de kan lenkes til. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/ov').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import { PracticeKeys } from '#/subjects/tdt4160/components/PracticeKeys'
import { ProblemCard, SectionContext } from '#/subjects/tdt4160/components/Problem'
import { QuestionItem } from '#/subjects/tdt4160/components/Question'
import { Win } from '#/subjects/tdt4160/components/ui'
import { problemAnchor, problems, type ProblemRef } from '#/subjects/tdt4160/data/exams'
import { taskTypes } from '#/subjects/tdt4160/data/tasktypes'
import { topicIds, topicNames, topics } from '#/subjects/tdt4160/data/topics'
import type { DrillId, TopicId } from '#/subjects/tdt4160/data/types'
import { drills, seeded, type DrillTask } from '#/subjects/tdt4160/lib/drill'
import { occurrences } from '#/subjects/tdt4160/lib/exams'
import { questionKey, store, useLevels, type DrillEvent, type Level } from '#/subjects/tdt4160/lib/store'

type Modus = 'oppgaver' | 'sporsmal' | 'drill'
type Search = { modus?: Modus; type?: string; tema?: TopicId; vurdering?: 'repeter' }

const drillIds = Object.keys(drills) as DrillId[]
const isTopic = (v: unknown): v is TopicId => typeof v === 'string' && (topicIds as string[]).includes(v)

export const Route = createFileRoute('/tdt4160/ov')({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...((s.modus === 'sporsmal' || s.modus === 'drill' || s.modus === 'oppgaver') && { modus: s.modus }),
    ...(typeof s.type === 'string' && s.type && { type: s.type }),
    ...(isTopic(s.tema) && { tema: s.tema }),
    ...(s.vurdering === 'repeter' && { vurdering: s.vurdering }),
  }),
  head: () => ({ meta: [{ title: 'Øv · TDT4160' }] }),
  component: Practice,
})

function Practice() {
  const { modus = 'oppgaver', type, tema, vurdering } = Route.useSearch()
  const drill = drillIds.find((id) => id === type) ?? 'koding'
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
          <Drill key={drill} type={drill} />
        ) : modus === 'sporsmal' ? (
          <Cards tema={tema} />
        ) : (
          <Problems type={type} tema={tema} review={vurdering === 'repeter'} />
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

function usePracticeDeck<T extends { key: string }>(pool: T[], levels: Record<string, Level | undefined>, review = false) {
  const hydrated = useHydrated()
  const [current, setCurrent] = useState<T>()
  const [round, setRound] = useState(0)
  const card = useRef<HTMLDivElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const level = (item: T) => levels[item.key]
  const eligible = review ? pool.filter((item) => level(item) === 0 || level(item) === 1) : pool
  const next = () => {
    setCurrent(pickWeighted(eligible, level, current))
    setRound((r) => r + 1)
  }

  useEffect(() => {
    if (hydrated) setCurrent(pickWeighted(eligible, level))
    // Behold kortet ved egenvurdering. Bruk de nye nivåene ved neste trekk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, hydrated, review])

  useEffect(() => {
    if (!round || !card.current) return
    card.current.focus({ preventScroll: true })
    card.current.scrollIntoView({ block: 'start' })
  }, [round])

  return { hydrated, current, round, next, card, nextButton, count: eligible.length, focusNext: () => nextButton.current?.focus() }
}

function Problems({ type, tema, review }: { type?: string; tema?: TopicId; review: boolean }) {
  const navigate = Route.useNavigate()
  const levels = useLevels('problems')
  const [scope, setScope] = store.useStored<'nye' | 'alle'>('ui:ov-utvalg', 'nye')
  const tt = taskTypes.find((t) => t.id === type)

  const pool = useMemo(() => {
    let list: ProblemRef[] = tt ? occurrences(tt) : review ? problems : problems.filter((p) => !p.problem.outOfScope)
    if (tema) list = list.filter((p) => p.problem.topic === tema)
    if (!tt && !review && scope === 'nye') list = list.filter((p) => p.exam.relevance === 1)
    return list
  }, [tt, tema, scope, review])
  const { hydrated, current, round, next, card, nextButton, count, focusNext } = usePracticeDeck(pool, levels, review)

  const set = (s: Search) =>
    navigate({ search: { modus: 'oppgaver', type, tema, vurdering: review ? 'repeter' : undefined, ...s }, replace: true, resetScroll: false })

  return (
    <>
      <div className="row">
        <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
          Type
          <select className="select" value={type ?? ''} onChange={(e) => set({ type: e.target.value || undefined })}>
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
          <select className="select" value={tema ?? ''} onChange={(e) => set({ tema: isTopic(e.target.value) ? e.target.value : undefined })}>
            <option value="">Alle</option>
            {topicIds.map((id) => (
              <option key={id} value={id}>
                T{id} {topicNames[id]}
              </option>
            ))}
          </select>
        </label>
        <label className="row ux-filter">
          <input type="checkbox" checked={review} onChange={(e) => set({ vurdering: e.target.checked ? 'repeter' : undefined })} />
          Kan ikke eller usikker
        </label>
        {!tt && !review && (
          <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
            <input type="checkbox" checked={!hydrated || scope === 'nye'} onChange={(e) => setScope(e.target.checked ? 'nye' : 'alle')} />
            Bare samme pensum
          </label>
        )}
        <span className="muted" style={{ fontSize: '0.8125rem' }}>
          {count} {count === 1 ? 'oppgave' : 'oppgaver'}
        </span>
      </div>

      {!current ? (
        <p className="empty">{hydrated ? 'Ingen oppgaver i utvalget.' : 'Laster …'}</p>
      ) : (
        <>
          <PracticeKeys />
          <div key={`${current.key}-${round}`} className="stack ux-anchor" style={{ gap: 10 }} ref={card} tabIndex={-1} role="group" aria-label="Eksamensoppgave">
            <Link to="/tdt4160/eksamen/$id" params={{ id: current.exam.id }} hash={problemAnchor(current.problem.id)} style={{ fontSize: '0.875rem' }}>
              {current.exam.title}, oppgave {current.problem.id}
            </Link>
            <SectionContext section={current.section} />
            <ProblemCard p={current} withSource onNext={next} onRated={focusNext} />
          </div>
          <div className="row">
            <button ref={nextButton} type="button" className="btn btn-primary" onClick={next}>
              Neste oppgave ►
            </button>
          </div>
        </>
      )}
    </>
  )
}

function Cards({ tema }: { tema?: TopicId }) {
  const navigate = Route.useNavigate()
  const levels = useLevels('questions')
  const pool = useMemo(() => topics.filter((t) => !tema || t.id === tema).flatMap((t) => t.questions.map((q) => ({ t, q, key: questionKey(t.id, q.id) }))), [tema])
  const { hydrated, current, round, next, card, nextButton, focusNext } = usePracticeDeck(pool, levels)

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
      </div>
      {current ? (
        <>
          <PracticeKeys answer="svar" />
          <div className="sunken ux-anchor" key={`${current.key}-${round}`} ref={card} tabIndex={-1} role="group" aria-label="Kontrollspørsmål">
            <p className="muted" style={{ fontSize: '0.8125rem', marginBottom: 6 }}>
              <Link to="/tdt4160/tema/$id" params={{ id: current.t.id }}>
                T{current.t.id} {current.t.title}
              </Link>
            </p>
            <QuestionItem topic={current.t.id} q={current.q} n={current.t.questions.indexOf(current.q) + 1} onNext={next} onRated={focusNext} />
          </div>
          <div className="row">
            <button ref={nextButton} type="button" className="btn btn-primary" onClick={next}>
              Neste spørsmål ►
            </button>
          </div>
        </>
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
  const [stats, setStats] = useState({ correct: 0, attempts: 0, streak: 0 })
  const firstField = useRef<HTMLInputElement>(null)

  // Oppgaven lages først i nettleseren, så server og klient ikke viser forskjellige tall.
  useEffect(() => setSeed(Math.floor(Math.random() * 2 ** 31)), [])
  const task = useMemo(() => (seed === null ? null : drill.make(seeded(seed))), [drill, seed])
  useEffect(() => {
    if (task) firstField.current?.focus()
  }, [task])

  const fresh = () => {
    setSeed((prev) => (prev ?? 0) + 1)
    setAnswers({})
    setResult(null)
    setReveal(false)
  }
  const check = () => {
    if (!task) return
    const r = task.check(answers)
    setResult(r)
    setStats((s) => ({
      correct: s.correct + Number(r.ok),
      attempts: s.attempts + 1,
      streak: r.ok ? s.streak + 1 : 0,
    }))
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
            onClick={() => navigate({ search: { modus: 'drill', type: id }, replace: true, resetScroll: false })}
          >
            {drills[id].title}
          </button>
        ))}
      </div>
      <Win title={drill.title} icon="chip">
        <div className="row ux-filter">
          <span>Rekke: {stats.streak}</span>
          <span>Riktig {stats.correct} av {stats.attempts}</span>
        </div>
        {!task ? (
          <p className="empty">Lager oppgave …</p>
        ) : (
          <form
            className="stack"
            style={{ gap: 12 }}
            onSubmit={(e) => {
              e.preventDefault()
              if (result?.ok) fresh()
              else check()
            }}
          >
            <div className="sunken">
              <Md>{task.prompt}</Md>
            </div>
            {type === 'koding' && (
              <p className="muted" style={{ fontSize: '0.8125rem' }}>
                Her er funct7 = 0100000 for sub og sra. Bruk eksamenstabellen for sub på d25, k25 og k26.
              </p>
            )}
            <div className="fields">
              {task.inputs.map((inp, i) => {
                const st = result ? (result.perInput[inp.id] ? 'ok' : 'bad') : ''
                return (
                  <label key={inp.id} className={`field ${st}`} style={task.inputs.length === 1 ? { gridColumn: '1 / -1' } : undefined}>
                    <span>{inp.label}</span>
                    <input
                      ref={i === 0 ? firstField : undefined}
                      className={inp.mono ? 'mono' : ''}
                      value={answers[inp.id] ?? ''}
                      placeholder={inp.placeholder}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      readOnly={result?.ok}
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
                {result?.ok ? 'Ny oppgave' : 'Sjekk'}
              </button>
              <button type="button" className="btn" onClick={() => setReveal(!reveal)} aria-expanded={reveal}>
                {reveal ? 'Skjul løsning' : 'Vis løsning'}
              </button>
              {!result?.ok && (
                <button type="button" className="btn" onClick={fresh}>
                  Ny oppgave
                </button>
              )}
              <span role="status" className={`verdict ${result ? (result.ok ? 'ok' : 'bad') : ''}`}>
                {result ? (result.ok ? 'Riktig!' : 'Ikke helt') : ''}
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

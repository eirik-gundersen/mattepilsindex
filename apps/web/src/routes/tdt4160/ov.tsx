// Øv: tilfeldige eksamensoppgaver, flashkort og drill som lager nye oppgaver.
// Modus, utvalg og oppgaven du er på ligger i adressen, så de kan lenkes til og overlever en refresh. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/ov').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import { PracticeKeys } from '#/subjects/tdt4160/components/PracticeKeys'
import { ProblemCard, SectionContext } from '#/subjects/tdt4160/components/Problem'
import { Flashcards, isDeck } from '#/subjects/tdt4160/components/Flashcards'
import { Win } from '#/subjects/tdt4160/components/ui'
import { followUps, getProblem, problemAnchor, problems, type ProblemRef } from '#/subjects/tdt4160/data/exams'
import { taskTypes } from '#/subjects/tdt4160/data/tasktypes'
import { topicIds, topicNames } from '#/subjects/tdt4160/data/topics'
import type { DeckId } from '#/subjects/tdt4160/data/flashcards'
import type { DrillId, TopicId } from '#/subjects/tdt4160/data/types'
import { drills, seeded, type DrillTask } from '#/subjects/tdt4160/lib/drill'
import { occurrences } from '#/subjects/tdt4160/lib/exams'
import { pickWeighted } from '#/subjects/tdt4160/lib/pick'
import { store, useLevels, type DrillEvent, type Level } from '#/subjects/tdt4160/lib/store'

type Modus = 'oppgaver' | 'flashkort' | 'drill'
type Search = { modus?: Modus; type?: string; tema?: TopicId; bunke?: DeckId; vurdering?: 'repeter'; oppgave?: string }

const drillIds = Object.keys(drills) as DrillId[]
const isTopic = (v: unknown): v is TopicId => typeof v === 'string' && (topicIds as string[]).includes(v)

export const Route = createFileRoute('/tdt4160/ov')({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...((s.modus === 'flashkort' || s.modus === 'drill' || s.modus === 'oppgaver') && { modus: s.modus }),
    // «sporsmal» var en egen modus før flashkortene kom hit. Gamle lenker får kontrollspørsmålsbunken.
    ...(s.modus === 'sporsmal' && { modus: 'flashkort' as const, bunke: 'sporsmal' as const }),
    ...(isDeck(s.bunke) && { bunke: s.bunke }),
    ...(typeof s.type === 'string' && s.type && { type: s.type }),
    ...(isTopic(s.tema) && { tema: s.tema }),
    ...(s.vurdering === 'repeter' && { vurdering: s.vurdering }),
    ...(typeof s.oppgave === 'string' && s.oppgave && { oppgave: s.oppgave }),
  }),
  head: () => ({ meta: [{ title: 'Øv · TDT4160' }] }),
  component: Practice,
})

function Practice() {
  const { modus = 'oppgaver', type, tema, bunke, vurdering, oppgave } = Route.useSearch()
  const navigate = Route.useNavigate()
  const drill = drillIds.find((id) => id === type) ?? 'koding'
  return (
    <div className="stack" style={{ gap: 0 }}>
      <h1 className="sr-only">Øv</h1>
      <nav className="tabs" aria-label="Øvingsform">
        {(
          [
            ['oppgaver', 'Eksamensoppgaver'],
            ['flashkort', 'Flashkort'],
            ['drill', 'Drill'],
          ] as const
        ).map(([m, text]) => (
          <Link
            key={m}
            to="/tdt4160/ov"
            // Eksplisitt modus også for oppgavene: et tomt søk matcher alle moduser, og da merker ruteren flere faner som aktive.
            search={{ modus: m }}
            activeProps={{ className: '' }}
            inactiveProps={{ 'aria-current': modus === m ? 'page' : undefined }}
          >
            {text}
          </Link>
        ))}
      </nav>
      <div className="tab-panel">
        {modus === 'drill' ? (
          <Drill key={drill} type={drill} />
        ) : modus === 'flashkort' ? (
          <Flashcards bunke={bunke} tema={tema} onChange={(f) => navigate({ search: { modus: 'flashkort', ...f }, replace: true, resetScroll: false })} />
        ) : (
          <Problems type={type} tema={tema} review={vurdering === 'repeter'} oppgave={oppgave} />
        )}
      </div>
    </div>
  )
}

/**
 * Trekker neste oppgave fra `pool`. `shown` er oppgaven som står i adressen: den beholdes ved refresh hvis den fortsatt er
 * i utvalget. `onPick` får hver nye oppgave, så den kan skrives til adressen. `lookup` finner oppgaven i adressen allerede
 * på serveren, så siden har full høyde når nettleseren gjenoppretter scroll-posisjonen ved refresh.
 */
function usePracticeDeck<T extends { key: string }>(
  pool: T[],
  levels: Record<string, Level | undefined>,
  review: boolean,
  shown: string | undefined,
  onPick: (key: string) => void,
  lookup: (key: string) => T | undefined,
) {
  const hydrated = useHydrated()
  const [current, setCurrent] = useState<T | undefined>(() => (shown ? lookup(shown) : undefined))
  const [round, setRound] = useState(0)
  const card = useRef<HTMLDivElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const level = (item: T) => levels[item.key]
  const eligible = review ? pool.filter((item) => level(item) === 0 || level(item) === 1) : pool
  const pick = (avoid?: T) => {
    const item = pickWeighted(eligible, level, avoid)
    setCurrent(item)
    if (item) onPick(item.key)
  }
  const next = () => {
    pick(current)
    setRound((r) => r + 1)
  }

  useEffect(() => {
    if (!hydrated) return
    const kept = shown ? eligible.find((item) => item.key === shown) : undefined
    if (kept) setCurrent(kept)
    else pick()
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

function Problems({ type, tema, review, oppgave }: { type?: string; tema?: TopicId; review: boolean; oppgave?: string }) {
  const navigate = Route.useNavigate()
  const levels = useLevels('problems')
  const [scope, setScope] = store.useStored<'nye' | 'alle'>('ui:ov-utvalg', 'nye')
  const tt = taskTypes.find((t) => t.id === type)

  const pool = useMemo(() => {
    // Oppgaver som bygger på en annen («Forklar hvordan du kom frem til …»), kommer under den, ikke alene.
    let list: ProblemRef[] = (tt ? occurrences(tt) : review ? problems : problems.filter((p) => !p.problem.outOfScope)).filter((p) => !p.problem.follows)
    if (tema) list = list.filter((p) => p.problem.topic === tema)
    if (!tt && !review && scope === 'nye') list = list.filter((p) => p.exam.relevance === 1)
    return list
  }, [tt, tema, scope, review])
  // En oppgave trekkes etter den svakeste vurderingen av den og oppgavene som bygger på den.
  const groupLevels = { ...levels }
  for (const p of problems) {
    const l = levels[p.key]
    const parent = p.problem.follows && `${p.exam.id}:${p.problem.follows}`
    if (parent && l !== undefined && (groupLevels[parent] === undefined || l < groupLevels[parent])) groupLevels[parent] = l
  }
  // Et nytt utvalg (set uten oppgave) trekker en ny oppgave.
  const set = (s: Search) =>
    navigate({ search: { modus: 'oppgaver', type, tema, vurdering: review ? 'repeter' : undefined, ...s }, replace: true, resetScroll: false })
  const { hydrated, current, round, next, card, nextButton, count, focusNext } = usePracticeDeck(pool, groupLevels, review, oppgave, (key) =>
    set({ oppgave: key }),
    (key) => {
      const p = getProblem(key)
      return p && !p.problem.follows ? p : undefined
    },
  )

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
            Nytt pensum
          </label>
        )}
        <span className="muted" style={{ fontSize: '0.8125rem' }}>
          {count} {count === 1 ? 'oppgave' : 'oppgaver'}
        </span>
      </div>

      {!current ? (
        <p className="empty">{hydrated ? 'Ingen oppgaver.' : 'Laster …'}</p>
      ) : (
        <>
          <PracticeKeys />
          <div key={`${current.key}-${round}`} className="stack ux-anchor" style={{ gap: 10 }} ref={card} tabIndex={-1} role="group" aria-label="Eksamensoppgave">
            <Link to="/tdt4160/eksamen/$id" params={{ id: current.exam.id }} hash={problemAnchor(current.problem.id)} style={{ fontSize: '0.875rem' }}>
              {current.exam.id.toUpperCase()} {current.problem.id}
            </Link>
            <SectionContext section={current.section} />
            {[current, ...followUps(current)].map((p, i, group) =>
              i === group.length - 1 ? <ProblemCard key={p.key} p={p} withSource onNext={next} onRated={focusNext} /> : <ProblemCard key={p.key} p={p} withSource />,
            )}
          </div>
          <div className="row">
            <button ref={nextButton} type="button" className="btn btn-primary" onClick={next}>
              Neste
            </button>
          </div>
        </>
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
        <Link to="/tdt4160/datasti" search={{ modus: 'kontroll' }} className="btn btn-sm">
          Kontrollord i datastien →
        </Link>
      </div>
      <Win title={drill.title} icon="chip">
        <div className="row ux-filter">
          <span>Rekke: {stats.streak}</span>
          <span>Riktig {stats.correct} av {stats.attempts}</span>
        </div>
        {!task ? (
          <p className="empty">Laster …</p>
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
                funct7 = 0100000 for sub og sra (d25, k25, k26: se tabellen der).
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

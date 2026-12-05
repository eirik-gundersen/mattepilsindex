// Eksamen på tid: 4 timer som på ordinær eksamen. Tiden regnes fra tidsstempler i lageret, så den går videre
// selv om fanen lukkes. Mens klokka går er fasitene låst. Planen fordeler tiden etter poengene i oppgavesettet.
import { useEffect, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import type { Exam } from '#/subjects/tdt4160/data/types'
import { store } from '#/subjects/tdt4160/lib/store'

export const EXAM_SECONDS = 4 * 3600

/** Et løp som pågår. `pausedAt` er satt mens det står på pause. */
export type ExamTimerState = { startedAt: number; pausedTotal: number; pausedAt?: number }
/** Siste levering per eksamen. */
export type ExamResult = { seconds: number; completed: boolean; at: number }
export type ExamRunEvent = { ref: string; seconds: number; completed: boolean }

const NO_TIMERS: Record<string, ExamTimerState> = {}
const NO_RESULTS: Record<string, ExamResult> = {}

const elapsed = (t: ExamTimerState, now: number) => Math.max(0, Math.floor(((t.pausedAt ?? now) - t.startedAt - t.pausedTotal) / 1000))

export function clock(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function duration(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  return h ? `${h} t ${m} min` : `${m} min`
}

/** Seksjonen man bør jobbe med nå hvis tiden fordeles etter poeng, og når den bør være ferdig. */
function plan(exam: Exam, used: number) {
  const pts = exam.sections.map((s) => s.problems.reduce((n, p) => n + (p.points ?? 0), 0))
  const total = pts.reduce((a, b) => a + b, 0)
  if (!total) return null
  let acc = 0
  for (let i = 0; i < pts.length; i++) {
    acc += pts[i]
    const until = Math.round((acc / total) * EXAM_SECONDS)
    if (used < until) return { section: exam.sections[i], until }
  }
  return null
}

export function useExamTimer(exam: Exam) {
  const hydrated = useHydrated()
  const [timers, setTimers] = store.useStored('eksamen-tid', NO_TIMERS)
  const [results, setResults] = store.useStored('eksamen-resultat', NO_RESULTS)
  const timer = hydrated ? timers[exam.id] : undefined
  const result = hydrated ? results[exam.id] : undefined
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!timer || timer.pausedAt) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [timer])

  const used = timer ? Math.min(EXAM_SECONDS, elapsed(timer, now)) : 0
  const left = EXAM_SECONDS - used

  const setTimer = (t: ExamTimerState | undefined) =>
    setTimers((all) => {
      const next = { ...all }
      if (t) next[exam.id] = t
      else delete next[exam.id]
      return next
    })

  const finish = (completed: boolean) => {
    if (!timer) return
    const seconds = Math.min(EXAM_SECONDS, elapsed(timer, Date.now()))
    setResults((all) => ({ ...all, [exam.id]: { seconds, completed, at: Date.now() } }))
    store.log<ExamRunEvent>('exam', { ref: exam.id, seconds, completed })
    setTimer(undefined)
  }

  useEffect(() => {
    if (timer && !timer.pausedAt && left <= 0) finish(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, timer])

  return {
    running: !!timer,
    paused: !!timer?.pausedAt,
    used,
    left,
    result,
    plan: timer ? plan(exam, used) : null,
    start: () => setTimer({ startedAt: Date.now(), pausedTotal: 0 }),
    pause: () => timer && !timer.pausedAt && setTimer({ ...timer, pausedAt: Date.now() }),
    resume: () => timer?.pausedAt && setTimer({ ...timer, pausedTotal: timer.pausedTotal + (Date.now() - timer.pausedAt), pausedAt: undefined }),
    finish,
  }
}

export type ExamTimer = ReturnType<typeof useExamTimer>

/** Klokka i verktøylinja på eksamenssiden. */
export function ExamClock({ t, onHandIn }: { t: ExamTimer; onHandIn: () => void }) {
  if (!t.running) {
    return (
      <button type="button" className="btn btn-sm btn-primary" onClick={t.start}>
        Start på tid (4 t)
      </button>
    )
  }
  const urgency = t.left <= 600 ? 'red' : t.left <= 1800 ? 'warn' : ''
  return (
    <div className={`exam-clock ${urgency}${t.paused ? ' paused' : ''}`} role="group" aria-label="Eksamen på tid">
      <span className="exam-clock-time" role="timer" aria-label={`${duration(t.left)} igjen`}>
        {clock(t.left)}
      </span>
      <span className="exam-clock-bar" aria-hidden="true">
        <i style={{ width: `${(t.used / EXAM_SECONDS) * 100}%` }} />
      </span>
      {t.plan && !t.paused && (
        <a className="exam-clock-plan" href={`#s-${t.plan.section.num}`}>
          Plan: oppgave {t.plan.section.num}
        </a>
      )}
      {t.paused && <span className="exam-clock-plan">Pause</span>}
      {t.paused ? (
        <button type="button" className="btn btn-sm" onClick={t.resume}>Fortsett</button>
      ) : (
        <button type="button" className="btn btn-sm" onClick={t.pause}>Pause</button>
      )}
      <button
        type="button"
        className="btn btn-sm btn-primary"
        onClick={() => {
          if (window.confirm('Levere nå? Fasitene åpnes.')) onHandIn()
        }}
      >
        Lever
      </button>
    </div>
  )
}

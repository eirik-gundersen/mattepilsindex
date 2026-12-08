// Øv: «Hva skriver koden ut?» én om gangen, fra alle temaene eller ett. De du har fått feil på eller ikke
// har prøvd, kommer først. Markdown-versjonen står i src/subjects/tdt4110/context.ts (stien '/ov').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { TraceCard } from '#/subjects/tdt4110/components/Code'
import { topics, traces, type TraceRef } from '#/subjects/tdt4110/data/topics'
import { store, type TraceState } from '#/subjects/tdt4110/lib/store'

export const Route = createFileRoute('/tdt4110/ov')({
  head: () => ({ meta: [{ title: 'Hva skriver koden ut? · TDT4110' }] }),
  component: Practice,
})

function shuffle<T>(xs: T[]) {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function Practice() {
  const hydrated = useHydrated()
  const [topic, setTopic] = store.useStored('ui:ov-tema', '')
  const rows = store.useRows<TraceState>('traces')
  const [round, setRound] = useState(0)
  const [i, setI] = useState(0)

  // Køen lages når temaet eller runden endres, ikke for hvert svar, så oppgaven du svarer på, blir stående.
  const queue = useMemo(() => {
    const state = new Map(rows.map((r) => [r.id, r.correct]))
    const pool = traces.filter((t) => !topic || t.topic.id === topic)
    const rank = (t: TraceRef) => (state.get(t.key) === false ? 0 : state.has(t.key) ? 2 : 1)
    return shuffle(pool).sort((a, b) => rank(a) - rank(b))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, round, hydrated])

  const right = hydrated ? rows.filter((r) => r.correct && (!topic || r.id.startsWith(`${topic}.`))).length : 0
  const total = traces.filter((t) => !topic || t.topic.id === topic).length
  // Rekkefølgen er tilfeldig, så den vises først etter hydrering (ellers blir server og klient ulike).
  const current = hydrated ? queue[i % Math.max(queue.length, 1)] : undefined

  return (
    <main className="wrap page">
      <p className="kicker">
        {right} av {total} riktig
      </p>
      <h1 className="h1 mt-1">Hva skriver koden ut?</h1>
      <p className="lead">På eksamen kan du ikke kjøre koden. Les den linje for linje, skriv utskriften, og sjekk. Feil og nye kommer først.</p>
      <div className="row">
        <label className="field-label" htmlFor="ov-tema" style={{ margin: 0 }}>
          Tema
        </label>
        <select
          id="ov-tema"
          className="btn"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value)
            setI(0)
          }}
        >
          <option value="">Alle temaer</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.num}. {t.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setRound((r) => r + 1)
            setI(0)
          }}
        >
          Stokk på nytt
        </button>
      </div>

      {current && (
        <div className="mt-6">
          <p className="muted text-sm">
            {(i % queue.length) + 1} av {queue.length} ·{' '}
            <Link to="/tdt4110/tema/$id" params={{ id: current.topic.id }}>
              {current.topic.title}
            </Link>
          </p>
          <TraceCard key={`${current.key}-${round}-${i}`} storeKey={current.key} trace={current.trace} />
          <div className="row">
            <button type="button" className="btn" disabled={i === 0} onClick={() => setI((n) => n - 1)}>
              ← Forrige
            </button>
            <button type="button" className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setI((n) => n + 1)}>
              Neste →
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

// Forsiden for TDT4110: eksamen i korte trekk, hvordan et sett ser ut, temaene i pensum og hvor du øver.
// Markdown-versjonen for chatboter står i src/subjects/tdt4110/context.ts (stien '/').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { examFacts, examResources } from '#/subjects/tdt4110/data/course'
import { examShape } from '#/subjects/tdt4110/data/exams'
import { tasks } from '#/subjects/tdt4110/data/tasks'
import { topics, traces } from '#/subjects/tdt4110/data/topics'
import { store, type TaskState, type TopicState, type TraceState } from '#/subjects/tdt4110/lib/store'

export const Route = createFileRoute('/tdt4110/')({ component: Home })

function Home() {
  const hydrated = useHydrated()
  const topicRows = store.useRows<TopicState>('topics')
  const traceRows = store.useRows<TraceState>('traces')
  const taskRows = store.useRows<TaskState>('tasks')
  const done = new Set(hydrated ? topicRows.filter((r) => r.done).map((r) => r.id) : [])
  const tracesRight = hydrated ? traceRows.filter((r) => r.correct).length : 0
  const tasksPassed = hydrated ? taskRows.filter((r) => r.passed).length : 0
  const maxShape = Math.max(...examShape.map((s) => s.points))

  return (
    <main className="wrap">
      <section className="hero">
        <p className="hero-prompt">
          <b>&gt;&gt;&gt;</b> print(&quot;eksamen&quot;)
          <span className="cursor" aria-hidden="true" />
        </p>
        <h1 className="h1 mt-3">
          TDT4110 <span className="hl">ITGK</span>
        </h1>
        <p className="lead">Python uten å kunne kjøre koden. Øv på å lese kode, skriv funksjoner som testes med en gang, og gå gjennom alle eksamenene siden 2011.</p>
        <div className="facts">
          {examFacts.map((f) => (
            <div key={f.title} className="fact">
              <b>{f.title}</b>
              <span className="muted">{f.text}</span>
            </div>
          ))}
        </div>
      </section>

      <h2 className="h2">Øv</h2>
      <div className="grid-2">
        <Link to="/tdt4110/ov" className="card tile">
          <span className="kicker">
            {tracesRight} av {traces.length} riktig
          </span>
          <h3>Hva skriver koden ut?</h3>
          <p>Les koden, skriv utskriften, og sjekk. Som de korte oppgavene på eksamen.</p>
        </Link>
        <Link to="/tdt4110/oppgaver" className="card tile">
          <span className="kicker">
            {tasksPassed} av {tasks.length} bestått
          </span>
          <h3>Skriv funksjon</h3>
          <p>Oppgaver som de fem siste på eksamen (6 p hver). Koden testes i nettleseren.</p>
        </Link>
        <Link to="/tdt4110/eksamen" className="card tile">
          <span className="kicker">2011–2026</span>
          <h3>Tidligere eksamener</h3>
          <p>Alle settene med løsningsforslag, sortert etter hvor like de er årets eksamen.</p>
        </Link>
        <Link to="/tdt4110/kode" className="card tile">
          <span className="kicker">numpy og matplotlib</span>
          <h3>Kjør Python</h3>
          <p>En sandkasse i nettleseren. Lim inn kode fra et eksamenssett og se hva som skjer.</p>
        </Link>
      </div>

      <h2 className="h2">Pensum</h2>
      <p className="muted text-sm">
        {done.size} av {topics.length} temaer gjort. Rekkefølgen følger pensumlista på Canvas.
      </p>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${(100 * done.size) / topics.length}%` }} />
      </div>
      <ul className="topics mt-4">
        {topics.map((t) => (
          <li key={t.id} className="topic-row">
            <span className="topic-num">{String(t.num).padStart(2, '0')}</span>
            <Link to="/tdt4110/tema/$id" params={{ id: t.id }}>
              {t.title}
              <span className="block text-xs muted font-normal">{t.short}</span>
            </Link>
            <span className="pill hidden sm:inline">{t.traces.length} kodelesing</span>
            <input
              type="checkbox"
              aria-label={`${t.title} gjort`}
              checked={done.has(t.id)}
              onChange={(e) => {
                store.put<TopicState>('topics', t.id, { done: e.target.checked })
                store.log('topic', { ref: t.id, v: e.target.checked })
              }}
            />
          </li>
        ))}
      </ul>

      <h2 className="h2">Slik ser eksamen ut</h2>
      <p className="muted text-sm">Ordinær eksamen høsten 2025 (formiddag), 100 poeng. Ettermiddagssettet og sommereksamen 2026 har samme oppbygning.</p>
      <div className="card mt-3" style={{ padding: '0.5rem 1rem' }}>
        <table className="shape">
          <tbody>
            {examShape.map((s) => (
              <tr key={s.title}>
                <td>{s.points} p</td>
                <td>
                  {s.topic ? (
                    <Link to="/tdt4110/tema/$id" params={{ id: s.topic }}>
                      {s.title}
                    </Link>
                  ) : (
                    s.title
                  )}
                  <span className="muted"> · {s.kind}</span>
                  <span className="shape-bar" style={{ width: `${(100 * s.points) / maxShape}%` }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="h2">På eksamen får du</h2>
      <ul className="md">
        {examResources.map((r) => (
          <li key={r.title}>
            {r.url ? <a href={r.url}>{r.title}</a> : r.title}
            {r.note && <span className="muted"> · {r.note}</span>}
          </li>
        ))}
      </ul>
    </main>
  )
}

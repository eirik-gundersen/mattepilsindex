// Liste over «Skriv funksjon»-oppgavene. Markdown-versjonen står i src/subjects/tdt4110/context.ts (stien '/oppgaver').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { tasks } from '#/subjects/tdt4110/data/tasks'
import { getTopic } from '#/subjects/tdt4110/data/topics'
import { store, type TaskState } from '#/subjects/tdt4110/lib/store'

export const Route = createFileRoute('/tdt4110/oppgaver/')({
  head: () => ({ meta: [{ title: 'Skriv funksjon · TDT4110' }] }),
  component: TaskList,
})

function TaskList() {
  const hydrated = useHydrated()
  const rows = new Map(store.useRows<TaskState>('tasks').map((r) => [r.id, r]))
  return (
    <main className="wrap page">
      <p className="kicker">6 p hver på eksamen</p>
      <h1 className="h1 mt-1">Skriv funksjon</h1>
      <p className="lead">
        De siste fem oppgavene på eksamen er «lag funksjonen …», skrevet fritt. Her er egne oppgaver i samme stil. Skriv løsningen først uten å kjøre den, og trykk så «Test» for å se om den holder.
      </p>
      <ul className="topics mt-6">
        {tasks.map((t, i) => {
          const r = hydrated ? rows.get(t.id) : undefined
          return (
            <li key={t.id} className="topic-row">
              <span className="topic-num">{String(i + 1).padStart(2, '0')}</span>
              <Link to="/tdt4110/oppgaver/$id" params={{ id: t.id }}>
                {t.title}
                <span className="block text-xs muted font-normal">{t.topics.map((id) => getTopic(id)?.title).join(' · ')}</span>
              </Link>
              {r?.passed ? <span className="pill pill-ok">Bestått</span> : r?.code ? <span className="pill pill-mark">Påbegynt</span> : null}
            </li>
          )
        })}
      </ul>
    </main>
  )
}

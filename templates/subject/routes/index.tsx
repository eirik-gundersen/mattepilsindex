// Startsiden for __CODE_UPPER__. Eksempelet viser mønsteret for state: én rad per tema i samlingen «topics».
// Markdown-versjonen for chatboter står i src/subjects/__CODE__/context.ts (stien '/').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { topics } from '#/subjects/__CODE__/data/topics'
import { store, type TopicState } from '#/subjects/__CODE__/lib/store'

export const Route = createFileRoute('/__CODE__/')({ component: Home })

function Home() {
  const hydrated = useHydrated()
  const rows = store.useRows<TopicState>('topics')
  const done = new Set(hydrated ? rows.filter((r) => r.done).map((r) => r.id) : [])

  return (
    <main className="wrap py-10">
      <h1 className="text-2xl font-bold">__CODE_UPPER__ __NAME__</h1>
      <p className="text-muted mt-1 text-sm">
        {done.size} av {topics.length} temaer gjort
      </p>
      <ul className="mt-6 grid gap-2">
        {topics.map((t) => (
          <li key={t.id}>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={done.has(t.id)}
                onChange={(e) => {
                  store.put<TopicState>('topics', t.id, { done: e.target.checked })
                  store.log('topic-done', { ref: t.id, v: e.target.checked })
                }}
              />
              <Link to="/__CODE__/tema/$id" params={{ id: t.id }}>
                {t.title}
              </Link>
            </label>
          </li>
        ))}
      </ul>
    </main>
  )
}

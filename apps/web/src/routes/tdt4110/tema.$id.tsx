// Én side per tema i pensumlista: notater, feller og «Hva skriver koden ut?». Markdown-versjonen står i
// src/subjects/tdt4110/context.ts (samme sti).
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { AskChatbot } from '#/shared/components/AskChatbot'
import { Md } from '#/shared/components/Md'
import { TraceCard } from '#/subjects/tdt4110/components/Code'
import { tasks } from '#/subjects/tdt4110/data/tasks'
import { getTopic, topics } from '#/subjects/tdt4110/data/topics'
import { store, type TopicState } from '#/subjects/tdt4110/lib/store'

export const Route = createFileRoute('/tdt4110/tema/$id')({
  loader: ({ params }) => {
    const topic = getTopic(params.id)
    if (!topic) throw notFound()
    return topic
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Tema'} · TDT4110` }] }),
  component: TopicPage,
})

function TopicPage() {
  const topic = Route.useLoaderData()
  const row = store.useRow<TopicState>('topics', topic.id)
  const i = topics.findIndex((t) => t.id === topic.id)
  const prev = topics[i - 1]
  const next = topics[i + 1]
  const related = tasks.filter((t) => t.topics.includes(topic.id))

  return (
    <main className="wrap page">
      <p className="kicker">
        Tema {topic.num} av {topics.length} · {topic.refs}
      </p>
      <h1 className="h1 mt-1">{topic.title}</h1>
      <p className="lead">{topic.short}</p>
      <div className="row">
        <label className="btn">
          <input
            type="checkbox"
            className="check"
            checked={!!row?.done}
            onChange={(e) => {
              store.put<TopicState>('topics', topic.id, { done: e.target.checked })
              store.log('topic', { ref: topic.id, v: e.target.checked })
            }}
          />
          Gjort
        </label>
        <AskChatbot className="btn" prompt="og hjelp meg med dette temaet" />
      </div>

      <div className="card md mt-8">
        <Md>{topic.notes}</Md>
      </div>

      <h2 className="h2">Feller</h2>
      <ul className="md">
        {topic.pitfalls.map((p) => (
          <li key={p}>
            <Md>{p}</Md>
          </li>
        ))}
      </ul>

      <h2 className="h2">Hva skriver koden ut?</h2>
      <p className="muted text-sm">Svar uten å kjøre koden, som på eksamen. Ctrl/Cmd + Enter sjekker.</p>
      <div className="mt-4">
        {topic.traces.map((t, n) => (
          <TraceCard key={t.id} storeKey={`${topic.id}.${t.id}`} trace={t} title={`${n + 1} av ${topic.traces.length}`} />
        ))}
      </div>

      {related.length > 0 && (
        <>
          <h2 className="h2">Skriv funksjon</h2>
          <ul className="md">
            {related.map((t) => (
              <li key={t.id}>
                <Link to="/tdt4110/oppgaver/$id" params={{ id: t.id }}>
                  {t.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <nav className="row mt-10" aria-label="Andre temaer">
        {prev && (
          <Link to="/tdt4110/tema/$id" params={{ id: prev.id }} className="btn">
            ← {prev.title}
          </Link>
        )}
        {next && (
          <Link to="/tdt4110/tema/$id" params={{ id: next.id }} className="btn" style={{ marginLeft: 'auto' }}>
            {next.title} →
          </Link>
        )}
      </nav>
    </main>
  )
}

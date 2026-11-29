// Én side per tema. Markdown-versjonen for chatboter står i src/subjects/__CODE__/context.ts (samme sti).
import { createFileRoute, notFound } from '@tanstack/react-router'
import { AskChatbot } from '#/shared/components/AskChatbot'
import { getTopic } from '#/subjects/__CODE__/data/topics'
import { store, type TopicState } from '#/subjects/__CODE__/lib/store'

export const Route = createFileRoute('/__CODE__/tema/$id')({
  loader: ({ params }) => {
    const topic = getTopic(params.id)
    if (!topic) throw notFound()
    return topic
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Tema'} · __CODE_UPPER__` }] }),
  component: TopicPage,
})

function TopicPage() {
  const topic = Route.useLoaderData()
  const row = store.useRow<TopicState>('topics', topic.id)
  return (
    <main className="wrap py-10">
      <h1 className="text-2xl font-bold">{topic.title}</h1>
      <p className="mt-4 whitespace-pre-line">{topic.method}</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={!!row?.done} onChange={(e) => store.put<TopicState>('topics', topic.id, { done: e.target.checked })} />
          Gjort
        </label>
        <AskChatbot className="btn" prompt="og hjelp meg med dette temaet" />
      </div>
    </main>
  )
}

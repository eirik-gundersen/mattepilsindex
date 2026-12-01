// Ett samtaletema. Markdown-versjonen for chatboter står i src/subjects/ttt4265/context.ts (samme sti).
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useState } from 'react'
import { Tex } from '#/shared/components/Tex'
import { useHydrated } from '#/shared/state/store'
import { Answer, Questions } from '#/subjects/ttt4265/components/Answer'
import { FilterMap } from '#/subjects/ttt4265/components/FilterMap'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { LevelPicker } from '#/subjects/ttt4265/components/Level'
import { Links } from '#/subjects/ttt4265/components/Links'
import { Missing } from '#/subjects/ttt4265/components/Missing'
import { PrevNext } from '#/subjects/ttt4265/components/PrevNext'
import { Prompt } from '#/subjects/ttt4265/components/Prompt'
import { getChapter } from '#/subjects/ttt4265/data/pensum'
import { getTopic, topics } from '#/subjects/ttt4265/data/topics'
import type { Topic } from '#/subjects/ttt4265/data/types'
import { getVideo } from '#/subjects/ttt4265/data/videos'
import { setTopicLevel } from '#/subjects/ttt4265/lib/levels'
import { store, type TopicState } from '#/subjects/ttt4265/lib/store'

export const Route = createFileRoute('/ttt4265/tema/$id')({
  loader: ({ params }) => {
    const topic = getTopic(params.id)
    if (!topic) throw notFound()
    return { title: topic.title }
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Tema'} · TTT4265` }] }),
  component: Page,
  notFoundComponent: Missing,
})

function Page() {
  const topic = getTopic(Route.useParams().id)
  // key: det som er vist på ett tema, skal ikke være vist på det neste.
  return topic ? <TopicPage key={topic.id} topic={topic} /> : <Missing />
}

function TopicPage({ topic }: { topic: Topic }) {
  const hydrated = useHydrated()
  const row = store.useRow<TopicState>('topics', topic.id)
  const [visible, setVisible] = useState(false)

  const i = topics.indexOf(topic)
  const prev = topics[i - 1]
  const next = topics[i + 1]
  const chapters = topic.chapters.flatMap((id) => getChapter(id) ?? [])
  const videos = topic.videos.flatMap((id) => getVideo(id) ?? [])

  return (
    <main className="wrap page stack">
      <div className={`topic-head a-${topic.area}`}>
        <span className="num">{topic.id}</span>
        <h1>
          <Tex>{topic.title}</Tex>
        </h1>
        <LevelPicker label="Hvor godt kan du temaet?" level={row?.level} onChange={(l) => setTopicLevel(topic.id, l)} />
      </div>

      <FilterMap current={topic.id} />
      <Prompt topic={topic} />

      <button type="button" className="btn btn-primary reveal" aria-expanded={visible} onClick={() => setVisible(!visible)} disabled={!hydrated}>
        <Icon name={visible ? 'eyeOff' : 'eye'} />
        {visible ? 'Skjul svar' : 'Vis svar'}
      </button>
      {visible && <Answer topic={topic} />}

      <Questions topic={topic} />

      <textarea
        aria-label="Eget notat"
        placeholder="Notat"
        className="input"
        rows={3}
        disabled={!hydrated}
        value={row?.note ?? ''}
        onChange={(e) => store.put<TopicState>('topics', topic.id, { note: e.target.value || undefined })}
      />

      <Links chapters={chapters} videos={videos} />

      <PrevNext
        label="Andre temaer"
        prev={prev && <Link to="/ttt4265/tema/$id" params={{ id: prev.id }} className="btn"><Icon name="left" /> <Tex>{`${prev.id}. ${prev.title}`}</Tex></Link>}
        next={next && <Link to="/ttt4265/tema/$id" params={{ id: next.id }} className="btn"><Tex>{`${next.id}. ${next.title}`}</Tex> <Icon name="right" /></Link>}
      />
    </main>
  )
}

// Ett kapittel i pensum, med innholdsfortegnelse og lenker til temaer og videoer.
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { Tex } from '#/shared/components/Tex'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { Links } from '#/subjects/ttt4265/components/Links'
import { Md } from '#/subjects/ttt4265/components/Md'
import { Missing } from '#/subjects/ttt4265/components/Missing'
import { NoteCount } from '#/subjects/ttt4265/components/NoteCount'
import { PrevNext } from '#/subjects/ttt4265/components/PrevNext'
import { chapters, getChapter } from '#/subjects/ttt4265/data/pensum'
import { useNoteCounts } from '#/subjects/ttt4265/lib/notes'
import { topicsOfChapter, videosOfChapter } from '#/subjects/ttt4265/lib/links'

export const Route = createFileRoute('/ttt4265/pensum/$id')({
  loader: ({ params }) => {
    const chapter = getChapter(params.id)
    if (!chapter) throw notFound()
    return { title: chapter.title }
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Pensum'} · TTT4265` }] }),
  component: ChapterPage,
  notFoundComponent: Missing,
})

function ChapterPage() {
  const chapter = getChapter(Route.useParams().id)
  const notes = useNoteCounts()
  if (!chapter) return <Missing />
  const i = chapters.indexOf(chapter)
  const prev = chapters[i - 1]
  const next = chapters[i + 1]
  const topics = topicsOfChapter(chapter.id)
  const videos = videosOfChapter(chapter.id)

  return (
    <main className="wrap page stack">
      <div className={`topic-head a-${chapter.area}`}>
        <h1>
          <Tex>{chapter.title}</Tex>
        </h1>
      </div>

      <div className="chapter">
        <aside className="toc">
          <nav aria-label="Innhold">
            <ol>
              {chapter.sections.map((s) => (
                <li key={s.id}>
                  <Link to="/ttt4265/pensum/$id" params={{ id: chapter.id }} hash={s.id}>
                    <Tex>{s.title}</Tex>
                  </Link>{' '}
                  <NoteCount n={notes[`/pensum/${chapter.id}#${s.id}`]} />
                </li>
              ))}
            </ol>
          </nav>
        </aside>
        <div className="stack">
          <article className="box reading">
            {chapter.sections.map((s) => (
              <section key={s.id} aria-labelledby={s.id}>
                <h2 id={s.id} className="section-title">
                  <Link to="/ttt4265/pensum/$id" params={{ id: chapter.id }} hash={s.id} className="anchor">
                    <Tex>{s.title}</Tex>
                  </Link>
                </h2>
                <Md>{s.body}</Md>
              </section>
            ))}
          </article>

          <Links topics={topics} videos={videos} />
          {chapter.sources.length > 0 && <p className="small muted">{chapter.sources.join(' · ')}</p>}
        </div>
      </div>

      <PrevNext
        label="Andre kapitler"
        prev={prev && <Link to="/ttt4265/pensum/$id" params={{ id: prev.id }} className="btn"><Icon name="left" /> <Tex>{prev.title}</Tex></Link>}
        next={next && <Link to="/ttt4265/pensum/$id" params={{ id: next.id }} className="btn"><Tex>{next.title}</Tex> <Icon name="right" /></Link>}
      />
    </main>
  )
}

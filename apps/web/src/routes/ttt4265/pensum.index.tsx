// Kapitteloversikt, gruppert på område.
import { Link, createFileRoute } from '@tanstack/react-router'
import { Tex } from '#/shared/components/Tex'
import { NoteCount } from '#/subjects/ttt4265/components/NoteCount'
import { chapters } from '#/subjects/ttt4265/data/pensum'
import { areas, type Area } from '#/subjects/ttt4265/data/types'
import { useNoteCounts } from '#/subjects/ttt4265/lib/notes'

export const Route = createFileRoute('/ttt4265/pensum/')({
  head: () => ({ meta: [{ title: 'Pensum · TTT4265' }] }),
  component: Chapters,
})

function Chapters() {
  const notes = useNoteCounts()
  return (
    <main className="wrap page stack">
      <h1 className="sr-only">Pensum</h1>
      {!chapters.length && <p className="muted">Kapitlene er ikke lagt inn ennå.</p>}
      {(Object.keys(areas) as Area[]).map((a) => {
        const list = chapters.filter((c) => c.area === a)
        if (!list.length) return null
        return (
          <section key={a} className={`a-${a}`}>
            <h2 className="area-head">{areas[a]}</h2>
            <ul className="cards">
              {list.map((c) => (
                <li key={c.id}>
                  <Link to="/ttt4265/pensum/$id" params={{ id: c.id }} className="card card-text" title={c.sources.join(' · ')}>
                    <span className="card-body">
                      <Tex className="card-title">{c.title}</Tex>
                    </span>
                    <NoteCount n={notes[`/pensum/${c.id}`]} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </main>
  )
}

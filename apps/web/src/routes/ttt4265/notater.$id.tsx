// Én notatside. Editoren lastes først i nettleseren, siden lagringen bare finnes der.
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Suspense } from 'react'
import { NotebookEditor } from '#/shared/notebook/client'
import type { EditorLink } from '#/shared/notebook/Editor'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { chapters } from '#/subjects/ttt4265/data/pensum'
import { topics } from '#/subjects/ttt4265/data/topics'
import { trackPageWritten } from '#/subjects/ttt4265/lib/analytics'
import { notebook } from '#/subjects/ttt4265/lib/pages'

// «@» gir lenker til temaer og pensumkapitler.
const links: EditorLink[] = [
  ...topics.map((t) => ({ title: `${t.id}. ${t.title}`, aliases: [t.id], group: 'Temaer', href: `/tema/${t.id}` })),
  ...chapters.map((c) => ({ title: c.title, group: 'Pensum', href: `/pensum/${c.id}` })),
]

export const Route = createFileRoute('/ttt4265/notater/$id')({
  head: () => ({ meta: [{ title: 'Notatside · TTT4265' }] }),
  component: NotePageView,
})

function NotePageView() {
  const { id } = Route.useParams()
  const hydrated = useHydrated()
  const page = notebook.usePage(id)
  const navigate = useNavigate()

  if (!hydrated) return <p className="muted">Laster …</p>
  if (!page || page.trashedAt)
    return (
      <div className="stack">
        <p>{page ? 'Siden ligger i papirkurven.' : 'Fant ikke siden. Notatsidene lagres bare i nettleseren de ble laget i.'}</p>
        <Link to="/ttt4265/notater">Til alle notatene</Link>
      </div>
    )

  return (
    <article className="nbk-page">
      <div className="nbk-bar">
        <Link to="/ttt4265/notater" className="nbk-back">
          <Icon name="left" /> Alle notater
        </Link>
        <span className="small muted nbk-saved">Lagres i denne nettleseren</span>
        <button
          type="button"
          className="sn-text"
          onClick={() => {
            notebook.trashPage(id)
            navigate({ to: '/ttt4265/notater' })
          }}
        >
          <Icon name="trash" /> Slett
        </button>
      </div>
      <Suspense fallback={<p className="muted">Laster editoren …</p>}>
        <NotebookEditor
          key={id}
          page={page}
          notebook={notebook}
          links={links}
          onFirstWrite={trackPageWritten}
          onInsertDrop={() => document.documentElement.classList.remove('nbr-dragging')}
          shareClassName="btn btn-sm"
        />
      </Suspense>
    </article>
  )
}

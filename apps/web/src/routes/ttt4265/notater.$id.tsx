// Én notatside. Editoren lastes først i nettleseren, siden lagringen bare finnes der.
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { lazy, Suspense } from 'react'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { trashPage } from '#/subjects/ttt4265/lib/pages'
import { store, type Page } from '#/subjects/ttt4265/lib/store'

// Bare i nettleseren: editoren er stor, og skal ikke inn i Workeren.
const Editor = import.meta.env.SSR ? () => null : lazy(() => import('#/subjects/ttt4265/components/notes/Editor'))

export const Route = createFileRoute('/ttt4265/notater/$id')({
  head: () => ({ meta: [{ title: 'Notatside · TTT4265' }] }),
  component: NotePageView,
})

function NotePageView() {
  const { id } = Route.useParams()
  const hydrated = useHydrated()
  const page = store.useRow<Page>('pages', id)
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
            trashPage(id)
            navigate({ to: '/ttt4265/notater' })
          }}
        >
          <Icon name="trash" /> Slett
        </button>
      </div>
      <Suspense fallback={<p className="muted">Laster editoren …</p>}>
        <Editor key={id} page={page} />
      </Suspense>
    </article>
  )
}

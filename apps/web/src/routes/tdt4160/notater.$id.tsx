import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Suspense } from 'react'
import { NotebookEditor } from '#/shared/notebook/client'
import { useHydrated } from '#/shared/state/store'
import { notebook } from '#/subjects/tdt4160/lib/pages'

export const Route = createFileRoute('/tdt4160/notater/$id')({
  head: () => ({ meta: [{ title: 'Notatside · TDT4160' }] }),
  component: NotePageView,
})

function NotePageView() {
  const { id } = Route.useParams()
  const hydrated = useHydrated()
  const page = notebook.usePage(id)
  const navigate = useNavigate()

  if (!hydrated) return <p>Laster …</p>
  if (!page || page.trashedAt) return <p>{page ? 'Siden ligger i papirkurven.' : 'Fant ikke siden.'}</p>

  return (
    <article className="nt-page">
      <div className="row nt-actions">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            notebook.trashPage(id)
            navigate({ to: '/tdt4160/notater' })
          }}
        >
          Flytt til papirkurv
        </button>
      </div>
      <Suspense fallback={<p>Laster editoren …</p>}>
        <NotebookEditor
          key={id}
          page={page}
          notebook={notebook}
          shareClassName="btn btn-sm"
          onInsertDrop={() => document.documentElement.classList.remove('nbr-dragging')}
        />
      </Suspense>
    </article>
  )
}

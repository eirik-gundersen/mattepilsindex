// Notater: egne sider (som i Notion) og alle sidenotatene. Lista over sider står til venstre på brede skjermer.
import { Link, Outlet, createFileRoute, useNavigate, useParams } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { NotesRail } from '#/subjects/ttt4265/components/notes/NotesRail'
import { TRASH_DAYS, UNTITLED } from '#/shared/notebook/pages'
import { notebook } from '#/subjects/ttt4265/lib/pages'

export const Route = createFileRoute('/ttt4265/notater')({
  head: () => ({ meta: [{ title: 'Notater · TTT4265' }] }),
  component: Notebook,
})

function Notebook() {
  const { usePages, newPage, emptyOldTrash, restorePage, deletePage } = notebook
  const { pages, trash } = usePages()
  const current = useParams({ strict: false, select: (p) => (p as { id?: string }).id })
  const navigate = useNavigate()
  const [showTrash, setShowTrash] = useState(false)

  useEffect(() => {
    void emptyOldTrash()
  }, [])

  const add = () => navigate({ to: '/ttt4265/notater/$id', params: { id: newPage() } })

  return (
    <main className="wrap page nbk" data-open={current ? 'side' : 'liste'}>
      <nav className="nbk-side" aria-label="Notatsider">
        <Link to="/ttt4265/notater" activeOptions={{ exact: true }} className="nbk-item">
          <Icon name="edit" /> Alle notater
        </Link>
        <button type="button" className="nbk-item nbk-new" onClick={add}>
          <Icon name="plus" /> Ny side
        </button>
        <h2 className="nbk-label">Sider</h2>
        {pages.length ? (
          <ul>
            {pages.map((p) => (
              <li key={p.id}>
                <Link to="/ttt4265/notater/$id" params={{ id: p.id }} className="nbk-item" title={p.title || UNTITLED}>
                  <Icon name="page" />
                  <span className={p.title ? 'nbk-t' : 'nbk-t muted'}>{p.title || UNTITLED}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="small muted nbk-none">Ingen sider ennå.</p>
        )}
        {trash.length > 0 && (
          <div className="nbk-trash">
            <button type="button" className="nbk-item" aria-expanded={showTrash} onClick={() => setShowTrash((s) => !s)}>
              <Icon name="trash" /> Papirkurv ({trash.length})
            </button>
            {showTrash && (
              <>
                <p className="small muted">Slettes for godt etter {TRASH_DAYS} dager.</p>
                <ul>
                  {trash.map((p) => (
                    <li key={p.id} className="nbk-trashed">
                      <span className="nbk-t">{p.title || UNTITLED}</span>
                      <button type="button" className="sn-text" onClick={() => restorePage(p.id)}>
                        Gjenopprett
                      </button>
                      <button
                        type="button"
                        className="sn-text"
                        onClick={() => confirm(`Slette «${p.title || UNTITLED}» for godt?`) && void deletePage(p.id)}
                      >
                        Slett
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </nav>
      <div className="nbk-main">
        <Outlet />
      </div>
      <NotesRail onPage={!!current} />
    </main>
  )
}

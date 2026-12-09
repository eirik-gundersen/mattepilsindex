// Notater: egne sider (som i Notion) til venstre, og samlingen av sidenotater og videonotater til høyre (NotesRail).
import { Link, Outlet, createFileRoute, useNavigate, useParams } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { TRASH_DAYS, UNTITLED } from '#/shared/notebook/pages'
import { Icon } from '#/subjects/tdt4160/components/Icon'
import { NotesRail } from '#/subjects/tdt4160/components/NotesRail'
import { Win } from '#/subjects/tdt4160/components/ui'
import { notebook } from '#/subjects/tdt4160/lib/pages'

export const Route = createFileRoute('/tdt4160/notater')({
  head: () => ({ meta: [{ title: 'Notater · TDT4160' }] }),
  component: Notebook,
})

function Notebook() {
  const { pages, trash } = notebook.usePages()
  const current = useParams({ strict: false, select: (p) => (p as { id?: string }).id })
  const navigate = useNavigate()
  const [showTrash, setShowTrash] = useState(false)

  useEffect(() => {
    void notebook.emptyOldTrash()
  }, [])

  return (
    <Win title="Notater" icon="pencil" as="h1" bodyClass={`nt-layout${current ? ' nt-on-page' : ''}`} status={['Lagres i denne nettleseren']}>
      <nav className="nt-sidebar" aria-label="Notatsider">
        <div className="row">
          <Link to="/tdt4160/notater" activeOptions={{ exact: true }} className="btn btn-sm">Alle notater</Link>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => navigate({ to: '/tdt4160/notater/$id', params: { id: notebook.newPage() } })}
          >
            Ny side
          </button>
        </div>
        <ul className="sunken nt-list">
          {pages.map((p) => (
            <li key={p.id}>
              <Link to="/tdt4160/notater/$id" params={{ id: p.id }} title={p.title || UNTITLED}>
                <Icon name="notepad" />
                <span>{p.title || UNTITLED}</span>
              </Link>
            </li>
          ))}
        </ul>
        {trash.length > 0 && (
          <>
            <button type="button" className="btn btn-sm" aria-expanded={showTrash} onClick={() => setShowTrash((open) => !open)}>
              Papirkurv ({trash.length})
            </button>
            {showTrash && (
              <div className="sunken nt-trash">
                <p>Slettes for godt etter {TRASH_DAYS} dager.</p>
                <ul>
                  {trash.map((p) => (
                    <li key={p.id}>
                      <span>{p.title || UNTITLED}</span>
                      <div className="row">
                        <button type="button" className="btn btn-sm" onClick={() => notebook.restorePage(p.id)}>Gjenopprett</button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => confirm(`Slette «${p.title || UNTITLED}» for godt?`) && void notebook.deletePage(p.id)}
                        >
                          Slett
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </nav>
      <div className="nt-main">
        <Outlet />
      </div>
      <NotesRail onPage={!!current} />
    </Win>
  )
}

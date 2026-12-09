// Oversikten over notatsidene, med søk. Sidenotatene og de andre notatene står i samlingen til høyre (NotesRail).
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { blocksText, UNTITLED, type Block, type NotePage } from '#/shared/notebook/pages'
import { ShowNotesTab } from '#/shared/sidenotes/Tab'
import { sideNotes } from '#/subjects/ttt4265/lib/notes'
import { notebook } from '#/subjects/ttt4265/lib/pages'

export const Route = createFileRoute('/ttt4265/notater/')({
  component: AllPages,
})

const when = (ms: number) => new Date(ms).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })
const norm = (s: string) => s.toLocaleLowerCase('nb')

function AllPages() {
  const { pages } = notebook.usePages()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const texts = useMemo(() => new Map(pages.map((p) => [p.id, blocksText(p.blocks as Block[])])), [pages])
  const words = norm(q).split(/\s+/).filter(Boolean)
  const shown = pages.filter((p) => words.every((w) => norm(`${p.title}\n${texts.get(p.id)}`).includes(w)))

  return (
    <div className="stack">
      <div className="nbk-top">
        <h1 className="nbk-h1">Notater</h1>
        <button type="button" className="btn btn-primary" onClick={() => navigate({ to: '/ttt4265/notater/$id', params: { id: notebook.newPage() } })}>
          <Icon name="plus" /> Ny side
        </button>
      </div>
      {pages.length > 3 && (
        <label className="nbk-search">
          <Icon name="search" />
          <span className="sr-only">Søk i sidene</span>
          <input className="input" type="search" placeholder="Søk i sidene" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      )}
      {shown.length ? (
        <ul className="nbk-cards">
          {shown.map((p) => (
            <li key={p.id}>
              <PageCard page={p} text={texts.get(p.id) ?? ''} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">
          {q
            ? 'Ingen sider passer.'
            : 'Lag en side for oppsummeringer, skjermbilder fra forelesningen og formler. Skriv «/» for å velge blokk, og lim inn bilder rett fra utklippstavlen. Notatene du har tatt andre steder, står samlet ved siden av, og kan dras inn.'}
        </p>
      )}
      <ShowNotesTab api={sideNotes} as="page" />
    </div>
  )
}

function PageCard({ page, text }: { page: NotePage; text: string }) {
  const preview = text.split('\n').slice(0, 3).join(' · ')
  return (
    <Link to="/ttt4265/notater/$id" params={{ id: page.id }} className="box nbk-card">
      <span className="nbk-card-title">{page.title || UNTITLED}</span>
      {preview && <span className="nbk-card-text">{preview}</span>}
      <span className="small muted">Endret {when(page.updatedAt)}</span>
    </Link>
  )
}

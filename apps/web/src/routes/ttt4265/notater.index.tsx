// Alle notater: egne sider og alle sidenotatene, med søk. Sidenotatene kan samles til en side.
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Tex } from '#/shared/components/Tex'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { noteToHtml, quoteToHtml } from '#/subjects/ttt4265/lib/noteFormat'
import { noteLabel } from '#/subjects/ttt4265/lib/noteLabel'
import { pathOf, showNoteOnPage, useNotes, type SideNote } from '#/subjects/ttt4265/lib/notes'
import { blocksText, createPage, notesToBlocks, UNTITLED, usePages, type NotePage } from '#/subjects/ttt4265/lib/pages'

export const Route = createFileRoute('/ttt4265/notater/')({
  component: AllNotes,
})

const when = (ms: number) => new Date(ms).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })
const norm = (s: string) => s.toLocaleLowerCase('nb')

function AllNotes() {
  const { pages } = usePages()
  const notes = useNotes()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const texts = useMemo(() => new Map(pages.map((p) => [p.id, blocksText(p.blocks as never)])), [pages])
  const words = norm(q).split(/\s+/).filter(Boolean)
  const hit = (s: string) => words.every((w) => norm(s).includes(w))
  const shownPages = pages.filter((p) => hit(`${p.title}\n${texts.get(p.id)}`))
  const shownNotes = notes.filter((n) => hit(`${noteLabel(n.page, n.section)}\n${n.quote ?? ''}\n${n.text}`))
  const groups = [...new Set(shownNotes.map((n) => n.page))].map((page) => ({ page, notes: shownNotes.filter((n) => n.page === page) }))

  function collect(list: SideNote[], title: string) {
    const id = createPage({ title, blocks: notesToBlocks(list, noteLabel) })
    navigate({ to: '/ttt4265/notater/$id', params: { id } })
  }

  return (
    <div className="stack">
      <div className="nbk-top">
        <h1 className="nbk-h1">Notater</h1>
        <button type="button" className="btn btn-primary" onClick={() => navigate({ to: '/ttt4265/notater/$id', params: { id: createPage() } })}>
          <Icon name="plus" /> Ny side
        </button>
      </div>
      <label className="nbk-search">
        <Icon name="search" />
        <span className="sr-only">Søk i notatene</span>
        <input className="input" type="search" placeholder="Søk i sider og sidenotater" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>

      <section className="stack" aria-labelledby="sider">
        <h2 id="sider" className="h2">
          Sider <span className="muted">{shownPages.length}</span>
        </h2>
        {shownPages.length ? (
          <ul className="nbk-cards">
            {shownPages.map((p) => (
              <li key={p.id}>
                <PageCard page={p} text={texts.get(p.id) ?? ''} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            {q ? 'Ingen sider passer.' : 'Lag en side for oppsummeringer, skjermbilder fra forelesningen og formler. Skriv «/» for å velge blokk, og lim inn bilder rett fra utklippstavlen.'}
          </p>
        )}
      </section>

      <section className="stack" aria-labelledby="sidenotater">
        <div className="nbk-top">
          <h2 id="sidenotater" className="h2">
            Sidenotater <span className="muted">{shownNotes.length}</span>
          </h2>
          {shownNotes.length > 1 && (
            <button type="button" className="btn btn-sm" onClick={() => collect(shownNotes, q ? `Sidenotater: ${q}` : 'Alle sidenotatene')}>
              Samle {q ? 'disse' : 'alle'} på en side
            </button>
          )}
        </div>
        {!notes.length && <p className="muted">Marker tekst på en temaside eller i pensum og trykk N, så havner notatet her.</p>}
        {notes.length > 0 && !shownNotes.length && <p className="muted">Ingen sidenotater passer.</p>}
        {groups.map((g) => (
          <section key={g.page} className="box nbk-group">
            <header className="nbk-top">
              <h3 className="nbk-group-title">
                <Link to={pathOf(g.page) as '/ttt4265'}>
                  <Tex>{noteLabel(g.page)}</Tex>
                </Link>
              </h3>
              <button type="button" className="sn-text" onClick={() => collect(g.notes, noteLabel(g.page))}>
                Lag side
              </button>
            </header>
            <ul className="nbk-notes">
              {g.notes.map((n) => (
                <li key={n.id} className={n.done ? 'nbk-note is-done' : 'nbk-note'}>
                  {n.quote && <blockquote className="sn-quote" dangerouslySetInnerHTML={{ __html: quoteToHtml(n.quote) }} />}
                  {n.text && <div className="sn-noted" dangerouslySetInnerHTML={{ __html: noteToHtml(n.text) }} />}
                  <div className="nbk-note-foot small muted">
                    <span>
                      {when(n.createdAt)}
                      {n.done && ' · ferdig'}
                    </span>
                    <button
                      type="button"
                      className="sn-text"
                      onClick={() => {
                        showNoteOnPage(n.id)
                        navigate({ to: pathOf(n.page) as '/ttt4265' })
                      }}
                    >
                      Vis på siden
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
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

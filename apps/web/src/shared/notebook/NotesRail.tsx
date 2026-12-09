// Samlingen til høyre på notatsidene: alt man har notert andre steder i faget, gruppert på hvor det hører til. På en
// notatside kan et notat dras inn i teksten eller settes inn med en knapp, og en gruppe kan bli en egen side.
// Faget lager oppføringene (rail.ts: sideNoteEntries, commentEntry og egne) og sender gruppene hit (groupEntries).
import { Link } from '@tanstack/react-router'
import { useState, type DragEvent } from 'react'
import { NoteIcon } from '#/shared/sidenotes/Icon'
import type { Store } from '#/shared/state/store'
import { section } from './notes'
import { blocksText, blocksToHtml, type Notebook } from './pages'
import type { RailGroup, RailItem } from './rail'

export { commentEntry, groupEntries, sideNoteEntries, when, type RailEntry, type RailGroup, type RailItem } from './rail'

const norm = (s: string) => s.toLocaleLowerCase('nb')

type Props = {
  groups: RailGroup[]
  /** Navnet på hver sort, i rekkefølgen knappene skal stå. */
  kinds: Record<string, string>
  notebook: Notebook
  store: Store
  /** Den interne stien til faget, f.eks. «/tdt4160». */
  base: string
  /** På en notatside: notatene kan settes inn og dras inn i teksten. */
  onPage: boolean
  /** Åpner en notatside. */
  openPage: (id: string) => void
  onPageCreated?: (kind: string) => void
  /** Teksten når det ikke er noen notater. */
  empty: string
}

export function NotesRail({ groups: all, kinds, notebook, store, base, onPage, openPage, onPageCreated, empty }: Props) {
  const [kind, setKind] = store.useStored<string>('ui:samling', 'alle')
  const [q, setQ] = useState('')
  const [dropped, setDropped] = useState<string | null>(null)

  const words = norm(q).split(/\s+/).filter(Boolean)
  const hit = (s: string) => words.every((w) => norm(s).includes(w))
  const groups = all
    .filter((g) => kind === 'alle' || g.kind === kind)
    .map((g) => ({ ...g, items: hit(g.title) ? g.items : g.items.filter((i) => hit(blocksText(i.blocks))) }))
    .filter((g) => g.items.length)
  const count = (k: string) => all.filter((g) => g.kind === k).reduce((n, g) => n + g.items.length, 0)
  const total = all.reduce((n, g) => n + g.items.length, 0)

  function makePage(g: RailGroup) {
    onPageCreated?.(g.kind)
    const id = notebook.createPage({ title: g.title, blocks: section(g.title, g.href.replace(base, '') || '/', g.items.flatMap((i) => i.inGroup)) })
    openPage(id)
  }
  function insert(i: RailItem) {
    notebook.insertIntoPage(i.blocks)
    setDropped(i.id)
    setTimeout(() => setDropped((d) => (d === i.id ? null : d)), 1500)
  }
  function drag(e: DragEvent, i: RailItem) {
    // Editoren leser blokkene og setter dem inn der notatet slippes. HTML og tekst er for andre steder.
    e.dataTransfer.setData(notebook.BLOCKS_MIME, JSON.stringify(i.blocks))
    e.dataTransfer.setData('text/html', blocksToHtml(i.blocks))
    e.dataTransfer.setData('text/plain', blocksText(i.blocks))
    e.dataTransfer.effectAllowed = 'copy'
    document.documentElement.classList.add('nbr-dragging')
  }

  return (
    <aside className="nbr" aria-labelledby="samlet">
      <div className="nbr-head">
        <h2 id="samlet" className="h2">
          Samlet <span className="muted">{total}</span>
        </h2>
      </div>
      <label className="nbk-search nbr-search">
        <NoteIcon name="search" />
        <span className="sr-only">Søk i notatene</span>
        <input className="input" type="search" placeholder="Søk" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="nbr-kinds" role="group" aria-label="Vis">
        <button type="button" aria-pressed={kind === 'alle'} onClick={() => setKind('alle')}>
          Alle
        </button>
        {Object.keys(kinds).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
            {kinds[k]} <span className="muted">{count(k)}</span>
          </button>
        ))}
      </div>
      {onPage && total > 0 && <p className="small muted">Dra et notat inn i teksten, eller trykk «Sett inn».</p>}
      {!total && <p className="small muted">{empty}</p>}
      {total > 0 && !groups.length && <p className="small muted">Ingen notater passer.</p>}

      {groups.map((g) => (
        <section key={g.key} className="nbr-group">
          <header className="nbr-group-head">
            <span className={`nbr-kind k-${g.kind}`}>{kinds[g.kind]}</span>
            <Link to={g.href as '/'} className="nbr-group-title">
              {g.title}
            </Link>
            <button type="button" className="sn-text" onClick={() => makePage(g)} title="Lag en notatside av disse notatene">
              Lag side
            </button>
          </header>
          <ul>
            {g.items.map((i) => (
              <li
                key={i.id}
                className={dropped === i.id ? 'nbr-item is-in' : 'nbr-item'}
                draggable={onPage}
                onDragStart={(e) => drag(e, i)}
                onDragEnd={() => document.documentElement.classList.remove('nbr-dragging')}
              >
                <div className="nbr-body" dangerouslySetInnerHTML={{ __html: i.html }} />
                <div className="nbr-foot small muted">
                  <span>{i.meta}</span>
                  <span className="nbr-actions">
                    {onPage && (
                      <button type="button" className="sn-text" onClick={() => insert(i)}>
                        {dropped === i.id ? 'Satt inn' : 'Sett inn'}
                      </button>
                    )}
                    <button type="button" className="sn-text" onClick={i.open}>
                      {i.kind === 'video' ? 'Spill av' : 'Vis'}
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </aside>
  )
}

// Samlingen til høyre på notatsidene: alt man har notert andre steder. Sidenotater, notater på videoene og notater fra
// øvingen, gruppert på hvor de hører til. På en notatside kan de dras inn i teksten eller settes inn med en knapp.
import { Link, useNavigate } from '@tanstack/react-router'
import { useMemo, useState, type DragEvent } from 'react'
import { useHydrated } from '#/shared/state/store'
import { getTopic } from '../../data/topics'
import { trackPageCreated } from '../../lib/analytics'
import { getVideo } from '../../data/videos'
import { noteToHtml, quoteToHtml } from '#/shared/sidenotes/noteFormat'
import { noteLabel } from '../../lib/noteLabel'
import { pathOf, showNoteOnPage, useNotes } from '../../lib/notes'
import { criteria, criterionKeys } from '../../lib/oral'
import { blocksText, blocksToHtml, type Block } from '#/shared/notebook/pages'
import { attemptBlocks, commentBlocks, notebook, section, sideNoteBlocks, videoHref } from '../../lib/pages'
import { store, type Attempt, type Comment } from '../../lib/store'
import { formatTime } from '../../lib/time'
import { Icon } from '../Icon'

type Kind = 'side' | 'video' | 'ov'
const kinds: Record<Kind, string> = { side: 'Sidenotater', video: 'Video', ov: 'Øving' }

type Item = {
  id: string
  kind: Kind
  /** Det som vises, som HTML (escapet). */
  html: string
  meta?: string
  /** Notatet alene, med lenke til der det kom fra, til «Sett inn» og dra. */
  blocks: Block[]
  /** Notatet under en overskrift for gruppen, til «Lag side». */
  inGroup: Block[]
  at: number
  /** Tidspunkt i videoen. */
  pos?: number
  open: () => void
}
type Group = { key: string; kind: Kind; title: string; href: string; items: Item[]; at: number }

const when = (ms: number) => new Date(ms).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })
const norm = (s: string) => s.toLocaleLowerCase('nb')
const videoTitle = (id: string) => {
  const v = getVideo(id)
  return v ? `${v.id.toUpperCase()} ${v.title}` : id
}
const topicTitle = (id: string) => {
  const t = getTopic(id)
  return t ? `${t.id}. ${t.title}` : `Tema ${id}`
}

function useGroups(): Group[] {
  const hydrated = useHydrated()
  const notes = useNotes()
  const comments = store.useRows<Comment>('comments')
  const events = store.useRows<Attempt & { type: string }>('events')
  const navigate = useNavigate()

  return useMemo(() => {
    if (!hydrated) return []
    const groups = new Map<string, Group>()
    const add = (g: Omit<Group, 'items' | 'at'>, item: Item) => {
      const cur = groups.get(g.key) ?? { ...g, items: [], at: 0 }
      cur.items.push(item)
      cur.at = Math.max(cur.at, item.at)
      groups.set(g.key, cur)
    }
    const go = (to: string) => () => navigate({ to: to as '/ttt4265' })

    for (const n of notes) {
      const title = noteLabel(n.page)
      add(
        { key: `side:${n.page}`, kind: 'side', title, href: pathOf(n.page) },
        {
          id: n.id,
          kind: 'side',
          html: (n.quote ? `<blockquote class="sn-quote">${quoteToHtml(n.quote)}</blockquote>` : '') + (n.text ? `<div class="sn-noted">${noteToHtml(n.text)}</div>` : ''),
          meta: `${when(n.createdAt)}${n.done ? ' · ferdig' : ''}`,
          blocks: [{ type: 'paragraph', content: [{ type: 'link', href: n.page, content: [{ type: 'text', text: title, styles: {} }] }] }, ...sideNoteBlocks(n)],
          inGroup: sideNoteBlocks(n),
          at: n.createdAt,
          open: () => {
            showNoteOnPage(n.id)
            go(pathOf(n.page))()
          },
        },
      )
    }
    for (const c of comments) {
      const title = videoTitle(c.video)
      add(
        { key: `video:${c.video}`, kind: 'video', title, href: `/ttt4265/video/${c.video}` },
        {
          id: c.id,
          kind: 'video',
          html: (c.at === undefined ? '' : `<span class="nbr-stamp">${formatTime(c.at)}</span> `) + noteToHtml(c.text),
          meta: when(c.createdAt),
          blocks: commentBlocks(c, title),
          inGroup: commentBlocks(c),
          at: c.createdAt,
          pos: c.at,
          open: go(`/ttt4265${videoHref(c.video, c.at)}`),
        },
      )
    }
    for (const a of events) {
      const note = a.note?.trim()
      if (a.type !== 'attempt' || !note) continue
      const title = topicTitle(a.topic)
      // Kort: B2 D1 K3 (bredde, dybde, kommunikasjon).
      const scores = criterionKeys.map((k) => `${criteria[k].name[0]}${a[k]}`).join(' ')
      add(
        { key: `ov:${a.topic}`, kind: 'ov', title, href: `/ttt4265/tema/${a.topic}` },
        {
          id: a.id,
          kind: 'ov',
          html: `<div class="sn-noted">${noteToHtml(note)}</div>`,
          meta: `${when(a.updatedAt)} · ${scores}`,
          blocks: attemptBlocks(a, `Øving: ${title}`),
          inGroup: attemptBlocks(a, when(a.updatedAt)),
          at: a.updatedAt,
          open: go(`/ttt4265/tema/${a.topic}`),
        },
      )
    }
    for (const g of groups.values()) g.items.sort((a, b) => (g.kind === 'video' ? (a.pos ?? Infinity) - (b.pos ?? Infinity) || a.at - b.at : b.at - a.at))
    return [...groups.values()].sort((a, b) => b.at - a.at)
  }, [hydrated, notes, comments, events, navigate])
}

export function NotesRail({ onPage }: { onPage: boolean }) {
  const all = useGroups()
  const navigate = useNavigate()
  const [kind, setKind] = store.useStored<Kind | 'alle'>('ui:samling', 'alle')
  const [q, setQ] = useState('')
  const [dropped, setDropped] = useState<string | null>(null)

  const words = norm(q).split(/\s+/).filter(Boolean)
  const hit = (s: string) => words.every((w) => norm(s).includes(w))
  const groups = all
    .filter((g) => kind === 'alle' || g.kind === kind)
    .map((g) => ({ ...g, items: hit(g.title) ? g.items : g.items.filter((i) => hit(blocksText(i.blocks))) }))
    .filter((g) => g.items.length)
  const count = (k: Kind) => all.filter((g) => g.kind === k).reduce((n, g) => n + g.items.length, 0)
  const total = all.reduce((n, g) => n + g.items.length, 0)

  function makePage(g: Group) {
    trackPageCreated(g.kind)
    const id = notebook.createPage({ title: g.title, blocks: section(g.title, g.href.replace('/ttt4265', '') || '/', g.items.flatMap((i) => i.inGroup)) })
    navigate({ to: '/ttt4265/notater/$id', params: { id } })
  }
  function insert(i: Item) {
    notebook.insertIntoPage(i.blocks)
    setDropped(i.id)
    setTimeout(() => setDropped((d) => (d === i.id ? null : d)), 1500)
  }
  function drag(e: DragEvent, i: Item) {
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
        <Icon name="search" />
        <span className="sr-only">Søk i notatene</span>
        <input className="input" type="search" placeholder="Søk" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="nbr-kinds" role="group" aria-label="Vis">
        <button type="button" aria-pressed={kind === 'alle'} onClick={() => setKind('alle')}>
          Alle
        </button>
        {(Object.keys(kinds) as Kind[]).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
            {kinds[k]} <span className="muted">{count(k)}</span>
          </button>
        ))}
      </div>
      {onPage && total > 0 && <p className="small muted">Dra et notat inn i teksten, eller trykk «Sett inn».</p>}
      {!total && <p className="small muted">Notater du tar på temasidene, i pensum, under videoene og i øvingen samles her.</p>}
      {total > 0 && !groups.length && <p className="small muted">Ingen notater passer.</p>}

      {groups.map((g) => (
        <section key={g.key} className="nbr-group">
          <header className="nbr-group-head">
            <span className={`nbr-kind k-${g.kind}`}>{kinds[g.kind]}</span>
            <Link to={g.href as '/ttt4265'} className="nbr-group-title">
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

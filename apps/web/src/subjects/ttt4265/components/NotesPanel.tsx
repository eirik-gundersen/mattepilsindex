// Panelet med sidenotatene. Tilstanden (åpen, aktivt notat, utkast) eies av SideNotes.
import { Link } from '@tanstack/react-router'
import type { Row } from '#/shared/state/store'
import { useEffect, useRef, useState, type KeyboardEvent, type TextareaHTMLAttributes } from 'react'
import { Tex } from '#/shared/components/Tex'
import { LatexButton } from '#/shared/latex/LatexButton'
import { quoteToHtml, noteToHtml } from '../lib/noteFormat'
import { noteLabel, relatedVideos } from '../lib/noteLabel'
import { addNote, editNote, EMPTY_DRAFT, MAX_NOTE, notesToPrompt, removeNote, restoreNote, setNoteDone, type Draft, type SideNote } from '../lib/notes'
import { store, type Comment } from '../lib/store'
import { formatTime } from '../lib/time'
import { Icon } from './Icon'
import { noSuggestions } from '#/shared/noSuggestions'

type Props = {
  notes: SideNote[]
  page: string
  locked: boolean
  draft: Draft
  setDraft: (d: Draft | ((prev: Draft) => Draft)) => void
  active: string | null
  /** Notatet vi ikke fant igjen teksten til. */
  lost: string | null
  /** Økes når skrivefeltet skal få fokus. */
  focus: number
  onGoTo: (n: SideNote) => void
  onHover: (id: string | null) => void
  onClose: () => void
}

const isSend = (e: KeyboardEvent) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing

export default function NotesPanel({ notes, page, locked, draft, setDraft, active, lost, focus, onGoTo, onHover, onClose }: Props) {
  const [view, setView] = store.useStored<'her' | 'alle'>('ui:notater-visning', 'her')
  const [deleted, setDeleted] = useState<SideNote | null>(null)
  const [copied, setCopied] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (focus) field.current?.focus({ preventScroll: true })
  }, [focus])
  useEffect(() => {
    if (!deleted) return
    const id = setTimeout(() => setDeleted(null), 8000)
    return () => clearTimeout(id)
  }, [deleted])
  // Et notat som trykkes på i teksten, skal synes i panelet.
  useEffect(() => {
    if (active) document.getElementById(`notat-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  // På et tema vises også det man har notert i videoene til temaet: kommentarene under videoen og sidenotater på
  // videosiden, under hver sin overskrift. Ikke i en runde uten hjelpemidler.
  const comments = store.useRows<Comment>('comments')
  const videoIds = locked ? [] : relatedVideos(page)
  const related = videoIds.map((v) => `/video/${v}`)
  const here = notes.filter((n) => n.page === page || related.includes(n.page))
  const list = view === 'her' ? here : notes
  const open = list.filter((n) => !n.done)
  const done = list.filter((n) => n.done)
  const byPage = (p: string) => ({ page: p, notes: open.filter((n) => n.page === p), comments: [] as Row<Comment>[] })
  const byVideo = (v: string) => ({
    ...byPage(`/video/${v}`),
    comments: comments.filter((c) => c.video === v && c.text.trim()).sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || a.createdAt - b.createdAt),
  })
  const videoComments = videoIds.reduce((sum, v) => sum + comments.filter((c) => c.video === v && c.text.trim()).length, 0)
  const fromVideos = view === 'her' ? videoIds.map(byVideo).filter((g) => g.notes.length || g.comments.length) : []
  const groups = view === 'her' ? [byPage(page), ...fromVideos] : [...new Set(open.map((n) => n.page))].map(byPage)
  const hereCount = here.filter((n) => !n.done).length + videoComments

  function save() {
    if (!addNote(draft, page)) return
    setDraft(EMPTY_DRAFT)
    field.current?.focus()
  }
  function remove(n: SideNote) {
    removeNote(n.id)
    setDeleted(n)
  }
  const item = (n: SideNote) => (
    <NoteItem key={n.id} note={n} active={n.id === active} lost={n.id === lost} here={n.page === page} onGoTo={onGoTo} onHover={onHover} onRemove={remove} />
  )

  return (
    <aside
      className="sn sn-panel"
      aria-label="Notater"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
          e.stopPropagation()
          onClose()
        }
      }}
    >
      <header className="sn-head">
        <div className="sn-views" role="group" aria-label="Hvilke notater">
          <button type="button" aria-pressed={view === 'her'} onClick={() => setView('her')}>
            Her <span className="sn-n">{hereCount}</span>
          </button>
          <button type="button" aria-pressed={view === 'alle'} onClick={() => setView('alle')}>
            Alle <span className="sn-n">{notes.filter((n) => !n.done).length}</span>
          </button>
        </div>
        <button type="button" className="sn-icon" onClick={onClose} aria-label="Lukk notatene" title="Lukk (Esc)">
          <Icon name="close" />
        </button>
      </header>

      <form
        className="sn-form"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        {draft.quote && (
          <div className="sn-draft-quote">
            <blockquote className="sn-quote" dangerouslySetInnerHTML={{ __html: quoteToHtml(draft.quote) }} />
            <button type="button" className="sn-icon" onClick={() => setDraft({ text: draft.text })} aria-label="Fjern sitatet" title="Fjern sitatet">
              <Icon name="close" />
            </button>
          </div>
        )}
        <Grow
          ref={field}
          aria-label="Nytt notat"
          placeholder={draft.quote ? 'Hva vil du huske om dette?' : 'Nytt notat. Formler: $x^2$'}
          maxLength={MAX_NOTE}
          value={draft.text}
          onChange={(e) => {
            const text = e.target.value
            setDraft((d) => ({ ...d, text }))
          }}
          onKeyDown={(e) => {
            if (!isSend(e)) return
            e.preventDefault()
            if (!e.repeat) save()
          }}
        />
        <div className="sn-form-foot">
          <span className="small muted">Lagres bare i denne nettleseren</span>
          <LatexButton value={draft.text} onChange={(text) => setDraft((d) => ({ ...d, text }))} className="btn btn-sm" />
          <button type="submit" className="btn btn-sm btn-primary" disabled={!draft.text.trim() && !draft.quote} title="Ctrl/⌘ + Enter">
            Legg til
          </button>
        </div>
      </form>

      <div className="sn-list">
        {locked && view === 'her' ? (
          <p className="sn-empty">
            <Icon name="lock" /> Uten hjelpemidler: notatene om temaet kommer tilbake sammen med fasiten.
          </p>
        ) : (
          !list.length && !fromVideos.length && <p className="sn-empty">{view === 'her' ? 'Ingen notater her ennå. Marker tekst på siden og trykk N.' : 'Ingen notater ennå.'}</p>
        )}
        {groups.map((g) => (
          <section key={g.page}>
            {(view === 'alle' || g.page !== page) && (
              <h2 className="sn-group">
                <Tex>{view === 'her' ? `Fra videoen: ${noteLabel(g.page)}` : noteLabel(g.page)}</Tex>
              </h2>
            )}
            <ul>
              {g.notes.map(item)}
              {g.comments.map((c) => (
                <VideoComment key={c.id} comment={c} />
              ))}
            </ul>
          </section>
        ))}
        {done.length > 0 && (
          <details className="sn-done">
            <summary>Ferdig ({done.length})</summary>
            <ul>{done.map(item)}</ul>
          </details>
        )}
      </div>

      <footer className="sn-foot">
        <div role="status">
          {deleted && (
            <>
              Slettet{' '}
              <button
                type="button"
                className="sn-text"
                onClick={() => {
                  restoreNote(deleted)
                  setDeleted(null)
                }}
              >
                Angre
              </button>
            </>
          )}
        </div>
        <Link to="/ttt4265/notater" className="sn-text" title="Alle notatene, og egne sider med bilder og formler">
          <Icon name="page" /> Notatsider
        </Link>
        {open.length > 0 && (
          <button
            type="button"
            className="sn-text"
            title="Kopierer notatene med lenker til sidene, klare til å limes inn i en chat"
            onClick={() =>
              navigator.clipboard?.writeText(notesToPrompt(open, location.origin, noteLabel)).then(() => {
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              })
            }
          >
            <Icon name="copy" /> {copied ? 'Kopiert ✓' : 'Kopier til chatbot'}
          </button>
        )}
      </footer>
    </aside>
  )
}

type ItemProps = {
  note: SideNote
  active: boolean
  lost: boolean
  here: boolean
  onGoTo: (n: SideNote) => void
  onHover: (id: string | null) => void
  onRemove: (n: SideNote) => void
}

function NoteItem({ note: n, active, lost, here, onGoTo, onHover, onRemove }: ItemProps) {
  const [editing, setEditing] = useState(false)
  const stop = () => {
    setEditing(false)
    if (!n.text.trim() && !n.quote) onRemove(n)
  }
  const toEdit = () => getSelection()?.isCollapsed && setEditing(true)
  const label = noteLabel(n.page, n.section)

  return (
    <li
      id={`notat-${n.id}`}
      className={`sn-note${active ? ' is-active' : ''}${n.done ? ' is-done' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && n.quote && here && onHover(n.id)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && active && onHover(null)}
    >
      <input type="checkbox" checked={!!n.done} onChange={(e) => setNoteDone(n.id, e.target.checked)} aria-label="Ferdig" title="Ferdig" />
      <div className="sn-body">
        {n.quote && (
          <button type="button" className="sn-quote" onClick={() => onGoTo(n)} title="Vis i teksten">
            <span className="sr-only">Vis i teksten: </span>
            <span dangerouslySetInnerHTML={{ __html: quoteToHtml(n.quote) }} />
          </button>
        )}
        {lost && (
          <p className="error small" role="status">
            Fant ikke teksten igjen. Den kan være endret.
          </p>
        )}
        {editing ? (
          <Grow
            autoFocus
            aria-label="Rediger notatet"
            maxLength={MAX_NOTE}
            value={n.text}
            onChange={(e) => editNote(n.id, e.target.value)}
            onBlur={stop}
            onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
            onKeyDown={(e) => {
              if (e.key !== 'Escape' && !isSend(e)) return
              e.preventDefault()
              e.stopPropagation()
              stop()
            }}
          />
        ) : (
          n.text && <div className="sn-noted" onClick={toEdit} dangerouslySetInnerHTML={{ __html: noteToHtml(n.text) }} />
        )}
        <div className="sn-meta">
          {!n.quote && !here ? (
            <button type="button" className="sn-text" onClick={() => onGoTo(n)}>
              Gå til siden
            </button>
          ) : (
            <span>{n.section && n.page.startsWith('/pensum/') ? <Tex>{label.split(' · ').slice(1).join(' · ')}</Tex> : ''}</span>
          )}
          <span>
            <button type="button" className="sn-icon" onClick={() => setEditing(!editing)} aria-label="Rediger" title="Rediger">
              <Icon name="edit" />
            </button>
            <button type="button" className="sn-icon" onClick={() => onRemove(n)} aria-label="Slett" title="Slett">
              <Icon name="trash" />
            </button>
          </span>
        </div>
      </div>
    </li>
  )
}

/** Et notat fra under en video. Det redigeres på videosiden; her er det en lenke til tidspunktet. */
function VideoComment({ comment: c }: { comment: Row<Comment> }) {
  return (
    <li className="sn-note">
      <div className="sn-body">
        <div className="sn-noted" dangerouslySetInnerHTML={{ __html: noteToHtml(c.text) }} />
        <div className="sn-meta">
          <Link to="/ttt4265/video/$id" params={{ id: c.video }} search={c.at === undefined ? {} : { t: Math.floor(c.at) }} className="sn-text">
            {c.at === undefined ? 'Gå til videoen' : `Gå til ${formatTime(c.at)}`}
          </Link>
        </div>
      </div>
    </li>
  )
}

/** Tekstfelt som vokser med innholdet. */
function Grow({ ref, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return (
    <div className="sn-grow" data-value={props.value}>
      <textarea ref={ref} rows={1} {...noSuggestions} {...props} />
    </div>
  )
}

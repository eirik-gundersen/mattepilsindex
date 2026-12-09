// Panelet med sidenotatene. Tilstanden (åpen, aktivt notat, utkast) eies av SideNotes. Faget lager en egen fil som
// sender med navnene på sidene (`label`) og eventuelt notater fra sider som hører sammen (`useRelated`), og laster den
// først når panelet åpnes, så innholdet i faget ikke havner i den første pakken.
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Tex } from '#/shared/components/Tex'
import { LatexButton } from '#/shared/latex/LatexButton'
import { noSuggestions } from '#/shared/noSuggestions'
import { NoteIcon } from './Icon'
import { quoteToHtml, noteToHtml } from './noteFormat'
import { EMPTY_DRAFT, MAX_NOTE, notesToPrompt, type Draft, type SideNote, type SideNotesApi } from './notes'

/** Det SideNotes sender til panelet. */
export type PanelProps = {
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
  /** Tasten som åpner notatene, vist i teksten når lista er tom. */
  shortcut: string
  onGoTo: (n: SideNote) => void
  onHover: (id: string | null) => void
  onClose: () => void
}

/** En side med notater som også vises under «Her», med egen overskrift og eventuelle egne punkter (som li-elementer). */
export type Related = { page: string; heading: string; items: ReactNode[] }

/** Det faget sender med. */
export type PanelConfig = {
  api: SideNotesApi
  /** Navnet på en side, og på delen av siden hvis `section` er med. */
  label: (page: string, section?: string) => string
  /** Lenken til notatsidene i bunnen av panelet. */
  notebookLink: ReactNode
  /** Sider som hører til siden man er på. Kalles som en hook. */
  useRelated?: (page: string, locked: boolean) => Related[]
  /** Teksten under notatet når det ikke er en lenke til siden, f.eks. delen av et kapittel. */
  sectionLabel?: (n: SideNote) => string | undefined
}

const noRelated = (): Related[] => []

const isSend = (e: KeyboardEvent) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing

export function NotesPanel({
  notes,
  page,
  locked,
  draft,
  setDraft,
  active,
  lost,
  focus,
  shortcut,
  onGoTo,
  onHover,
  onClose,
  api,
  label,
  notebookLink,
  useRelated = noRelated,
  sectionLabel,
}: PanelProps & PanelConfig) {
  const [view, setView] = api.store.useStored<'her' | 'alle'>('ui:notater-visning', 'her')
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

  // Under «Her» vises også notatene fra sidene som hører til denne, under hver sin overskrift.
  const related = useRelated(page, locked)
  const relatedPages = related.map((r) => r.page)
  const here = notes.filter((n) => n.page === page || relatedPages.includes(n.page))
  const list = view === 'her' ? here : notes
  const open = list.filter((n) => !n.done)
  const done = list.filter((n) => n.done)
  const byPage = (p: string): { page: string; notes: SideNote[]; heading?: string; items: ReactNode[] } => ({ page: p, notes: open.filter((n) => n.page === p), items: [] })
  const fromRelated = view === 'her' ? related.map((r) => ({ ...byPage(r.page), heading: r.heading, items: r.items })).filter((g) => g.notes.length || g.items.length) : []
  const groups = view === 'her' ? [byPage(page), ...fromRelated] : [...new Set(open.map((n) => n.page))].map(byPage)
  const hereCount = here.filter((n) => !n.done).length + related.reduce((sum, r) => sum + r.items.length, 0)

  function save() {
    if (!api.addNote(draft, page)) return
    setDraft(EMPTY_DRAFT)
    field.current?.focus()
  }
  function remove(n: SideNote) {
    api.removeNote(n.id)
    setDeleted(n)
  }
  const item = (n: SideNote) => (
    <NoteItem
      key={n.id}
      note={n}
      api={api}
      under={sectionLabel?.(n)}
      active={n.id === active}
      lost={n.id === lost}
      here={n.page === page}
      onGoTo={onGoTo}
      onHover={onHover}
      onRemove={remove}
    />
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
          <NoteIcon name="close" />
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
              <NoteIcon name="close" />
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
            <NoteIcon name="lock" /> Uten hjelpemidler: notatene om temaet kommer tilbake sammen med fasiten.
          </p>
        ) : (
          !list.length &&
          !fromRelated.length && (
            <p className="sn-empty">{view === 'her' ? `Ingen notater her ennå. Marker tekst på siden og trykk ${shortcut.toUpperCase()}.` : 'Ingen notater ennå.'}</p>
          )
        )}
        {groups.map((g) => (
          <section key={g.page}>
            {(view === 'alle' || g.page !== page) && (
              <h2 className="sn-group">
                <Tex>{g.heading ?? label(g.page)}</Tex>
              </h2>
            )}
            <ul>
              {g.notes.map(item)}
              {g.items}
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
                  api.restoreNote(deleted)
                  setDeleted(null)
                }}
              >
                Angre
              </button>
            </>
          )}
        </div>
        {notebookLink}
        {open.length > 0 && (
          <button
            type="button"
            className="sn-text"
            title="Kopierer notatene med lenker til sidene, klare til å limes inn i en chat"
            onClick={() =>
              navigator.clipboard?.writeText(notesToPrompt(open, location.origin, (p) => label(p))).then(() => {
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              })
            }
          >
            <NoteIcon name="copy" /> {copied ? 'Kopiert ✓' : 'Kopier til chatbot'}
          </button>
        )}
      </footer>
    </aside>
  )
}

type ItemProps = {
  note: SideNote
  api: SideNotesApi
  /** Teksten under notatet når det ikke er en lenke til siden. */
  under: string | undefined
  active: boolean
  lost: boolean
  here: boolean
  onGoTo: (n: SideNote) => void
  onHover: (id: string | null) => void
  onRemove: (n: SideNote) => void
}

function NoteItem({ note: n, api, under, active, lost, here, onGoTo, onHover, onRemove }: ItemProps) {
  const [editing, setEditing] = useState(false)
  const stop = () => {
    setEditing(false)
    if (!n.text.trim() && !n.quote) onRemove(n)
  }
  const toEdit = () => getSelection()?.isCollapsed && setEditing(true)

  return (
    <li
      id={`notat-${n.id}`}
      className={`sn-note${active ? ' is-active' : ''}${n.done ? ' is-done' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && n.quote && here && onHover(n.id)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && active && onHover(null)}
    >
      <input type="checkbox" checked={!!n.done} onChange={(e) => api.setNoteDone(n.id, e.target.checked)} aria-label="Ferdig" title="Ferdig" />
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
            onChange={(e) => api.editNote(n.id, e.target.value)}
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
            <span>{under ? <Tex>{under}</Tex> : ''}</span>
          )}
          <span>
            <button type="button" className="sn-icon" onClick={() => setEditing(!editing)} aria-label="Rediger" title="Rediger">
              <NoteIcon name="edit" />
            </button>
            <button type="button" className="sn-icon" onClick={() => onRemove(n)} aria-label="Slett" title="Slett">
              <NoteIcon name="trash" />
            </button>
          </span>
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

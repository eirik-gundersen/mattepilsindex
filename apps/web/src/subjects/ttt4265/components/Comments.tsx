// Kommentarer til én video. Lagringen ligger i lib/comments.ts.
import { useId, useRef, useState, type FormEvent } from 'react'
import { addComment, COMMENTS_NOTICE, editComment, removeComment, useComments, type CommentInput, type VideoComment } from '../lib/comments'
import { noteToHtml } from '#/shared/sidenotes/noteFormat'
import { formatTime, parseTime } from '../lib/time'
import { Icon } from './Icon'
import { LatexButton } from '#/shared/latex/LatexButton'
import { useHydrated } from '#/shared/state/store'
import { noSuggestions } from '#/shared/noSuggestions'

/** `onSeek` mangler når videoen ikke kan spilles av her. Da er tidspunktet bare tekst. */
export function Comments({ video, onSeek, getCurrentTime }: { video: string; onSeek?: (seconds: number) => void; getCurrentTime?: () => number | undefined }) {
  const comments = useComments(video)
  const [editing, setEditing] = useState<string | null>(null)
  return (
    <section className="box">
      <h2 className="sr-only">Kommentarer</h2>
      <CommentForm getCurrentTime={getCurrentTime} submit="Legg til" onSubmit={(input) => addComment(video, input)} />
      {comments.length > 0 && (
        <ul className="comments">
          {comments.map((c) => (
            <li key={c.id}>
              {editing === c.id ? (
                <CommentForm
                  initial={c}
                  submit="Lagre"
                  onCancel={() => setEditing(null)}
                  onSubmit={(input) => {
                    editComment(c.id, input)
                    setEditing(null)
                  }}
                />
              ) : (
                <CommentView comment={c} onSeek={onSeek} onEdit={() => setEditing(c.id)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CommentView({ comment: c, onSeek, onEdit }: { comment: VideoComment; onSeek?: (s: number) => void; onEdit: () => void }) {
  return (
    <>
      <div className="row">
        {c.at !== undefined &&
          (onSeek ? (
            <button type="button" className="btn btn-sm stamp" onClick={() => onSeek(c.at!)} aria-label={`Spill fra ${formatTime(c.at)}`}>
              {formatTime(c.at)}
            </button>
          ) : (
            <span className="stamp tag">{formatTime(c.at)}</span>
          ))}
        <span className="small muted">{new Date(c.createdAt).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
      </div>
      <p className="comment-text" dangerouslySetInnerHTML={{ __html: noteToHtml(c.text) }} />
      <div className="row">
        <button type="button" className="btn btn-icon" onClick={onEdit} aria-label="Rediger" title="Rediger">
          <Icon name="edit" />
        </button>
        <button type="button" className="btn btn-icon" onClick={() => confirm('Slette kommentaren?') && removeComment(c.id)} aria-label="Slett" title="Slett">
          <Icon name="trash" />
        </button>
      </div>
    </>
  )
}

type FormProps = { getCurrentTime?: () => number | undefined; initial?: VideoComment; submit: string; onSubmit: (input: CommentInput) => void; onCancel?: () => void }

function CommentForm({ initial, submit, onSubmit, onCancel, getCurrentTime }: FormProps) {
  const id = useId()
  const hydrated = useHydrated()
  const [text, setText] = useState(initial?.text ?? '')
  const [at, setAt] = useState(initial?.at === undefined ? '' : formatTime(initial.at))
  const [error, setError] = useState('')
  // Ett tidspunkt per notat. Å redigere tidspunktet manuelt teller også som et valg.
  const started = useRef(false)

  function write(value: string) {
    if (!initial && !started.current && value.length > 0) {
      started.current = true
      const time = getCurrentTime?.()
      if (time !== undefined && Number.isFinite(time) && time >= 0) setAt(formatTime(time))
    }
    setText(value)
  }

  function send(e: FormEvent) {
    e.preventDefault()
    const seconds = at.trim() ? parseTime(at) : undefined
    if (seconds === null) return setError('Skriv tidspunktet som m:ss.')
    if (!text.trim()) return setError('Kommentaren er tom.')
    setError('')
    onSubmit({ text: text.trim(), at: seconds })
    setText('')
    setAt('')
    started.current = false
  }

  return (
    <form className="comment-form" onSubmit={send} onKeyDown={(e) => {
      if (hydrated && e.metaKey && e.key === 'Enter' && !e.nativeEvent.isComposing) {
        e.preventDefault()
        if (!e.repeat) e.currentTarget.requestSubmit()
      }
    }}>
      <div className="field">
        <textarea
          aria-label={initial ? 'Rediger kommentar' : 'Ny kommentar'}
          placeholder={initial ? undefined : 'Kommentar. Formler: $x^2$'}
          className="input"
          {...noSuggestions}
          rows={3} value={text} onChange={(e) => write(e.target.value)} disabled={!hydrated} />
      </div>
      <div className="row">
        <div className="field">
          <input
            aria-label="Tidspunkt i videoen, m:ss (valgfritt)"
            className="input input-time"
            placeholder="m:ss"
            value={at}
            onChange={(e) => {
              started.current = true
              setAt(e.target.value)
            }}
            disabled={!hydrated}
            aria-describedby={error ? `${id}e` : undefined}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={!hydrated}>
          {submit}
        </button>
        <LatexButton value={text} onChange={setText} disabled={!hydrated} />
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Avbryt
          </button>
        )}
        {!initial && <span className="small muted">{COMMENTS_NOTICE}</span>}
      </div>
      {error && (
        <p className="error" role="alert" id={`${id}e`}>
          {error}
        </p>
      )}
    </form>
  )
}

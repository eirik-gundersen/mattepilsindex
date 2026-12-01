// Knappen nederst til høyre på forsiden. Åpner et tekstfelt; det som sendes, havner på /tilbakemeldinger.
import { useEffect, useRef, useState } from 'react'
import { sendFeedback } from './api'
import { MAX_LENGTH } from './rules'

type Status = 'idle' | 'sending' | 'sent' | 'limit' | 'error'

export function FeedbackButton() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const field = useRef<HTMLTextAreaElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) field.current?.focus()
  }, [open])

  const close = () => {
    setOpen(false)
    setStatus('idle')
    toggle.current?.focus()
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim() || status === 'sending') return
    setStatus('sending')
    try {
      const res = await sendFeedback({ data: text })
      if (res === 'ok') setText('')
      setStatus(res === 'ok' ? 'sent' : 'limit')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="fb" onKeyDown={(e) => e.key === 'Escape' && open && close()}>
      {open && (
        <form id="tilbakemelding" className="fb-panel" onSubmit={submit}>
          <label htmlFor="fb-text" className="fb-label">
            Tilbakemelding
          </label>
          <textarea
            id="fb-text"
            ref={field}
            className="fb-text"
            rows={5}
            maxLength={MAX_LENGTH}
            placeholder="Feil, ønsker eller ros"
            value={text}
            readOnly={status === 'sending'}
            onChange={(e) => {
              setText(e.target.value)
              setStatus('idle')
            }}
          />
          <div className="fb-row">
            <p className="ix-hint" role="status">
              {status === 'sent' && 'Sendt. Takk!'}
              {status === 'limit' && 'Vent litt før du sender flere.'}
              {status === 'error' && 'Ble ikke sendt. Prøv igjen.'}
            </p>
            <button type="submit" className="fb-btn fb-send" aria-disabled={!text.trim() || status === 'sending'}>
              {status === 'sending' ? 'Sender …' : 'Send'}
            </button>
          </div>
        </form>
      )}
      <button
        type="button"
        ref={toggle}
        className="fb-btn"
        aria-expanded={open}
        aria-controls={open ? 'tilbakemelding' : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? 'Lukk' : 'Tilbakemelding'}
      </button>
    </div>
  )
}

// Ditt eget svar på en eksamensoppgave: et stort skrivefelt under oppgaven, og svaret vist under oppgaven etterpå.
// Dobbeltklikk på svaret åpner det for redigering.
// Lagres som raden answers/<eksamen>:<oppgave> ({ text }). Teksten er Md, så $…$ og ```-blokker vises pent.
import { useEffect, useRef, useState } from 'react'
import { LatexButton } from '#/shared/latex/LatexButton'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import { store, type AnswerState } from '../lib/store'

const SAVE_MS = 500

/** Knappen i raden under oppgaven. Viser om du har skrevet noe. */
export function MyAnswerToggle({ refKey, open, onToggle }: { refKey: string; open: boolean; onToggle: () => void }) {
  const hydrated = useHydrated()
  const row = store.useRow<AnswerState>('answers', refKey)
  const has = hydrated && !!row?.text?.trim()
  return (
    <button type="button" className="my-answer-toggle" aria-expanded={open} onClick={onToggle}>
      {open ? 'Ferdig' : has ? 'Ditt svar' : 'Skriv svar'}
      {has && !open && <i className="my-answer-dot" aria-label="(lagret)" />}
    </button>
  )
}

export function MyAnswer({ refKey, editing, setEditing }: { refKey: string; editing: boolean; setEditing: (v: boolean) => void }) {
  const hydrated = useHydrated()
  const row = store.useRow<AnswerState>('answers', refKey)
  const saved = hydrated ? (row?.text ?? '') : ''
  const [draft, setDraft] = useState(saved)
  const [status, setStatus] = useState<'lagret' | 'lagrer' | ''>('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<string | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)

  const flush = () => {
    clearTimeout(timer.current)
    if (pending.current === null) return
    const text = pending.current
    pending.current = null
    if (text.trim()) store.put<AnswerState>('answers', refKey, { text })
    else store.remove('answers', refKey)
    setStatus('lagret')
  }

  const change = (text: string) => {
    setDraft(text)
    pending.current = text
    setStatus('lagrer')
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, SAVE_MS)
  }

  // Hent lagret tekst når editoren åpnes (den kan ha kommet fra en annen fane eller online lagring).
  useEffect(() => {
    if (editing) {
      setDraft(saved)
      setStatus('')
      requestAnimationFrame(() => {
        const el = area.current
        if (!el) return
        el.focus()
        el.setSelectionRange(el.value.length, el.value.length)
      })
    } else flush()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  useEffect(() => () => flush(), []) // eslint-disable-line react-hooks/exhaustive-deps

  // Feltet vokser med teksten, så hele svaret er synlig mens du skriver.
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight + 2, 200)}px`
  }, [draft, editing])

  if (editing) {
    return (
      <div className="my-answer my-answer-edit">
        <span className="my-answer-label">Ditt svar</span>
        <textarea
          ref={area}
          className="my-answer-input"
          value={draft}
          onChange={(e) => change(e.target.value)}
          onBlur={flush}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
              e.preventDefault()
              setEditing(false)
            }
          }}
          placeholder="Skriv svaret slik du ville gjort på eksamen. $formler$ og ```kode``` vises pent etterpå."
          spellCheck={false}
          aria-label="Ditt svar"
        />
        <div className="my-answer-bar">
          <span className="my-answer-status">{status === 'lagrer' ? 'Lagrer …' : status === 'lagret' ? 'Lagret' : 'Lagres automatisk'}</span>
          <span style={{ flex: 1 }} />
          <LatexButton value={draft} onChange={change} className="my-answer-btn" />
          <button type="button" className="my-answer-btn" onClick={() => setEditing(false)} title="Esc eller ⌘/Ctrl+Enter">
            Ferdig
          </button>
        </div>
      </div>
    )
  }

  if (!saved.trim()) return null
  return (
    <div className="my-answer">
      <div className="my-answer-head">
        <span className="my-answer-label">Ditt svar</span>
        {row?.updatedAt && <span className="my-answer-status">{when(row.updatedAt)}</span>}
        <span style={{ flex: 1 }} />
        <button type="button" className="my-answer-btn" onClick={() => setEditing(true)}>
          Rediger
        </button>
      </div>
      <div
        className="my-answer-text"
        title="Dobbeltklikk for å redigere"
        onDoubleClick={() => {
          window.getSelection()?.removeAllRanges()
          setEditing(true)
        }}
      >
        <Md>{saved}</Md>
      </div>
    </div>
  )
}

function when(t: number) {
  const d = new Date(t)
  const today = new Date()
  const same = d.toDateString() === today.toDateString()
  const time = d.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })
  return same ? `i dag ${time}` : `${d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })} ${time}`
}

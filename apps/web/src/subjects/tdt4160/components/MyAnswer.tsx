// Svaret ditt på en eksamensoppgave, i samme form som på eksamen: et tekstfelt per svarfelt (maskinkode,
// kontrollsignaler, tall) eller en tekstboks for forklaringer. Fasiten vises ved siden av når den er åpen.
// Lagres som raden answers/<eksamen>:<oppgave> ({ text } eller { fields }). Teksten er Md, så $…$ og ```-blokker vises pent.
import { useEffect, useRef, useState } from 'react'
import { LatexButton } from '#/shared/latex/LatexButton'
import { Md } from '#/shared/components/Md'
import type { Row } from '#/shared/state/store'
import { fieldGrid, fieldKey, matchesFasit, type AnswerField } from '../data/types'
import { store, type AnswerState } from '../lib/store'

const SAVE_MS = 500

/** Lagrer med litt forsinkelse, og med en gang når feltet forlates eller siden lukkes. */
function useDebouncedSave<T>(save: (value: T) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const pending = useRef<{ value: T } | null>(null)
  const saveRef = useRef(save)
  saveRef.current = save
  const flush = () => {
    clearTimeout(timer.current)
    if (!pending.current) return
    const { value } = pending.current
    pending.current = null
    saveRef.current(value)
  }
  const schedule = (value: T) => {
    pending.current = { value }
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, SAVE_MS)
  }
  useEffect(() => () => flush(), []) // eslint-disable-line react-hooks/exhaustive-deps
  return { schedule, flush }
}

/** Svarfeltene: navnet, ditt svar og fasiten når den er åpen. */
export function AnswerFields({ refKey, fields, row, showFasit }: {
  refKey: string
  fields: AnswerField[]
  row: Row<AnswerState> | undefined
  showFasit: boolean
}) {
  const saved = row?.fields
  const [draft, setDraft] = useState<Record<string, string>>(saved ?? {})
  const editing = useRef(false)
  const { schedule, flush } = useDebouncedSave<Record<string, string>>((values) => {
    const filled = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim()))
    if (Object.keys(filled).length || row?.text?.trim()) store.put<AnswerState>('answers', refKey, { fields: filled })
    else store.remove('answers', refKey)
  })

  // Svar fra en annen fane eller online lagring vises når du ikke skriver i feltene.
  useEffect(() => {
    if (!editing.current) setDraft(saved ?? {})
  }, [saved])

  const input = (f: AnswerField, label?: string) => {
    const key = fieldKey(f)
    return (
      <input
        className="input mono af-input"
        aria-label={label}
        value={draft[key] ?? ''}
        onFocus={() => (editing.current = true)}
        onBlur={() => {
          editing.current = false
          flush()
        }}
        onChange={(e) => {
          const next = { ...draft, [key]: e.target.value }
          setDraft(next)
          schedule(next)
        }}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
    )
  }
  /** Fasiten, rød når du har svart noe annet. */
  const fasit = (f: AnswerField) => {
    const v = draft[fieldKey(f)]?.trim()
    const wrong = !!v && !matchesFasit(v, f.answer)
    return <code className={`af-fasit${wrong ? ' is-wrong' : ''}`} title={wrong ? 'Svaret ditt er annerledes' : undefined}>{f.answer}</code>
  }
  const table = fields.every((f) => f.row) ? fieldGrid(fields) : null

  return (
    <div className="answer-fields stack" style={{ gap: 8 }}>
      {table ? (
        <div className="af-table-wrap">
          <table className="af-table">
            <thead>
              <tr>
                <th />
                {table.cols.map((c) => <th key={c} scope="col">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r) => (
                <tr key={r}>
                  <th scope="row">{r}</th>
                  {table.cols.map((c) => {
                    const f = table.cell(r, c)
                    return (
                      <td key={c}>
                        {f && input(f, `${r}, ${c}`)}
                        {f && showFasit && fasit(f)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={`af-grid${showFasit ? ' af-with-fasit' : ''}`} role="group" aria-label="Svarfelt">
          {showFasit && (
            <>
              <span className="af-head" />
              <span className="af-head">Ditt svar</span>
              <span className="af-head">Fasit</span>
            </>
          )}
          {fields.map((f) => (
            <label key={f.label} className="af-row">
              <span className="af-label">{f.label}</span>
              {input(f)}
              {showFasit && fasit(f)}
            </label>
          ))}
        </div>
      )}
      {row?.text?.trim() && (
        <div className="my-answer">
          <span className="my-answer-label">Ditt tidligere svar</span>
          <div className="my-answer-text"><Md>{row.text}</Md></div>
        </div>
      )}
    </div>
  )
}

/**
 * Tekstboksen for forklaringer. Den er åpen hele tiden. Når fasiten er åpen, vises svaret ferdig formatert ved siden av
 * den (`editing` false), og «Rediger» eller dobbeltklikk åpner det igjen.
 */
export function MyAnswer({ refKey, row, editing, onEdit, onDone, placeholder }: {
  refKey: string
  row: Row<AnswerState> | undefined
  editing: boolean
  /** Du redigerer svaret: det skal ikke bytte til visning mens du skriver. */
  onEdit: () => void
  /** Tilbake til visningen ved siden av fasiten. Mangler når fasiten er skjult. */
  onDone?: () => void
  placeholder?: string
}) {
  const saved = row?.text ?? ''
  const [draft, setDraft] = useState(saved)
  const [status, setStatus] = useState<'lagret' | 'lagrer' | ''>('')
  const area = useRef<HTMLTextAreaElement>(null)
  const typing = useRef(false)
  const wasEditing = useRef(editing)
  const { schedule, flush } = useDebouncedSave<string>((text) => {
    if (text.trim() || (row?.fields && Object.keys(row.fields).length)) store.put<AnswerState>('answers', refKey, { text })
    else store.remove('answers', refKey)
    setStatus('lagret')
  })

  const change = (text: string) => {
    setDraft(text)
    setStatus('lagrer')
    schedule(text)
  }

  // Tekst fra en annen fane eller online lagring vises når du ikke skriver.
  useEffect(() => {
    if (!typing.current) setDraft(saved)
  }, [saved])

  // Fokuser bare når du selv åpner svaret for redigering, ikke når siden lastes.
  useEffect(() => {
    if (editing && !wasEditing.current) {
      requestAnimationFrame(() => {
        const el = area.current
        if (!el) return
        el.focus()
        el.setSelectionRange(el.value.length, el.value.length)
      })
    }
    if (!editing) flush()
    wasEditing.current = editing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  // Feltet vokser med teksten, så hele svaret er synlig mens du skriver.
  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight + 2, 120)}px`
  }, [draft, editing])

  if (editing) {
    return (
      <div className="my-answer my-answer-edit">
        <textarea
          ref={area}
          className="my-answer-input"
          value={draft}
          onChange={(e) => change(e.target.value)}
          onFocus={() => {
            typing.current = true
            onEdit()
          }}
          onBlur={() => {
            typing.current = false
            flush()
          }}
          onKeyDown={(e) => {
            if (onDone && (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey)))) {
              e.preventDefault()
              onDone()
            }
          }}
          placeholder={placeholder ?? 'Skriv svaret ditt her. $formler$ og ```kode``` vises pent ved siden av fasiten.'}
          spellCheck={false}
          aria-label="Ditt svar"
        />
        <div className="my-answer-bar">
          <span className="my-answer-status">{status === 'lagrer' ? 'Lagrer …' : status === 'lagret' ? 'Lagret' : ''}</span>
          <span style={{ flex: 1 }} />
          <LatexButton value={draft} onChange={change} className="my-answer-btn" />
          {onDone && (
            <button type="button" className="my-answer-btn" onClick={onDone} title="Esc eller ⌘/Ctrl+Enter">
              Ferdig
            </button>
          )}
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
        <button type="button" className="my-answer-btn" onClick={onEdit}>
          Rediger
        </button>
      </div>
      <div
        className="my-answer-text"
        title="Dobbeltklikk for å redigere"
        onDoubleClick={() => {
          window.getSelection()?.removeAllRanges()
          onEdit()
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

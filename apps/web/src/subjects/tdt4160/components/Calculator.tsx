// Kalkulatoren nede til høyre, som Raycast: skriv et uttrykk og se svaret mens du skriver (regnemotoren er lib/calc.ts).
// Hentes fram og lukkes med «=» (ikke når du skriver i et annet felt), eller med knappen i hjørnet.
// Enter kopierer svaret og legger uttrykket i historikken, ↑/↓ blar i den, Esc lukker (også når fokus er utenfor).
// Lagres som ui:kalk (åpen) og ui:kalk-historikk.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { copyText, engineering, evaluate, plain, powerOfTwo, pretty, radixes, sciParts, type Base } from '../lib/calc'
import { store } from '../lib/store'

type Entry = { expr: string; value: number; base?: Base }
const MAX_HISTORY = 20

const examples = ['2800000*1.5 / (18*10^9)', '1 / 2.5GHz', 'log2(64KiB)', '0x1F << 2', '255 i bin']

export function Calculator() {
  const hydrated = useHydrated()
  const [open, setOpen] = store.useStored<boolean>('ui:kalk', false)
  const [history, setHistory] = store.useStored<Entry[]>('ui:kalk-historikk', [])
  const [expr, setExpr] = useState('')
  const [copied, setCopied] = useState<string | null>(null)
  const [help, setHelp] = useState(false)
  const [cursor, setCursor] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const shown = hydrated && open

  const ans = history[0]?.value
  const result = useMemo(() => (expr.trim() ? evaluate(expr, ans) : undefined), [expr, ans])

  // «=» slår kalkulatoren av og på: hvor som helst på siden (når man ikke skriver i et annet felt) og i selve feltet.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '=' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
      const t = e.target
      const inCalc = t === input.current
      if (!inCalc && t instanceof HTMLElement && (t.isContentEditable || t.closest('input, textarea, select, [role="textbox"]'))) return
      e.preventDefault()
      if (shown) {
        setHelp(false)
        setOpen(false)
      } else {
        setOpen(true)
        requestAnimationFrame(() => input.current?.focus())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown, setOpen])

  useEffect(() => {
    if (shown) input.current?.focus()
  }, [shown])

  // Esc lukker også når fokus er et annet sted på siden, så lenge man ikke skriver i et annet felt eller har en dialog oppe.
  useEffect(() => {
    if (!shown) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const t = e.target
      if (t instanceof HTMLElement && t !== input.current && (t.isContentEditable || t.closest('input, textarea, select, [role="textbox"], dialog, [role="dialog"]'))) return
      e.preventDefault()
      setHelp(false)
      setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown, setOpen])

  const copy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(id)
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1200)
    })
  }

  const commit = () => {
    if (!result?.ok) return
    copy(copyText(result.value, result.base), 'main')
    if (history[0]?.expr !== expr.trim()) setHistory([{ expr: expr.trim(), value: result.value, base: result.base }, ...history].slice(0, MAX_HISTORY))
    setCursor(-1)
    input.current?.select()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commit()
    } else if (e.key === 'Escape' && help) {
      e.preventDefault()
      setHelp(false)
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && history.length) {
      e.preventDefault()
      const next = Math.max(-1, Math.min(history.length - 1, cursor + (e.key === 'ArrowUp' ? 1 : -1)))
      setCursor(next)
      setExpr(next === -1 ? '' : history[next].expr)
    }
  }

  if (!shown) {
    return (
      <button type="button" className="calc-fab" onClick={() => setOpen(true)} aria-label="Åpne kalkulatoren (=)" title="Kalkulator (trykk =)">
        <CalcGlyph />
        <span className="calc-fab-label">Kalkulator</span>
        <kbd>=</kbd>
      </button>
    )
  }

  const value = result?.ok ? result.value : undefined
  const base = result?.ok ? result.base : undefined
  const r = value !== undefined ? radixes(value) : undefined
  const eng = value !== undefined ? engineering(value) : undefined
  const pow = value !== undefined ? powerOfTwo(value) : undefined
  const decText = value !== undefined ? plain(value) : ''
  const sci = value !== undefined && !(base && base !== 'dec') ? sciParts(value) : undefined
  const mainText = value === undefined ? '' : base && base !== 'dec' && r ? r[base] : pretty(value)

  const chips: { id: string; label: string; text: string; copyAs: string; on?: boolean }[] = []
  if (value !== undefined) {
    if (base && base !== 'dec') chips.push({ id: 'dec', label: 'dec', text: pretty(value), copyAs: decText })
    else if (mainText.replace(/ /g, '') !== decText) chips.push({ id: 'dec', label: 'dec', text: decText, copyAs: decText })
    if (eng) chips.push({ id: 'eng', label: 'prefiks', text: eng, copyAs: eng.replace(' ', '') })
    if (r) {
      for (const b of ['hex', 'bin'] as const)
        if (b !== base) chips.push({ id: b, label: r.note ? `${b} (32-bit)` : b, text: r[b], copyAs: r[b].replace(/_/g, '') })
      if (pow) chips.push({ id: 'pow', label: 'potens', text: pow, copyAs: pow })
    }
  }

  return (
    <section className="calc" aria-label="Kalkulator">
      <div className="calc-head">
        <CalcGlyph />
        <span className="calc-title">Kalkulator</span>
        <button type="button" className="calc-icon-btn" aria-pressed={help} onClick={() => setHelp(!help)} title="Hva kan jeg skrive?">
          ?
        </button>
        <button type="button" className="calc-icon-btn" onClick={() => setOpen(false)} aria-label="Lukk kalkulatoren" title="Lukk (Esc)">
          ×
        </button>
      </div>

      <div className="calc-field">
        <input
          ref={input}
          value={expr}
          onChange={(e) => {
            setExpr(e.target.value)
            setCursor(-1)
            setCopied(null)
          }}
          onKeyDown={onKeyDown}
          placeholder={examples[0]}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Uttrykk"
          aria-describedby="calc-answer"
        />
      </div>

      <div className="calc-out" id="calc-answer" aria-live="polite">
        {value !== undefined ? (
          <button type="button" className="calc-answer" onClick={commit} title="Kopier (Enter)">
            <span className="calc-eq">=</span>
            <span className="calc-num">
              {sci ? (
                <>
                  {sci.mant} × 10<sup>{String(sci.exp).replace('-', '−')}</sup>
                </>
              ) : (
                mainText
              )}
            </span>
            <span className="calc-copied">{copied === 'main' ? 'Kopiert ✓' : 'Enter kopierer'}</span>
          </button>
        ) : (
          <p className="calc-idle">{result && !result.ok ? result.error : 'Skriv et uttrykk'}</p>
        )}
        {chips.length > 0 && (
          <div className="calc-chips">
            {chips.map((c) => (
              <button key={c.id} type="button" className="calc-chip" onClick={() => copy(c.copyAs, c.id)} title={`Kopier ${c.copyAs}`}>
                <span className="calc-chip-label">{copied === c.id ? 'kopiert' : c.label}</span>
                <span className="calc-chip-val">{c.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {help ? (
        <div className="calc-help">
          <dl>
            <dt>Tall</dt>
            <dd><code>1,5</code> <code>2e9</code> <code>0x1F</code> <code>0b1010</code></dd>
            <dt>Prefiks</dt>
            <dd><code>2ns</code> <code>3GHz</code> <code>4KiB</code> <code>64k</code></dd>
            <dt>Regning</dt>
            <dd><code>^</code> <code>mod</code> <code>!</code> <code>2pi</code> <code>3(4+1)</code></dd>
            <dt>Bitvis</dt>
            <dd><code>&amp;</code> <code>|</code> <code>xor</code> <code>~</code> <code>&lt;&lt;</code> <code>&gt;&gt;</code></dd>
            <dt>Funksjoner</dt>
            <dd><code>log2</code> <code>ln</code> <code>log</code> <code>sqrt</code> <code>floor</code> <code>ceil</code> <code>min</code> <code>max</code></dd>
            <dt>Gjør om</dt>
            <dd><code>255 i hex</code> <code>0x40 i bin</code></dd>
            <dt>Forrige</dt>
            <dd><code>ans</code> og ↑ ↓</dd>
          </dl>
        </div>
      ) : history.length > 0 ? (
        <ul className="calc-history" aria-label="Tidligere">
          {history.slice(0, 6).map((h, i) => (
            <li key={`${i}-${h.expr}`}>
              <button
                type="button"
                onClick={() => {
                  setExpr(h.expr)
                  setCursor(i)
                  input.current?.focus()
                }}
              >
                <span className="calc-h-expr">{h.expr}</span>
                <span className="calc-h-val">{copyText(h.value, h.base)}</span>
              </button>
            </li>
          ))}
          <li className="calc-h-clear">
            <button type="button" onClick={() => setHistory([])}>
              Tøm historikk
            </button>
          </li>
        </ul>
      ) : (
        <ul className="calc-history calc-examples" aria-label="Eksempler">
          {examples.slice(1).map((ex) => (
            <li key={ex}>
              <button
                type="button"
                onClick={() => {
                  setExpr(ex)
                  input.current?.focus()
                }}
              >
                <span className="calc-h-expr">{ex}</span>
                <span className="calc-h-val">prøv</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="calc-foot">
        <kbd>↵</kbd> kopier <kbd>↑</kbd> forrige <kbd>=</kbd> / <kbd>esc</kbd> lukk
      </p>
    </section>
  )
}

function CalcGlyph() {
  return (
    <svg className="calc-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M8 7.5h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 15v2" />
    </svg>
  )
}

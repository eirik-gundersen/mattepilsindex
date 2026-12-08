// Kode, editor og kjøring for TDT4110. Python kjøres i nettleseren (lib/python.ts).
import { useEffect, useRef, useState } from 'react'
import { Md } from '#/shared/components/Md'
import type { Trace } from '#/subjects/tdt4110/data/types'
import { normalizeOutput, runPython, warmUp, type Phase, type RunResult } from '#/subjects/tdt4110/lib/python'
import { store, type TraceState } from '#/subjects/tdt4110/lib/store'

/** Kode som vises, med linjenumre. */
export function CodeBlock({ code }: { code: string }) {
  const lines = code.split('\n')
  return (
    <pre className="code" aria-label="Python-kode">
      {lines.map((l, i) => (
        <span key={i} className="code-line">
          <span className="code-ln" aria-hidden="true">
            {i + 1}
          </span>
          {l || ' '}
          {'\n'}
        </span>
      ))}
    </pre>
  )
}

/** Tekstfelt for kode: Tab gir fire mellomrom, Enter beholder innrykket, og Ctrl/Cmd+Enter kjører. */
export function CodeEditor({ value, onChange, onRun, rows = 10, label }: { value: string; onChange: (v: string) => void; onRun?: () => void; rows?: number; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => warmUp(), [])
  const insert = (text: string, back = 0) => {
    const el = ref.current
    if (!el) return
    const { selectionStart: a, selectionEnd: b } = el
    const next = value.slice(0, a - back) + text + value.slice(b)
    onChange(next)
    requestAnimationFrame(() => el.setSelectionRange(a - back + text.length, a - back + text.length))
  }
  return (
    <textarea
      ref={ref}
      className="editor"
      aria-label={label}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      rows={Math.max(rows, value.split('\n').length + 1)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        const el = e.currentTarget
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault()
          onRun?.()
        } else if (e.key === 'Tab' && !e.shiftKey && el.selectionStart === el.selectionEnd) {
          e.preventDefault()
          insert('    ')
        } else if (e.key === 'Backspace' && el.selectionStart === el.selectionEnd) {
          const before = value.slice(value.lastIndexOf('\n', el.selectionStart - 1) + 1, el.selectionStart)
          if (before.length > 0 && before.length % 4 === 0 && /^ +$/.test(before)) {
            e.preventDefault()
            insert('', 4)
          }
        } else if (e.key === 'Enter' && !e.shiftKey) {
          const start = value.lastIndexOf('\n', el.selectionStart - 1) + 1
          const line = value.slice(start, el.selectionStart)
          const indent = line.match(/^ */)![0] + (/:\s*$/.test(line) ? '    ' : '')
          if (indent) {
            e.preventDefault()
            insert('\n' + indent)
          }
        }
      }}
    />
  )
}

/** Resultatet av en kjøring: utskrift, feil og plott. */
export function Output({ result, phase }: { result: RunResult | null; phase: Phase | null }) {
  if (phase) return <div className="output output-wait">{phase === 'laster' ? 'Laster Python (første gang tar det noen sekunder) …' : 'Kjører …'}</div>
  if (!result) return null
  const out = normalizeOutput(result.out)
  return (
    <div className="output" role="status">
      {out && <pre className="output-text">{out}</pre>}
      {result.error && <pre className="output-error">{result.error}</pre>}
      {!out && !result.error && result.figures.length === 0 && <p className="output-empty">Ingen utskrift.</p>}
      {result.figures.map((f, i) => (
        <img key={i} className="output-fig" src={`data:image/png;base64,${f}`} alt={`Plott ${i + 1}`} />
      ))}
    </div>
  )
}

/** Kjør Python med fase og resultat som tilstand. */
export function useRunner() {
  const [phase, setPhase] = useState<Phase | null>(null)
  const [result, setResult] = useState<RunResult | null>(null)
  const run = async (code: string) => {
    setResult(null)
    const r = await runPython(code, setPhase)
    setPhase(null)
    setResult(r)
    return r
  }
  return { phase, result, run, busy: phase !== null, clear: () => setResult(null) }
}

/** «Hva skriver koden ut?»: skriv svaret, sjekk mot fasiten, og kjør koden hvis du vil se selv. */
export function TraceCard({ storeKey, trace, title }: { storeKey: string; trace: Trace; title?: string }) {
  const saved = store.useRow<TraceState>('traces', storeKey)
  const [answer, setAnswer] = useState('')
  const [shown, setShown] = useState(false)
  const runner = useRunner()
  const correct = normalizeOutput(answer) === normalizeOutput(trace.out)
  const check = () => {
    setShown(true)
    store.put<TraceState>('traces', storeKey, { answer, correct })
    store.log('trace', { ref: storeKey, v: correct })
  }
  return (
    <article className="card trace" id={storeKey}>
      <header className="trace-head">
        <span className="kicker">{title ?? 'Hva skriver koden ut?'}</span>
        {saved && <span className={`pill ${saved.correct ? 'pill-ok' : 'pill-bad'}`}>{saved.correct ? 'Riktig sist' : 'Feil sist'}</span>}
      </header>
      <CodeBlock code={trace.code} />
      <label className="field-label" htmlFor={`svar-${storeKey}`}>
        Utskriften. Stopper koden med en feil, skriver du navnet på feilen på siste linje.
      </label>
      <textarea
        id={`svar-${storeKey}`}
        className="answer"
        spellCheck={false}
        rows={Math.max(2, trace.out.split('\n').length)}
        value={answer}
        onChange={(e) => {
          setAnswer(e.target.value)
          setShown(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            check()
          }
        }}
      />
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={check}>
          Sjekk
        </button>
        <button type="button" className="btn" onClick={() => setShown(true)}>
          Vis fasit
        </button>
        <button type="button" className="btn" disabled={runner.busy} onClick={() => runner.run(trace.code)}>
          Kjør koden
        </button>
      </div>
      {shown && (
        <div className={`verdict ${answer && correct ? 'verdict-ok' : answer ? 'verdict-bad' : ''}`}>
          {answer ? <p className="verdict-title">{correct ? 'Riktig.' : 'Ikke helt.'}</p> : null}
          <p className="field-label">Fasit</p>
          <pre className="output-text">{trace.out}</pre>
          <Md className="md">{trace.why}</Md>
        </div>
      )}
      <Output result={runner.result} phase={runner.phase} />
    </article>
  )
}

/** Kjør koden og testene til en oppgave. Testresultatene skrives ut som én linje JSON etter en markør. */
const MARK = '@@tester@@'
export function testHarness(code: string, tests: string[]) {
  return `import json as __json
__res = []
__g = {'__name__': '__main__'}
try:
    exec(${JSON.stringify(code)}, __g)
    __ok = True
except Exception as __e:
    import traceback as __tb
    print(''.join(__tb.format_exception_only(type(__e), __e)).strip())
    __ok = False
for __t in ${JSON.stringify(tests)}:
    if not __ok:
        __res.append('koden din stoppet før testene')
        continue
    try:
        exec(__t, dict(__g))
        __res.append(None)
    except AssertionError as __e:
        __res.append(str(__e) or 'testen feilet')
    except Exception as __e:
        __res.append(type(__e).__name__ + ': ' + str(__e))
print(${JSON.stringify(MARK)} + __json.dumps(__res))
`
}

export function parseTests(r: RunResult): { out: string; results: (string | null)[] | null } {
  const i = r.out.lastIndexOf(MARK)
  if (i < 0) return { out: r.out, results: null }
  const line = r.out.slice(i + MARK.length).split('\n')[0]
  try {
    return { out: r.out.slice(0, i), results: JSON.parse(line) }
  } catch {
    return { out: r.out, results: null }
  }
}


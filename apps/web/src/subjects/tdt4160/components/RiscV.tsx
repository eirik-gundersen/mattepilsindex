import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { riscvExample } from '../data/riscv-example'
import { registerNames } from '../lib/riscv/isa'
import { hex } from '../lib/riscv/model'
import type { RunnerMessage } from '../lib/riscv/worker'
import { store } from '../lib/store'
import { Win } from './ui'

export function RiscV() {
  const [source, setSource] = store.useStored('ui:riscv-source', riscvExample)
  const [response, setResponse] = useState<RunnerMessage | null>(null)
  const [running, setRunning] = useState(false)
  const worker = useRef<Worker | null>(null)
  const leaveEditor = useRef(false)

  useEffect(() => () => worker.current?.terminate(), [])

  function run() {
    if (worker.current) return
    const unavailable = () => setResponse({ kind: 'error', message: 'Kunne ikke starte simulatoren.', line: null })
    try {
      const runner = new Worker(new URL('../lib/riscv/worker.ts', import.meta.url), { type: 'module' })
      worker.current = runner
      setRunning(true)
      setResponse(null)

      const finish = () => {
        runner.terminate()
        worker.current = null
        setRunning(false)
      }
      runner.onmessage = (event: MessageEvent<RunnerMessage>) => {
        setResponse(event.data)
        finish()
      }
      runner.onerror = () => {
        unavailable()
        finish()
      }
      runner.postMessage(source)
    } catch {
      worker.current?.terminate()
      worker.current = null
      setRunning(false)
      unavailable()
    }
  }

  function handleEditorKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      run()
    }
    if (event.key === 'Escape') {
      leaveEditor.current = true
      return
    }
    const tabLeaves = leaveEditor.current
    leaveEditor.current = false
    if (event.key === 'Tab' && !(tabLeaves || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      const editor = event.currentTarget
      editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end')
      setSource(editor.value)
    }
  }

  const result = response?.kind === 'result' ? response.result : null
  const error = response?.kind === 'error' ? response : response?.error

  return (
    <>
      <Win title="Kjør RISC-V-kode" icon="computer" as="h1">
        <div className="stack">
          <label htmlFor="riscv-source">Assemblerkode (RV32IM)</label>
          <textarea
            id="riscv-source"
            className="sunken riscv-editor"
            value={source}
            onChange={(event) => setSource(event.target.value)}
            onKeyDown={handleEditorKey}
            onBlur={() => { leaveEditor.current = false }}
            aria-describedby="riscv-keys"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            rows={16}
          />
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={run} disabled={running}>Kjør</button>
            <small id="riscv-keys">Ctrl/⌘ + Enter kjører. Esc, så Tab flytter fokus.</small>
          </div>
        </div>
      </Win>
      <Win title="Konsoll">
        <div className="stack" aria-busy={running}>
          <pre className="sunken riscv-output" aria-label="Konsollutskrift" aria-live="polite">{result?.output}</pre>
          <div role="status">
            {running && 'Kjører …'}
            {result && (
              <div className="row">
                {result.exitCode !== null && <span>Sluttkode {result.exitCode}</span>}
                <span>{result.steps} steg</span>
              </div>
            )}
          </div>
          {error && <p role="alert">{error.line !== null && <strong>Linje {error.line}. </strong>}{error.message}</p>}
        </div>
      </Win>
      {result && (
        <Win title="Registre">
          <div className="sunken riscv-registers" tabIndex={0} role="region" aria-label="Registerverdier">
            <table>
              <thead><tr><th scope="col">Register</th><th scope="col">ABI</th><th scope="col">Hex</th><th scope="col">Desimal</th></tr></thead>
              <tbody>
                {result.registers.map((value, index) => (
                  <tr key={index}>
                    <th scope="row">x{index}</th><td>{registerNames[index]}</td><td>{hex(value)}</td><td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Win>
      )}
    </>
  )
}

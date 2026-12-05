import { Annotation, Transaction } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { useCallback, useEffect, useRef, useState } from 'react'
import { riscvExample } from '../data/riscv-example'
import { markRuntimeError, riscvEditorExtensions } from '../lib/riscv/editor'
import { registerNames } from '../lib/riscv/isa'
import { hex } from '../lib/riscv/model'
import type { RunnerMessage } from '../lib/riscv/worker'
import { store } from '../lib/store'
import { Win } from './ui'

const fromStore = Annotation.define<boolean>()

export function RiscV() {
  const [source, setSource] = store.useStored('ui:riscv-source', riscvExample)
  const [response, setResponse] = useState<RunnerMessage | null>(null)
  const [running, setRunning] = useState(false)
  const worker = useRef<Worker | null>(null)
  const editorHost = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView>(null)
  const initialSource = useRef(source)
  const revision = useRef(0)

  const run = useCallback((view: EditorView) => {
    if (worker.current) return
    const runRevision = revision.current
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
        const error = event.data.kind === 'result' ? event.data.error : null
        if (error && error.line !== null && revision.current === runRevision) {
          markRuntimeError(view, { line: error.line, message: error.message })
        }
        finish()
      }
      runner.onerror = () => {
        unavailable()
        finish()
      }
      runner.postMessage(view.state.doc.toString())
    } catch {
      worker.current?.terminate()
      worker.current = null
      setRunning(false)
      unavailable()
    }
  }, [])

  useEffect(() => {
    const view = new EditorView({
      parent: editorHost.current!,
      doc: initialSource.current,
      extensions: [
        ...riscvEditorExtensions(run),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return
          revision.current++
          if (!update.transactions.some((tr) => tr.annotation(fromStore))) {
            setSource(update.state.doc.toString())
          }
        }),
      ],
    })
    editor.current = view
    return () => {
      worker.current?.terminate()
      worker.current = null
      editor.current = null
      view.destroy()
    }
  }, [run, setSource])

  useEffect(() => {
    const view = editor.current
    if (!view) return
    const doc = view.state.toText(source)
    if (!doc.eq(view.state.doc)) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: doc },
        annotations: [fromStore.of(true), Transaction.addToHistory.of(false)],
      })
    }
  }, [source])

  const result = response?.kind === 'result' ? response.result : null
  const error = response?.kind === 'error' ? response : response?.error

  return (
    <>
      <Win title="Kjør RISC-V-kode" icon="computer" as="h1">
        <div className="stack">
          <div id="riscv-label">Assemblerkode (RV32IM)</div>
          <div ref={editorHost} className="riscv-editor" />
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => editor.current && run(editor.current)} disabled={running}>Kjør</button>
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

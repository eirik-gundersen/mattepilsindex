// Sandkasse: kjør vilkårlig Python (med numpy og matplotlib) i nettleseren. Koden ligger i ui:sandkasse.
// Markdown-versjonen står i src/subjects/tdt4110/context.ts (stien '/kode').
import { createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { CodeEditor, Output, useRunner } from '#/subjects/tdt4110/components/Code'
import { store } from '#/subjects/tdt4110/lib/store'

export const Route = createFileRoute('/tdt4110/kode')({
  head: () => ({ meta: [{ title: 'Kjør Python · TDT4110' }] }),
  component: Sandbox,
})

const EXAMPLE = `import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 2 * np.pi, 100)
plt.plot(x, np.sin(x), label='sin')
plt.plot(x, np.cos(x), 'r--', label='cos')
plt.legend()
plt.show()

print(0.1 + 0.2 == 0.3)
`

function Sandbox() {
  const hydrated = useHydrated()
  const [saved, setCode] = store.useStored('ui:sandkasse', EXAMPLE)
  const code = hydrated ? saved : EXAMPLE
  const runner = useRunner()
  return (
    <main className="wrap page">
      <p className="kicker">Python 3.12 i nettleseren</p>
      <h1 className="h1 mt-1">Kjør Python</h1>
      <p className="lead">Lim inn kode fra et eksamenssett eller et løsningsforslag og se hva som skjer. numpy og matplotlib lastes når koden importerer dem. Filer du skriver, finnes til du laster siden på nytt.</p>
      <div className="mt-6">
        <CodeEditor label="Python-kode" value={code} onChange={setCode} onRun={() => runner.run(code)} rows={14} />
      </div>
      <div className="row">
        <button type="button" className="btn btn-primary" disabled={runner.busy} onClick={() => runner.run(code)}>
          Kjør
        </button>
        <button type="button" className="btn" onClick={() => setCode('')}>
          Tøm
        </button>
        <button type="button" className="btn" onClick={() => setCode(EXAMPLE)}>
          Eksempel
        </button>
      </div>
      <p className="field-label">Ctrl/Cmd + Enter kjører. input() virker ikke her.</p>
      <Output result={runner.result} phase={runner.phase} />
    </main>
  )
}

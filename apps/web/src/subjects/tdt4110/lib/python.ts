// Kjører Python i nettleseren med Pyodide (CPython kompilert til WebAssembly), i en Web Worker så en evig løkke
// ikke låser siden. Pyodide og pakkene (numpy, matplotlib) lastes fra jsDelivr første gang noen trykker «Kjør».
// Hver kjøring får et nytt, tomt navnerom, og filer den skriver, ligger i Pyodides minne til siden lastes på nytt.

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/'
/** Så lenge koden får kjøre før workeren stoppes (lasting av Pyodide og pakker telles ikke). */
const TIMEOUT_MS = 8000

export type RunResult = {
  /** Det som er skrevet ut (stdout og stderr i rekkefølge). */
  out: string
  /** Feilen koden stoppet med, som Python skriver den (bare siste del av traceback), eller null. */
  error: string | null
  /** Plott fra matplotlib som PNG i base64, ett per figur. */
  figures: string[]
}

const workerSource = `
importScripts('${PYODIDE}pyodide.js')
let ready = (async () => {
  const py = await loadPyodide({ indexURL: '${PYODIDE}' })
  py.runPython('import os; os.environ["MPLBACKEND"] = "Agg"')
  return py
})()
self.onmessage = async (ev) => {
  const { id, code } = ev.data
  const py = await ready
  let out = ''
  py.setStdout({ batched: () => {} })
  py.setStderr({ batched: () => {} })
  try { await py.loadPackagesFromImports(code) } catch (e) {}
  // plt.show() gjør ingenting her: figurene hentes etter kjøringen. Importen bygger fontcachen uten å skrive den ut.
  if (py.loadedPackages.matplotlib) py.runPython('import matplotlib.pyplot as _plt; _plt.show = lambda *a, **k: None; del _plt')
  py.setStdout({ batched: (s) => { out += s + '\\n' } })
  py.setStderr({ batched: (s) => { out += s + '\\n' } })
  self.postMessage({ id, started: true })
  const ns = py.globals.get('dict')()
  let error = null
  let figures = []
  try {
    py.runPython(code, { globals: ns, filename: '<din kode>' })
  } catch (e) {
    const msg = String(e.message || e)
    const lines = msg.trim().split('\\n')
    const i = lines.findIndex((l) => l.includes('File "<din kode>"'))
    error = (i >= 0 ? lines.slice(i) : lines.slice(-1)).join('\\n')
  }
  try {
    if (py.runPython('"matplotlib.pyplot" in __import__("sys").modules')) {
      figures = py.runPython(\`
import io, base64, matplotlib.pyplot as plt
_figs = []
for _n in plt.get_fignums():
    _b = io.BytesIO()
    plt.figure(_n).savefig(_b, format="png", dpi=90, bbox_inches="tight")
    _figs.append(base64.b64encode(_b.getvalue()).decode())
plt.close("all")
_figs\`).toJs()
    }
  } catch (e) {}
  ns.destroy()
  self.postMessage({ id, done: true, out, error, figures })
}
`

let worker: Worker | null = null
let seq = 0

function getWorker() {
  if (!worker) worker = new Worker(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })))
  return worker
}

/** Last Pyodide i bakgrunnen, f.eks. når en editor vises, så første «Kjør» går fortere. */
export function warmUp() {
  if (typeof window !== 'undefined') getWorker()
}

export type Phase = 'laster' | 'kjører'

export function runPython(code: string, onPhase?: (p: Phase) => void): Promise<RunResult> {
  const w = getWorker()
  const id = ++seq
  onPhase?.('laster')
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const finish = (r: RunResult) => {
      clearTimeout(timer)
      w.removeEventListener('message', onMessage)
      w.removeEventListener('error', onError)
      resolve(r)
    }
    const onMessage = (ev: MessageEvent) => {
      if (ev.data.id !== id) return
      if (ev.data.started) {
        onPhase?.('kjører')
        timer = setTimeout(() => {
          w.terminate()
          worker = null
          finish({ out: '', error: `Stoppet etter ${TIMEOUT_MS / 1000} sekunder. Har du en evig løkke?`, figures: [] })
        }, TIMEOUT_MS)
      } else if (ev.data.done) finish({ out: ev.data.out, error: ev.data.error, figures: ev.data.figures ?? [] })
    }
    const onError = () => {
      worker = null
      finish({ out: '', error: 'Fikk ikke lastet Python. Sjekk nettforbindelsen og prøv igjen.', figures: [] })
    }
    w.addEventListener('message', onMessage)
    w.addEventListener('error', onError)
    w.postMessage({ id, code })
  })
}

/** Utskrift slik «Hva skriver koden ut?» sammenligner den: uten mellomrom på slutten av linjene og tomme linjer til slutt. */
export function normalizeOutput(s: string) {
  return s.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n+$/, '').replace(/^\n+/, '')
}

/** Utskriften pluss navnet på feilen på siste linje, slik fasiten i «Hva skriver koden ut?» er skrevet. */
export function traceOutput(r: RunResult) {
  const name = r.error?.trim().split('\n').at(-1)?.match(/^(\w+(?:Error|Exception|Interrupt))/)?.[1]
  return normalizeOutput(r.out + (name ? `\n${name}` : ''))
}

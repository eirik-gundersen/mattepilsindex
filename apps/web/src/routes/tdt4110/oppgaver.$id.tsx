// Én «Skriv funksjon»-oppgave: editor, «Kjør», «Test» og løsningsforslag. Koden lagres i tasks/<id>.
// Markdown-versjonen står i src/subjects/tdt4110/context.ts (samme sti).
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useState } from 'react'
import { AskChatbot } from '#/shared/components/AskChatbot'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import { CodeBlock, CodeEditor, Output, parseTests, testHarness, useRunner } from '#/subjects/tdt4110/components/Code'
import { getTask, tasks } from '#/subjects/tdt4110/data/tasks'
import { getTopic } from '#/subjects/tdt4110/data/topics'
import { store, type TaskState } from '#/subjects/tdt4110/lib/store'

export const Route = createFileRoute('/tdt4110/oppgaver/$id')({
  loader: ({ params }) => {
    const task = getTask(params.id)
    if (!task) throw notFound()
    return task
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Oppgave'} · TDT4110` }] }),
  component: TaskPage,
})

function TaskPage() {
  const task = Route.useLoaderData()
  const hydrated = useHydrated()
  const row = store.useRow<TaskState>('tasks', task.id)
  const code = hydrated && row?.code !== undefined ? row.code : task.start
  const setCode = (v: string) => store.put<TaskState>('tasks', task.id, { code: v })
  const runner = useRunner()
  const [results, setResults] = useState<(string | null)[] | null>(null)
  const [showSolution, setShowSolution] = useState(false)
  const i = tasks.findIndex((t) => t.id === task.id)
  const next = tasks[i + 1]

  const test = async () => {
    setResults(null)
    const r = await runner.run(testHarness(code, task.tests))
    const { results } = parseTests(r)
    setResults(results)
    if (results) {
      const passed = results.every((x) => x === null)
      store.put<TaskState>('tasks', task.id, { code, passed })
      store.log('task', { ref: task.id, v: passed })
    }
  }
  const output = runner.result ? { ...runner.result, out: parseTests(runner.result).out } : null
  const passedCount = results?.filter((x) => x === null).length ?? 0

  return (
    <main className="wrap page">
      <p className="kicker">
        Skriv funksjon {i + 1} av {tasks.length} · {task.topics.map((id) => getTopic(id)?.title).join(' · ')}
      </p>
      <h1 className="h1 mt-1">{task.title}</h1>
      {row?.passed && <p className="row"><span className="pill pill-ok">Bestått</span></p>}

      <div className="card md mt-6">
        <Md>{task.q}</Md>
      </div>

      <h2 className="h2">Din kode</h2>
      <CodeEditor label={`Koden din til ${task.title}`} value={code} onChange={setCode} onRun={test} rows={12} />
      <div className="row">
        <button type="button" className="btn btn-primary" disabled={runner.busy} onClick={test}>
          Test
        </button>
        <button type="button" className="btn" disabled={runner.busy} onClick={() => { setResults(null); runner.run(code) }}>
          Kjør
        </button>
        <button type="button" className="btn" onClick={() => setShowSolution((s) => !s)}>
          {showSolution ? 'Skjul løsningsforslag' : 'Vis løsningsforslag'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (confirm('Slette koden din og starte på nytt?')) {
              setCode(task.start)
              setResults(null)
              runner.clear()
            }
          }}
        >
          Start på nytt
        </button>
        <AskChatbot className="btn" prompt="og gi meg et hint til denne oppgaven uten å gi meg hele løsningen" />
      </div>
      <p className="field-label">Ctrl/Cmd + Enter tester. Python kjører i nettleseren din.</p>

      {results && (
        <div className={`verdict ${passedCount === results.length ? 'verdict-ok' : 'verdict-bad'}`} role="status">
          <p className="verdict-title">
            {passedCount} av {results.length} tester gikk gjennom.
          </p>
          <ul className="md">
            {results.map((r, n) => (
              <li key={n}>{r === null ? `Test ${n + 1}: ok` : `Test ${n + 1}: ${r}`}</li>
            ))}
          </ul>
        </div>
      )}
      {!(results && output && !output.out.trim() && !output.error) && <Output result={output} phase={runner.phase} />}

      {showSolution && (
        <>
          <h2 className="h2">Løsningsforslag</h2>
          <CodeBlock code={task.solution} />
          {task.tips && (
            <div className="md">
              <Md>{task.tips}</Md>
            </div>
          )}
        </>
      )}

      <nav className="row mt-10" aria-label="Andre oppgaver">
        <Link to="/tdt4110/oppgaver" className="btn">
          Alle oppgaver
        </Link>
        {next && (
          <Link to="/tdt4110/oppgaver/$id" params={{ id: next.id }} className="btn" style={{ marginLeft: 'auto' }}>
            {next.title} →
          </Link>
        )}
      </nav>
    </main>
  )
}

// Alle tidligere eksamener med lenker til PDF-ene i emnets åpne repo, gruppert etter hvor like de er årets.
// Markdown-versjonen står i src/subjects/tdt4110/context.ts (stien '/eksamen').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { notInSyllabus } from '#/subjects/tdt4110/data/course'
import { REPO, examTitle, exams, relevanceInfo, type Exam } from '#/subjects/tdt4110/data/exams'
import { store, type ExamState } from '#/subjects/tdt4110/lib/store'

export const Route = createFileRoute('/tdt4110/eksamen')({
  head: () => ({ meta: [{ title: 'Eksamener · TDT4110' }] }),
  component: Exams,
})

function Exams() {
  const hydrated = useHydrated()
  const rows = store.useRows<ExamState>('exams')
  const done = new Set(hydrated ? rows.filter((r) => r.done).map((r) => r.id) : [])
  const groups = ([1, 2, 3] as const).map((rel) => ({ rel, list: exams.filter((e) => e.relevance === rel) }))
  return (
    <main className="wrap page">
      <p className="kicker">
        {done.size} av {exams.length} gjort
      </p>
      <h1 className="h1 mt-1">Tidligere eksamener</h1>
      <p className="lead">
        Alle settene med løsningsforslag, fra <a href={REPO}>emnets repo på git.ntnu.no</a>. Ta dem på tid uten å kjøre koden, og bruk <Link to="/tdt4110/kode">sandkassen</Link> etterpå for å sjekke det du er usikker på.
      </p>
      <div className="card mt-6 text-sm">
        <p className="font-semibold">Ikke pensum lenger</p>
        <ul className="md mt-1">
          {notInSyllabus.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      {groups.map(({ rel, list }) => (
        <section key={rel}>
          <h2 className="h2">{relevanceInfo[rel].name}</h2>
          <p className="muted text-sm mb-3">{relevanceInfo[rel].blurb}</p>
          <ul className="exam-list">
            {list.map((e) => (
              <ExamRow key={e.id} exam={e} done={done.has(e.id)} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}

function ExamRow({ exam, done }: { exam: Exam; done: boolean }) {
  return (
    <li className="card exam">
      <label className="exam-title">
        <input
          type="checkbox"
          className="check"
          checked={done}
          onChange={(ev) => {
            store.put<ExamState>('exams', exam.id, { done: ev.target.checked })
            store.log('exam', { ref: exam.id, v: ev.target.checked })
          }}
        />
        {examTitle(exam)}
      </label>
      <span className="exam-sets">
        {exam.sets.map((s, i) => (
          <span key={i} className="exam-set">
            {s.label && <span className="muted">{s.label}</span>}
            {s.q && <a href={s.q}>Oppgaver</a>}
            {s.lf && <a href={s.lf}>LF</a>}
            {s.notebook && <a href={s.notebook}>Notebook</a>}
          </span>
        ))}
      </span>
      {exam.note && <p className="exam-note">{exam.note}</p>}
    </li>
  )
}

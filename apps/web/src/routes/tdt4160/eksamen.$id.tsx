// Én eksamen med alle oppgavene, figurene som tekst og fasit. Markdown-versjonen står i src/subjects/tdt4160/context.ts (samme sti).
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { ProblemCard, SectionContext } from '#/subjects/tdt4160/components/Problem'
import { Progress, Win } from '#/subjects/tdt4160/components/ui'
import { examPoints, exams, getExam } from '#/subjects/tdt4160/data/exams'
import type { Exam } from '#/subjects/tdt4160/data/types'
import { relevanceInfo } from '#/subjects/tdt4160/lib/exams'
import { useLevels } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/eksamen/$id')({
  loader: ({ params }) => {
    const exam = getExam(params.id)
    if (!exam) throw notFound()
    return { title: `${exam.id.toUpperCase()} ${exam.title}` }
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Eksamen'} · TDT4160` }] }),
  component: Page,
})

function Page() {
  const exam = getExam(Route.useParams().id)
  return exam ? <ExamPage key={exam.id} exam={exam} /> : null
}

function ExamPage({ exam }: { exam: Exam }) {
  const hydrated = useHydrated()
  const levels = useLevels('problems')
  const all = exam.sections.flatMap((s) => s.problems)
  const known = hydrated ? all.filter((p) => levels[`${exam.id}:${p.id}`] === 2).length : 0
  const i = exams.indexOf(exam)
  const newer = exams[i - 1]
  const older = exams[i + 1]

  return (
    <>
      <Win
        title={`${exam.id.toUpperCase()}.EXE · ${exam.title}`}
        icon="floppy"
        as="h1"
        status={[relevanceInfo[exam.relevance].short, `${all.length} oppgaver`, examPoints(exam) ? `${examPoints(exam)} poeng` : 'poeng ikke oppgitt']}
      >
        <p className="lede">{exam.about}</p>
        <Progress done={known} total={all.length} label="Oppgaver du kan" />
        <div className="row">
          <a className="btn btn-sm" href={exam.links.questions} target="_blank" rel="noreferrer">
            Oppgaver (PDF, Canvas)
          </a>
          <a className="btn btn-sm" href={exam.links.solution} target="_blank" rel="noreferrer">
            Sensorveiledning (PDF, Canvas)
          </a>
          {exam.links.attachment && (
            <a className="btn btn-sm" href={exam.links.attachment} target="_blank" rel="noreferrer">
              Vedlegg
            </a>
          )}
        </div>
        <nav aria-label="Seksjoner" className="chips">
          {exam.sections.map((s) => (
            <a key={s.num} href={`#s-${s.num}`} className="chip">
              {s.num}. {s.title}
            </a>
          ))}
        </nav>
      </Win>

      {exam.sections.map((s) => (
        <Win key={s.num} id={`s-${s.num}`} title={`Oppgave ${s.num}: ${s.title}`} icon="chip">
          <SectionContext section={s} />
          {s.problems.map((p) => (
            <ProblemCard key={p.id} p={{ key: `${exam.id}:${p.id}`, exam, section: s, problem: p }} />
          ))}
        </Win>
      ))}

      <div className="prevnext">
        {newer ? (
          <Link to="/tdt4160/eksamen/$id" params={{ id: newer.id }} className="btn">
            ◄ {newer.id.toUpperCase()} {newer.title}
          </Link>
        ) : (
          <span />
        )}
        {older && (
          <Link to="/tdt4160/eksamen/$id" params={{ id: older.id }} className="btn">
            {older.id.toUpperCase()} {older.title} ►
          </Link>
        )}
      </div>
    </>
  )
}

// Ett tema: notater, kontrollspørsmål, formler og eksamensoppgavene i temaet.
// Markdown-versjonen står i src/subjects/tdt4160/context.ts (samme sti).
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import { useHydrated } from '#/shared/state/store'
import { Datapath } from '#/subjects/tdt4160/components/Datapath'
import { QuestionItem } from '#/subjects/tdt4160/components/Question'
import { Dot, Progress, Win } from '#/subjects/tdt4160/components/ui'
import { problemAnchor } from '#/subjects/tdt4160/data/exams'
import { lectureOf } from '#/subjects/tdt4160/data/lectures'
import { getTopic, topics } from '#/subjects/tdt4160/data/topics'
import { taskTypes } from '#/subjects/tdt4160/data/tasktypes'
import type { Topic } from '#/subjects/tdt4160/data/types'
import { problemsOfTopic, relevanceInfo } from '#/subjects/tdt4160/lib/exams'
import { questionKey, useLevels } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/tema/$id')({
  loader: ({ params }) => {
    const topic = getTopic(params.id)
    if (!topic) throw notFound()
    return { title: `T${topic.id} ${topic.title}` }
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Tema'} · TDT4160` }] }),
  component: Page,
})

function Page() {
  const topic = getTopic(Route.useParams().id)
  return topic ? <TopicPage key={topic.id} topic={topic} /> : null
}

function TopicPage({ topic }: { topic: Topic }) {
  const hydrated = useHydrated()
  const qLevels = useLevels('questions')
  const pLevels = useLevels('problems')
  const known = hydrated ? topic.questions.filter((q) => qLevels[questionKey(topic.id, q.id)] === 2).length : 0
  const refs = problemsOfTopic(topic.id)
  const types = taskTypes.filter((t) => t.topic === topic.id)
  const i = topics.indexOf(topic)
  const prev = topics[i - 1]
  const next = topics[i + 1]

  return (
    <>
      <Win title={`T${topic.id} ${topic.title}`} icon="folder" as="h1">
        <p className="lede">{topic.short}</p>
        <Progress done={known} total={topic.questions.length} label="Kontrollspørsmål du kan" />
        <nav className="chips" aria-label="Hopp til">
          {topic.id === '3' && <a href="#datasti" className="chip">Datasti</a>}
          <a href="#notater" className="chip">Notater</a>
          <a href="#sporsmal" className="chip">Spørsmål</a>
          {topic.formulas.length > 0 && <a href="#formler" className="chip">Formler</a>}
          <a href="#eksamensoppgaver" className="chip">Eksamensoppgaver</a>
        </nav>
        {types.length > 0 && (
          <div className="chips" aria-label="Oppgavetyper i temaet">
            {types.map((t) => (
              <Link key={t.id} to="/tdt4160" hash={`t-${t.id}`} className="chip">
                <span className="tier-badge" style={{ width: 18, height: 18, fontSize: '0.6875rem' }}>
                  {t.tier}
                </span>
                {t.title}
              </Link>
            ))}
          </div>
        )}
      </Win>

      {topic.id === '3' && (
        <Win title="Datastien i P&H figur 4.21" icon="chip" id="datasti" className="ux-anchor">
          <Datapath />
        </Win>
      )}

      <div className="cols">
        <div className="stack">
          <Win title="Notater" icon="notepad" id="notater" className="ux-anchor">
            <div className="sunken">
              <Md>{topic.notes}</Md>
            </div>
          </Win>
          <Win title={`Kontrollspørsmål (${topic.questions.length})`} icon="question" id="sporsmal" className="ux-anchor">
            <div className="sunken">
              {topic.questions.map((q, n) => (
                <QuestionItem key={q.id} topic={topic.id} q={q} n={n + 1} />
              ))}
            </div>
            <div className="row">
              <Link to="/tdt4160/ov" search={{ modus: 'flashkort', bunke: 'sporsmal', tema: topic.id }} className="btn">
                Øv som flashkort
              </Link>
            </div>
          </Win>
        </div>

        <div className="stack">
          {topic.formulas.length > 0 && (
            <Win title="Formler" icon="notepad" id="formler" className="ux-anchor">
              <div className="sunken stack" style={{ gap: 8 }}>
                {topic.formulas.map((f) => (
                  <div key={f.name} className="formula">
                    <span className="formula-name">{f.name}</span>
                    <Tex as="div">{`$$${f.tex}$$`}</Tex>
                  </div>
                ))}
              </div>
            </Win>
          )}
          <Win title="Eksamensoppgaver" icon="floppy" id="eksamensoppgaver" className="ux-anchor">
            {!refs.length && <p className="muted">Ingen ennå.</p>}
            {([1, 2, 3] as const).map((r) => {
              const list = refs.filter((p) => p.exam.relevance === r)
              if (!list.length) return null
              return (
                <div key={r} className="stack" style={{ gap: 4 }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>{relevanceInfo[r].name}</span>
                  <div className="chips">
                    {list.map((p) => (
                      <Link key={p.key} to="/tdt4160/eksamen/$id" params={{ id: p.exam.id }} hash={problemAnchor(p.problem.id)} className={`chip ${r > 1 ? 'stale' : ''}`}>
                        <Dot level={hydrated ? pLevels[p.key] : undefined} />
                        {p.exam.id.toUpperCase()} {p.problem.id}
                      </Link>
                    ))}
                  </div>
                </div>
              )
            })}
          </Win>
          {topic.pitfalls.length > 0 && (
            <Win title="Fallgruver" icon="question">
              <ul className="traps">
                {topic.pitfalls.map((p) => (
                  <li key={p}>
                    <Tex>{p}</Tex>
                  </li>
                ))}
              </ul>
            </Win>
          )}
          <Win title="Læringsutbytte" icon="star">
            {topic.goals.map((g) => (
              <div key={g.id}>
                <strong>
                  {g.id} {g.title}
                </strong>
                <ul style={{ paddingLeft: '1.1rem', fontSize: '0.875rem' }}>
                  {g.items.map((it) => (
                    <li key={it}>
                      <Tex>{it}</Tex>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Win>
          <Win title="Kilder" icon="notepad">
            <dl style={{ margin: 0, fontSize: '0.875rem', display: 'grid', gap: 6 }}>
              <Source label="Pensum" items={topic.chapters} />
              <Lectures items={topic.lectures} />
              <Source label="Øvinger" items={topic.exercises} />
              <Source label="Oppgaver i boka" items={topic.bookProblems} />
            </dl>
          </Win>
        </div>
      </div>

      <div className="prevnext">
        {prev ? (
          <Link to="/tdt4160/tema/$id" params={{ id: prev.id }} className="btn">
            ← T{prev.id} {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to="/tdt4160/tema/$id" params={{ id: next.id }} className="btn">
            T{next.id} {next.title} →
          </Link>
        )}
      </div>
    </>
  )
}

/** Forelesningene i temaet, med lenke til opptaket der det finnes. */
function Lectures({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <div>
      <dt style={{ fontWeight: 700 }}>Forelesninger</dt>
      <dd style={{ margin: 0 }}>
        {items.map((s, i) => {
          const l = lectureOf(s)
          return (
            <span key={s}>
              {i > 0 && ', '}
              {l ? (
                <Link to="/tdt4160/video/$id" params={{ id: l.id }} title="Se opptaket">
                  {s}
                </Link>
              ) : (
                s
              )}
            </span>
          )
        })}
      </dd>
    </div>
  )
}

function Source({ label, items }: { label: string; items: string[] }) {
  if (!items.length) return null
  return (
    <div>
      <dt style={{ fontWeight: 700 }}>{label}</dt>
      <dd style={{ margin: 0 }}>{items.join(', ')}</dd>
    </div>
  )
}

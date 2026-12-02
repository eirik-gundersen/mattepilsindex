// Forsiden: oppgavetypene rangert etter hvor ofte og hvor tungt de kommer på eksamen (som TTK4115),
// med hvordan eksamen er bygget opp. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/tdt4160/components/Icon'
import { Dot, Progress, Win } from '#/subjects/tdt4160/components/ui'
import { exams, problemAnchor, problems } from '#/subjects/tdt4160/data/exams'
import { taskTypes } from '#/subjects/tdt4160/data/tasktypes'
import { topicNames, topicIds } from '#/subjects/tdt4160/data/topics'
import { tierInfo, type Exam, type TaskType, type Tier } from '#/subjects/tdt4160/data/types'
import { usePageAnchor } from '#/subjects/tdt4160/lib/anchor'
import { drills } from '#/subjects/tdt4160/lib/drill'
import { knownOf, occurrences } from '#/subjects/tdt4160/lib/exams'
import { setTaskTypeDone, store, useLevels, type Level, type TaskTypeState } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/')({ component: Prioritert })

const news = [
  'Spørretime med faglærer 14. desember kl. 13:15 i F1 (ikke opptak)',
  'RISC-V Reference Card og ordlisten ligger ved eksamen',
  'Eksamenene fra og med høsten 2024 har samme pensum som i år',
  '«Forklar hvordan du kom frem til …» gir egne poeng: vis fremgangsmåten',
  'Øv på maskinkode til det går av seg selv: den kommer hver gang',
]

function openTaskType(anchor: string) {
  const details = document.getElementById(anchor)
  if (!(details instanceof HTMLDetailsElement)) return
  details.open = true
  details.scrollIntoView({ block: 'start' })
}

function Prioritert() {
  const hydrated = useHydrated()
  const anchor = usePageAnchor()
  const rows = store.useRows<TaskTypeState>('tasktypes')
  const levels = useLevels('problems')
  const [hideDone, setHideDone] = store.useStored<boolean>('ui:skjul-gjort', false)
  const done = new Set(hydrated ? rows.filter((r) => r.done).map((r) => r.id) : [])
  const next = taskTypes.find((t) => !done.has(t.id))
  const drill = next?.drill ?? 'koding'
  const reviewCount = hydrated ? problems.filter((p) => levels[p.key] === 0 || levels[p.key] === 1).length : 0
  const tiers = [1, 2, 3, 4] as Tier[]
  const recent = exams.filter((e) => e.relevance === 1)

  useEffect(() => {
    if (anchor.startsWith('t-')) openTaskType(anchor)
  }, [anchor, hydrated])

  return (
    <>
      <h1 className="sr-only">TDT4160 Datamaskiner</h1>
      <div className="ticker" aria-hidden="true">
        <span>{news.map((n) => `★ ${n} `).join('  ')}</span>
      </div>

      <Win title="Fortsett" icon="star">
        <div className="row">
          {next ? (
            <a
              href={`#t-${next.id}`}
              className="btn btn-primary"
              onClick={(event) => {
                if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
                openTaskType(`t-${next.id}`)
              }}
            >
              Neste: {next.title}
            </a>
          ) : (
            <span>Alle oppgavetyper er krysset av.</span>
          )}
          {reviewCount > 0 && (
            <Link to="/tdt4160/ov" search={{ modus: 'oppgaver', vurdering: 'repeter' }} className="btn">
              Repeter {reviewCount} {reviewCount === 1 ? 'oppgave' : 'oppgaver'}
            </Link>
          )}
          <Link to="/tdt4160/ov" search={{ modus: 'drill', type: drill }} className="btn">
            Drill: {drills[drill].title}
          </Link>
        </div>
      </Win>

      <div className="cols">
        <div className="stack">
          <Win title="Prioriterte oppgavetyper" icon="star">
            <p className="lede">Start øverst. Kryss av når du kan oppgavetypen.</p>
            <Progress done={done.size} total={taskTypes.length} label="Oppgavetyper gjort" />
            <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
              <input type="checkbox" checked={hydrated && hideDone} onChange={(e) => setHideDone(e.target.checked)} />
              Skjul avkryssede
            </label>
          </Win>

          {!taskTypes.length && <p className="empty">Oppgavetypene lastes inn …</p>}
          {tiers.map((tier) => {
            const list = taskTypes.filter((t) => t.tier === tier && (!hideDone || !done.has(t.id) || anchor === `t-${t.id}`))
            if (!list.length) return null
            return (
              <Win
                key={tier}
                title={`Nivå ${tier} · ${tierInfo[tier].name}`}
                icon={tier === 1 ? 'star' : 'chip'}
                dim={tier > 2}
                className="tier"
              >
                <p className="muted" style={{ fontSize: '0.875rem' }}>
                  {tierInfo[tier].blurb}
                </p>
                <div className="stack" style={{ gap: 6 }}>
                  {list.map((t) => (
                    <TaskTypeItem key={t.id} t={t} done={done.has(t.id)} hydrated={hydrated} levels={levels} />
                  ))}
                </div>
              </Win>
            )
          })}
        </div>

        <div className="stack">
          <Anatomy exams={recent} />
          <Win title="Snarveier" icon="computer">
            <ul className="icons">
              <li>
                <Link to="/tdt4160/ov" search={{ modus: 'drill', type: 'koding' }} className="icon-tile">
                  <Icon name="chip" large />
                  <span className="icon-name">Maskinkode-drill</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/ov" search={{ modus: 'drill', type: 'flyttall' }} className="icon-tile">
                  <Icon name="chip" large />
                  <span className="icon-name">Flyttall-drill</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/ov" search={{ modus: 'drill', type: 'cache' }} className="icon-tile">
                  <Icon name="chip" large />
                  <span className="icon-name">Cache-drill</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/ov" className="icon-tile">
                  <Icon name="joystick" large />
                  <span className="icon-name">Tilfeldig oppgave</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/flashkort" className="icon-tile">
                  <Icon name="cards" large />
                  <span className="icon-name">Flashkort</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/eksamen" className="icon-tile">
                  <Icon name="floppy" large />
                  <span className="icon-name">Alle eksamener</span>
                </Link>
              </li>
              <li>
                <Link to="/tdt4160/formelark" className="icon-tile">
                  <Icon name="notepad" large />
                  <span className="icon-name">Formelark</span>
                </Link>
              </li>
            </ul>
          </Win>
        </div>
      </div>
    </>
  )
}

function TaskTypeItem({ t, done, hydrated, levels }: { t: TaskType; done: boolean; hydrated: boolean; levels: Record<string, Level | undefined> }) {
  const refs = occurrences(t)
  const recent = refs.filter((r) => r.exam.relevance === 1)
  return (
    <details className="tt ux-anchor" id={`t-${t.id}`}>
      <summary>
        <span className="row" style={{ gap: 8, flexWrap: 'nowrap', minWidth: 0 }}>
          <span className="tt-title" style={done ? { textDecoration: 'line-through' } : undefined}>
            <Tex>{t.title}</Tex>
          </span>
        </span>
        <span className="tt-tags">
          {refs.length > 0 && <span className="tag">{hydrated ? knownOf(refs, levels) : 0}/{refs.length} kan</span>}
          {t.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </span>
        <span className="tt-task">
          <Tex>{t.task}</Tex>
        </span>
      </summary>
      <div className="tt-body">
        <div className="row">
          <label className="row" style={{ gap: 6, fontWeight: 700 }}>
            <input type="checkbox" checked={hydrated && done} disabled={!hydrated} onChange={(e) => setTaskTypeDone(t.id, e.target.checked)} />
            Kan denne
          </label>
        </div>
        <Md>{t.why}</Md>
        <div>
          <h3>Slik gjør du det</h3>
          <ol className="steps">
            {t.method.map((m, i) => (
              <li key={i}>
                <Md>{m}</Md>
              </li>
            ))}
          </ol>
        </div>
        {t.traps.length > 0 && (
          <div>
            <h3>Feller</h3>
            <ul className="traps">
              {t.traps.map((m) => (
                <li key={m}>
                  <Tex>{m}</Tex>
                </li>
              ))}
            </ul>
          </div>
        )}
        {refs.length > 0 && (
          <div>
            <h3>På eksamen</h3>
            <div className="chips">
              {refs.map((r) => (
                <Link key={r.key} to="/tdt4160/eksamen/$id" params={{ id: r.exam.id }} hash={problemAnchor(r.problem.id)} className={`chip ${r.exam.relevance > 1 ? 'stale' : ''}`}>
                  <Dot level={hydrated ? levels[r.key] : undefined} />
                  {r.exam.id.toUpperCase()} {r.problem.id}
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="row">
          {recent.length > 0 && (
            <Link to="/tdt4160/ov" search={{ modus: 'oppgaver', type: t.id }} className="btn btn-sm">
              Øv på disse ({refs.length})
            </Link>
          )}
          {t.drill && (
            <Link to="/tdt4160/ov" search={{ modus: 'drill', type: t.drill }} className="btn btn-sm">
              Start drill
            </Link>
          )}
          <Link to="/tdt4160/tema/$id" params={{ id: t.topic }} className="btn btn-sm">
            T{t.topic} {topicNames[t.topic]}
          </Link>
        </div>
      </div>
    </details>
  )
}

/** Hvordan de siste eksamenene fordeler poengene på temaene: én stolpe per eksamen. */
function Anatomy({ exams }: { exams: Exam[] }) {
  if (!exams.length) return null
  return (
    <Win title="Poeng per oppgave" icon="floppy">
      <p style={{ fontSize: '0.8125rem' }}>Samme pensum som nå. Fargene viser temaene.</p>
      <div className="stack" style={{ gap: 8 }}>
        {exams.map((e) => {
          const parts = e.sections.map((s) => ({
            s,
            pts: s.problems.reduce((n, p) => n + (p.points ?? 0), 0),
            topic: s.problems[0]?.topic,
          }))
          const total = parts.reduce((n, p) => n + p.pts, 0) || 1
          return (
            <Link key={e.id} to="/tdt4160/eksamen/$id" params={{ id: e.id }} className="anat" aria-label={`${e.id.toUpperCase()}: ${parts.map((p) => `${p.s.title} ${p.pts} poeng`).join(', ')}`}>
              <span className="anat-name">{e.id.toUpperCase()}</span>
              <span className="anat-bar">
                {parts.map((p) => (
                  <i key={p.s.num} className={`tc-${p.topic}`} style={{ flexGrow: p.pts }} title={`${p.s.num}. ${p.s.title}: ${p.pts} p`}>
                    {p.pts / total > 0.07 ? p.s.num : ''}
                  </i>
                ))}
              </span>
            </Link>
          )
        })}
      </div>
      <ul className="legend">
        {topicIds.map((id) => (
          <li key={id}>
            <i className={`tc-${id}`} /> T{id} {topicNames[id]}
          </li>
        ))}
      </ul>
    </Win>
  )
}

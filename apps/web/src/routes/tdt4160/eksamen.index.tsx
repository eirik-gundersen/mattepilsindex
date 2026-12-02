// Alle eksamenene, gruppert etter hvor relevante de er. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/eksamen').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/tdt4160/components/Icon'
import { Dot, Win } from '#/subjects/tdt4160/components/ui'
import { examPoints, exams } from '#/subjects/tdt4160/data/exams'
import { relevanceInfo } from '#/subjects/tdt4160/lib/exams'
import type { Relevance } from '#/subjects/tdt4160/data/types'
import { useLevels } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/eksamen/')({
  head: () => ({ meta: [{ title: 'Eksamener · TDT4160' }] }),
  component: Exams,
})

function Exams() {
  const hydrated = useHydrated()
  const levels = useLevels('problems')
  const groups = ([1, 2, 3] as Relevance[]).map((r) => ({ r, list: exams.filter((e) => e.relevance === r) })).filter((g) => g.list.length)

  return (
    <Win title="C:\EKSAMEN" icon="floppy" as="h1" status={[`${exams.length} eksamener`, `${exams.reduce((n, e) => n + e.sections.reduce((m, s) => m + s.problems.length, 0), 0)} oppgaver`]}>
      {!exams.length && <p className="empty">Eksamenene lastes inn …</p>}
      {groups.map(({ r, list }) => (
        <div key={r} className="stack" style={{ gap: 6 }}>
          <div>
            <h2 className="pixel" style={{ fontSize: '1.5rem', fontWeight: 400, lineHeight: 1.1 }}>
              {relevanceInfo[r].name}
            </h2>
            <p className="muted" style={{ fontSize: '0.875rem' }}>
              {relevanceInfo[r].blurb}
            </p>
          </div>
          <ul className="files sunken" style={{ padding: 0 }}>
            {list.map((e) => {
              const ps = e.sections.flatMap((s) => s.problems)
              const known = hydrated ? ps.filter((p) => levels[`${e.id}:${p.id}`] === 2).length : 0
              return (
                <li key={e.id}>
                  <Link to="/tdt4160/eksamen/$id" params={{ id: e.id }} className="file">
                    <Icon name="floppy" large />
                    <span className="file-main">
                      <span className="file-name">
                        {e.id.toUpperCase()} · {e.title}
                      </span>
                      <span className="file-sub muted">{e.about}</span>
                      <span className="pips" aria-hidden="true" style={{ marginTop: 4 }}>
                        {ps.map((p) => (
                          <Dot key={p.id} level={hydrated ? levels[`${e.id}:${p.id}`] : undefined} />
                        ))}
                      </span>
                    </span>
                    <span className="file-end">
                      <span className="pbar-label">
                        {known}/{ps.length} kan
                        {examPoints(e) ? ` · ${examPoints(e)} p` : ''}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </Win>
  )
}

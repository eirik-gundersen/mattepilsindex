// Temaene T1–T7 som mapper. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/tema').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { Icon } from '#/subjects/tdt4160/components/Icon'
import { Progress, Win } from '#/subjects/tdt4160/components/ui'
import { topics } from '#/subjects/tdt4160/data/topics'
import { knownOf, problemsOfTopic } from '#/subjects/tdt4160/lib/exams'
import { questionKey, useLevels } from '#/subjects/tdt4160/lib/store'

export const Route = createFileRoute('/tdt4160/tema/')({
  head: () => ({ meta: [{ title: 'Temaer · TDT4160' }] }),
  component: Topics,
})

function Topics() {
  const hydrated = useHydrated()
  const qLevels = useLevels('questions')
  const pLevels = useLevels('problems')

  return (
    <Win title="C:\TEMAER" icon="folder" as="h1" status={[`${topics.length} mapper`, 'Etter læringsutbyttet i emnet']}>
      {!topics.length && <p className="empty">Temaene lastes inn …</p>}
      <ul className="files sunken" style={{ padding: 0 }}>
        {topics.map((t) => {
          const qs = t.questions.map((q) => questionKey(t.id, q.id))
          const ps = problemsOfTopic(t.id, 1)
          return (
            <li key={t.id}>
              <Link to="/tdt4160/tema/$id" params={{ id: t.id }} className="file">
                <Icon name="folder" large />
                <span className="file-main">
                  <span className="file-name">
                    T{t.id} {t.title}
                  </span>
                  <span className="file-sub muted">{t.short}</span>
                </span>
                <span className="file-end" style={{ flexDirection: 'column', alignItems: 'stretch', width: '9rem', gap: 2 }}>
                  <Progress done={hydrated ? qs.filter((k) => qLevels[k] === 2).length : 0} total={qs.length} label="Spørsmål du kan" />
                  <Progress done={hydrated ? knownOf(ps, pLevels) : 0} total={ps.length} label="Eksamensoppgaver du kan" />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="muted" style={{ fontSize: '0.8125rem' }}>
        Øverste linje: kontrollspørsmål du kan. Nederste: oppgaver du kan fra eksamenene med samme pensum som nå.
      </p>
    </Win>
  )
}

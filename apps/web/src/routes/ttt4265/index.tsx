// Oversikt: alle samtaletemaene gruppert på område, med fremgang.
// Markdown-versjonen for chatboter står i src/subjects/ttt4265/context.ts (stien '/').
import { Link, createFileRoute } from '@tanstack/react-router'
import { useHydrated } from '#/shared/state/store'
import { Tex } from '#/shared/components/Tex'
import { FilterMap } from '#/subjects/ttt4265/components/FilterMap'
import { LevelIcon } from '#/subjects/ttt4265/components/Level'
import { NoteCount } from '#/subjects/ttt4265/components/NoteCount'
import { topics } from '#/subjects/ttt4265/data/topics'
import { areas, type Area } from '#/subjects/ttt4265/data/types'
import { knownCount, levelSlug, useQuestionLevels, useTopicLevels } from '#/subjects/ttt4265/lib/levels'
import { useNoteCounts } from '#/subjects/ttt4265/lib/notes'
import { questionKey, store, type Level } from '#/subjects/ttt4265/lib/store'

export const Route = createFileRoute('/ttt4265/')({ component: Home })

type Filter = Level | 'alle' | 'ikke'
const filters: { value: Level | 'ikke'; text: string; level: Level | undefined }[] = [
  { value: 2, text: 'Kan', level: 2 },
  { value: 1, text: 'Usikker', level: 1 },
  { value: 0, text: 'Kan ikke', level: 0 },
  { value: 'ikke', text: 'Gjenstår', level: undefined },
]

function Home() {
  const hydrated = useHydrated()
  const levels = useTopicLevels()
  const questions = useQuestionLevels()
  const notes = useNoteCounts()
  const [stored, setFilter] = store.useStored<Filter>('ui:niva', 'alle')
  const filter = hydrated ? stored : 'alle'

  const count = (l: Level | undefined) => topics.filter((t) => levels[t.id] === l).length
  const visible = topics.filter((t) => filter === 'alle' || (filter === 'ikke' ? levels[t.id] === undefined : levels[t.id] === filter))

  return (
    <main className="wrap page stack">
      <h1 className="sr-only">Temaer</h1>
      <FilterMap />

      {/* Fremgang og filter i ett. Trykk på det valgte en gang til for å vise alle. */}
      <div className="filters" role="group" aria-label="Vis temaer">
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            className={`filter lvl-${levelSlug(f.level)}`}
            aria-pressed={filter === f.value}
            onClick={() => setFilter(filter === f.value ? 'alle' : f.value)}
          >
            <LevelIcon level={f.level} />
            <strong>{count(f.level)}</strong>
            <span aria-hidden="true">{f.text}</span>
          </button>
        ))}
      </div>

      {/* Filteret huskes mellom besøk, så si tydelig at noen temaer er skjult. */}
      {filter !== 'alle' && (
        <p className="filter-note">
          Viser {visible.length} av {topics.length} temaer: bare «{filters.find((f) => f.value === filter)?.text}».{' '}
          <button type="button" className="link-btn" onClick={() => setFilter('alle')}>
            Vis alle
          </button>
        </p>
      )}
      {!visible.length && topics.length > 0 && <p className="muted">Ingen</p>}
      {(Object.keys(areas) as Area[]).map((a) => {
        const list = visible.filter((t) => t.area === a)
        if (!list.length) return null
        return (
          <section key={a} className={`a-${a}`}>
            <h2 className="area-head">{areas[a]}</h2>
            <ul className="cards">
              {list.map((t) => (
                <li key={t.id}>
                  <Link to="/ttt4265/tema/$id" params={{ id: t.id }} className="card">
                    <span className="num">{t.id}</span>
                    <span className="card-body">
                      <Tex className="card-title">{t.title}</Tex>
                      <span className="pips" role="img" aria-label={`${knownCount(t, questions)} av ${t.questions.length} spørsmål kan`}>
                        {t.questions.map((q) => (
                          <i key={q.id} className={`lvl-${levelSlug(questions[questionKey(t.id, q.id)])}`} />
                        ))}
                      </span>
                    </span>
                    <NoteCount n={notes[`/tema/${t.id}`]} />
                    <LevelIcon level={levels[t.id]} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </main>
  )
}

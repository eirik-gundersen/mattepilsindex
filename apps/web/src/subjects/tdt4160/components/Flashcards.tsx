// Flashkort: ett kort om gangen, laget av kontrollspørsmålene, formlene, fallgruvene og oppgavetypene.
// Brukes som modus på Øv-siden (routes/tdt4160/ov.tsx), som har bunke og tema i adressen.
import { Link } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import { Dot, Progress } from '#/subjects/tdt4160/components/ui'
import { decks, deckCount, flashcards, type DeckId, type Flashcard } from '#/subjects/tdt4160/data/flashcards'
import { topicIds, topicNames } from '#/subjects/tdt4160/data/topics'
import type { TopicId } from '#/subjects/tdt4160/data/types'
import { pickWeighted } from '#/subjects/tdt4160/lib/pick'
import { levelNames, questionKey, setCardLevel, setQuestionLevel, useLevels, type Level } from '#/subjects/tdt4160/lib/store'

export type FlashcardFilter = { bunke?: DeckId; tema?: TopicId }

const isTopic = (v: unknown): v is TopicId => typeof v === 'string' && (topicIds as string[]).includes(v)
export const isDeck = (v: unknown): v is DeckId => typeof v === 'string' && decks.some((d) => d.id === v)

export function Flashcards({ bunke, tema, onChange }: { bunke?: DeckId; tema?: TopicId; onChange: (s: FlashcardFilter) => void }) {
  const hydrated = useHydrated()
  const qLevels = useLevels('questions')
  const cLevels = useLevels('cards')
  const [current, setCurrent] = useState<Flashcard>()
  const [revealed, setRevealed] = useState(false)

  const pool = useMemo(
    () => flashcards.filter((c) => (!bunke || c.deck === bunke) && (!tema || c.topic === tema)),
    [bunke, tema],
  )
  const levelOf = (c: Flashcard): Level | undefined =>
    c.question ? qLevels[questionKey(c.question.topic, c.question.id)] : cLevels[c.id]
  const known = hydrated ? pool.filter((c) => levelOf(c) === 2).length : 0
  const deck = decks.find((d) => d.id === current?.deck)

  // Kortet lages først i nettleseren, så server og klient ikke viser forskjellige kort.
  useEffect(() => {
    if (hydrated) setCurrent(pickWeighted(pool, levelOf))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, hydrated])

  useEffect(() => setRevealed(false), [current?.id])

  const next = () => {
    setRevealed(false)
    setCurrent((prev) => pickWeighted(pool, levelOf, prev))
  }
  const rate = (level: Level) => {
    if (!current) return
    if (current.question) setQuestionLevel(questionKey(current.question.topic, current.question.id), level)
    else setCardLevel(current.id, level)
    next()
  }
  const set = onChange

  return (
    <>
      <div className="row">
        <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
          Bunke
          <select className="select" value={bunke ?? ''} onChange={(e) => set({ bunke: isDeck(e.target.value) ? e.target.value : undefined, tema })}>
            <option value="">Alle</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({deckCount(d.id)})
              </option>
            ))}
          </select>
        </label>
        <label className="row" style={{ gap: 6, fontSize: '0.875rem' }}>
          Tema
          <select className="select" value={tema ?? ''} onChange={(e) => set({ bunke, tema: isTopic(e.target.value) ? e.target.value : undefined })}>
            <option value="">Alle</option>
            {topicIds.map((id) => (
              <option key={id} value={id}>
                T{id} {topicNames[id]}
              </option>
            ))}
          </select>
        </label>
        <span className="muted" style={{ fontSize: '0.8125rem' }}>
          {pool.length} kort · {known} kan
        </span>
      </div>

      <Progress done={known} total={pool.length} label="Kort du kan i utvalget" />

      {!current ? (
        <p className="empty">{hydrated ? 'Ingen kort i utvalget.' : 'Laster …'}</p>
      ) : (
        <>
          <div className="row spread">
            <span className="flash-meta muted">
              <span className="tag">{deck?.name}</span>
              <span>
                T{current.topic} {topicNames[current.topic]}
              </span>
            </span>
            <Link to="/tdt4160/tema/$id" params={{ id: current.topic }} className="btn btn-sm">
              Tema
            </Link>
          </div>

          <div
            className="sunken flashcard"
            role="button"
            tabIndex={0}
            aria-expanded={revealed}
            onClick={() => setRevealed((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setRevealed((v) => !v)
              }
            }}
          >
            <div className="flash-front">
              <Md>{current.front}</Md>
            </div>
            {revealed ? (
              <div className="answer" aria-live="polite">
                <span className="answer-label">Svar</span>
                <Md>{current.back}</Md>
              </div>
            ) : (
              <p className="muted flash-hint">Trykk for svar</p>
            )}
          </div>

          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => setRevealed(true)} disabled={revealed}>
              Vis svar
            </button>
            <button type="button" className="btn" onClick={next}>
              Neste
            </button>
            <span style={{ flex: 1 }} />
            <div className="lvl-pick" role="group" aria-label="Vurder kortet">
              {([0, 1, 2] as Level[]).map((l) => (
                <button key={l} type="button" className="btn btn-sm" disabled={!revealed} aria-pressed={levelOf(current) === l} onClick={() => rate(l)}>
                  <Dot level={l} />
                  {levelNames[l]}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  )
}

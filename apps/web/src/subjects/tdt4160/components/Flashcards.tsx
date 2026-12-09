// Flashkort: ett kort om gangen, laget av kontrollspørsmålene, formlene, fallgruvene og oppgavetypene.
// Brukes som modus på Øv-siden (routes/tdt4160/ov.tsx), som har bunke og tema i adressen.
// Tastene er de samme som ellers i øvingen (lib/practice-shortcuts.ts): F eller mellomrom viser svaret, Z, X og C (eller
// 1–3) vurderer og N eller → gir neste kort. Kortet kan vurderes uten at svaret er vist.
import { Link } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import { PracticeKeys } from '#/subjects/tdt4160/components/PracticeKeys'
import { Dot, Progress } from '#/subjects/tdt4160/components/ui'
import { decks, deckCount, flashcards, type DeckId, type Flashcard } from '#/subjects/tdt4160/data/flashcards'
import { topicIds, topicNames } from '#/subjects/tdt4160/data/topics'
import type { TopicId } from '#/subjects/tdt4160/data/types'
import { pickWeighted } from '#/subjects/tdt4160/lib/pick'
import { runPracticeKey, usePracticeShortcuts } from '#/subjects/tdt4160/lib/practice-shortcuts'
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
  const flip = () => current && setRevealed((v) => !v)
  usePracticeShortcuts(hydrated && current ? next : undefined, flip, rate)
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
            onClick={flip}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                flip()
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
            <button type="button" className="btn btn-primary" onClick={() => setRevealed(true)} disabled={revealed} aria-keyshortcuts="F">
              Vis svar
            </button>
            <button type="button" className="btn" onClick={next} aria-keyshortcuts="N ArrowRight">
              Neste
            </button>
            <span style={{ flex: 1 }} />
            <div className="lvl-pick" role="group" aria-label="Vurder kortet">
              {([0, 1, 2] as Level[]).map((l) => (
                <button key={l} type="button" className="btn btn-sm" aria-pressed={levelOf(current) === l} onClick={() => rate(l)} aria-keyshortcuts={`${'ZXC'[l]} ${l + 1}`} title={`Tast ${'ZXC'[l]}`}>
                  <Dot level={l} />
                  {levelNames[l]}
                </button>
              ))}
            </div>
          </div>
          <PracticeKeys answer="svar" />
        </>
      )}
    </>
  )
}

/**
 * Ett tilfeldig kort fra alle bunkene, til kortet øverst på forsiden. Samme vekting og egenvurdering som i Øv,
 * så kort man ikke kan kommer oftere. Teksten scroller inne i kortet, så det ikke vokser ut av bildet.
 * Kortet kan vurderes uten at svaret er vist. Tastene fra øvingen virker når fokus er i kortet (etter et klikk eller Tab),
 * så de ikke tar over resten av forsiden.
 */
export function QuickFlashcard() {
  const hydrated = useHydrated()
  const qLevels = useLevels('questions')
  const cLevels = useLevels('cards')
  const [current, setCurrent] = useState<Flashcard>()
  const [revealed, setRevealed] = useState(false)
  const levelOf = (c: Flashcard): Level | undefined =>
    c.question ? qLevels[questionKey(c.question.topic, c.question.id)] : cLevels[c.id]

  useEffect(() => {
    if (hydrated) setCurrent(pickWeighted(flashcards, levelOf))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  const next = () => {
    setRevealed(false)
    setCurrent((prev) => pickWeighted(flashcards, levelOf, prev))
  }
  const rate = (level: Level) => {
    if (!current) return
    if (current.question) setQuestionLevel(questionKey(current.question.topic, current.question.id), level)
    else setCardLevel(current.id, level)
    next()
  }
  const deck = decks.find((d) => d.id === current?.deck)
  const flip = () => current && setRevealed((v) => !v)

  return (
    <div className="qf" onKeyDown={(e) => current && runPracticeKey(e.nativeEvent, next, flip, rate)}>
      <div className="qf-head">
        <p className="hero-card-title">Tilfeldig flashcard</p>
        {current && (
          <span className="qf-meta">
            {deck?.name} · T{current.topic} {topicNames[current.topic]}
          </span>
        )}
      </div>
      <div
        className={`qf-card ${revealed ? 'flipped' : ''}`}
        role="button"
        tabIndex={0}
        aria-expanded={revealed}
        aria-label={revealed ? 'Skjul svaret' : 'Vis svaret'}
        onClick={flip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            flip()
          }
        }}
      >
        {!current ? (
          <p className="muted">Trekker et kort …</p>
        ) : (
          <>
            <div className="qf-front">
              <Md>{current.front}</Md>
            </div>
            {revealed ? (
              <div className="qf-back" aria-live="polite">
                <span className="qf-label">Svar</span>
                <Md>{current.back}</Md>
              </div>
            ) : (
              <span className="qf-hint">trykk for svar</span>
            )}
          </>
        )}
      </div>
      <div className="row qf-actions">
        {!revealed && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setRevealed(true)} disabled={!current} aria-keyshortcuts="F">
            Vis svar
          </button>
        )}
        {current && (
          <div className="lvl-pick" role="group" aria-label="Vurder kortet">
            {([0, 1, 2] as Level[]).map((l) => (
              <button key={l} type="button" className="btn btn-sm" aria-pressed={levelOf(current) === l} onClick={() => rate(l)} aria-keyshortcuts={`${'ZXC'[l]} ${l + 1}`} title={`Tast ${'ZXC'[l]}`}>
                <Dot level={l} />
                {levelNames[l]}
              </button>
            ))}
          </div>
        )}
        <button type="button" className="btn btn-sm" onClick={next} disabled={!current} aria-keyshortcuts="N ArrowRight" title="Tast N">
          Nytt kort
        </button>
        <span style={{ flex: 1 }} />
        <Link to="/tdt4160/ov" search={{ modus: 'flashkort' }} className="qf-all">
          Alle kort →
        </Link>
      </div>
    </div>
  )
}

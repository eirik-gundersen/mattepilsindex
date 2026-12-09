// Flashkort: ett kort om gangen, laget av kontrollspørsmålene, formlene, fallgruvene og oppgavetypene.
// Brukes som modus på Øv-siden (routes/tdt4160/ov.tsx), som har bunke og tema i adressen.
// Tastene er de samme som ellers i øvingen (lib/practice-shortcuts.ts): F eller mellomrom viser svaret, Z, X og C (eller
// 1–3) setter kan ikke, usikker og kan (samme tast igjen fjerner vurderingen) uten å bytte kort, og N eller → gir neste
// kort. Kortet kan vurderes uten at svaret er vist.
import { Link } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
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

/**
 * Kortene man har sett, så ← går tilbake og → fram igjen. Ved slutten trekkes et nytt kort (pickWeighted). Et nytt utvalg
 * (`pool`) starter på nytt. Kortet trekkes først i nettleseren, så server og klient ikke viser forskjellige kort.
 */
function useCardTrail(pool: Flashcard[], levelOf: (c: Flashcard) => Level | undefined, hydrated: boolean) {
  const [trail, setTrail] = useState<{ cards: Flashcard[]; pos: number }>({ cards: [], pos: 0 })
  useEffect(() => {
    if (!hydrated) return
    const first = pickWeighted(pool, levelOf)
    setTrail({ cards: first ? [first] : [], pos: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, hydrated])
  const current = trail.cards[trail.pos]
  const next = () =>
    setTrail((t) => {
      if (t.pos < t.cards.length - 1) return { ...t, pos: t.pos + 1 }
      const card = pickWeighted(pool, levelOf, t.cards[t.pos])
      return card ? { cards: [...t.cards, card].slice(-100), pos: Math.min(t.pos + 1, 99) } : t
    })
  const prev = () => setTrail((t) => (t.pos > 0 ? { ...t, pos: t.pos - 1 } : t))
  return { current, next, prev, hasPrev: trail.pos > 0 }
}

/** Et klikk flytter ikke fokus til knappen, så mellomrom fortsatt snur kortet etterpå. */
const keepFocus = (e: { preventDefault: () => void }) => e.preventDefault()

export function Flashcards({ bunke, tema, onChange }: { bunke?: DeckId; tema?: TopicId; onChange: (s: FlashcardFilter) => void }) {
  const hydrated = useHydrated()
  const qLevels = useLevels('questions')
  const cLevels = useLevels('cards')
  const [revealed, setRevealed] = useState(false)

  const pool = useMemo(
    () => flashcards.filter((c) => (!bunke || c.deck === bunke) && (!tema || c.topic === tema)),
    [bunke, tema],
  )
  const levelOf = (c: Flashcard): Level | undefined =>
    c.question ? qLevels[questionKey(c.question.topic, c.question.id)] : cLevels[c.id]
  const known = hydrated ? pool.filter((c) => levelOf(c) === 2).length : 0
  const { current, next, prev, hasPrev } = useCardTrail(pool, levelOf, hydrated)
  const deck = decks.find((d) => d.id === current?.deck)

  useEffect(() => setRevealed(false), [current])
  // Vurderingen bytter ikke kort: samme nivå igjen fjerner den, og N eller «Neste» gir neste kort.
  const rate = (level: Level) => {
    if (!current) return
    const value = levelOf(current) === level ? undefined : level
    if (current.question) setQuestionLevel(questionKey(current.question.topic, current.question.id), value)
    else setCardLevel(current.id, value)
  }
  const flip = () => current && setRevealed((v) => !v)
  usePracticeShortcuts(hydrated && current ? next : undefined, flip, rate, prev)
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
            <button type="button" className="btn" onClick={prev} onMouseDown={keepFocus} disabled={!hasPrev} aria-keyshortcuts="ArrowLeft" title="Forrige kort (←)">
              ← Forrige
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setRevealed(true)} onMouseDown={keepFocus} disabled={revealed} aria-keyshortcuts="Space F" title="Vis svar (mellomrom)">
              Vis svar
            </button>
            <button type="button" className="btn" onClick={next} onMouseDown={keepFocus} aria-keyshortcuts="ArrowRight N" title="Neste kort (→)">
              Neste →
            </button>
            <span style={{ flex: 1 }} />
            <div className="lvl-pick" role="group" aria-label="Vurder kortet">
              {([0, 1, 2] as Level[]).map((l) => (
                <button key={l} type="button" className="btn btn-sm" aria-pressed={levelOf(current) === l} onClick={() => rate(l)} onMouseDown={keepFocus} aria-keyshortcuts={`${'ZXC'[l]} ${l + 1}`} title={`Tast ${'ZXC'[l]}`}>
                  <Dot level={l} />
                  {levelNames[l]}
                </button>
              ))}
            </div>
          </div>
          <PracticeKeys flashcards />
        </>
      )}
    </>
  )
}

/**
 * Ett tilfeldig kort fra alle bunkene, til kortet øverst på forsiden. Samme vekting og egenvurdering som i Øv,
 * så kort man ikke kan kommer oftere. Teksten scroller inne i kortet, så det ikke vokser ut av bildet.
 * Kortet kan vurderes uten at svaret er vist. Tastene fra øvingen virker når fokus er i kortet (etter et klikk eller Tab),
 * så de ikke tar over resten av forsiden: mellomrom snur kortet, Z, X og C vurderer, og ← og → blar.
 */
export function QuickFlashcard() {
  const hydrated = useHydrated()
  const qLevels = useLevels('questions')
  const cLevels = useLevels('cards')
  const [revealed, setRevealed] = useState(false)
  const levelOf = (c: Flashcard): Level | undefined =>
    c.question ? qLevels[questionKey(c.question.topic, c.question.id)] : cLevels[c.id]
  const { current, next, prev, hasPrev } = useCardTrail(flashcards, levelOf, hydrated)
  useEffect(() => setRevealed(false), [current])
  // Et klikk på en knapp gir fokus til kortet, så tastene virker videre og mellomrom snur kortet.
  const card = useRef<HTMLDivElement>(null)
  const focusCard = (e: { preventDefault: () => void }) => {
    e.preventDefault()
    card.current?.focus({ preventScroll: true })
  }
  // Vurderingen bytter ikke kort: samme nivå igjen fjerner den, og N eller «Neste» gir neste kort.
  const rate = (level: Level) => {
    if (!current) return
    const value = levelOf(current) === level ? undefined : level
    if (current.question) setQuestionLevel(questionKey(current.question.topic, current.question.id), value)
    else setCardLevel(current.id, value)
  }
  const deck = decks.find((d) => d.id === current?.deck)
  const flip = () => current && setRevealed((v) => !v)

  return (
    <div className="qf" onKeyDown={(e) => current && runPracticeKey(e.nativeEvent, next, flip, rate, prev)}>
      <div className="qf-head">
        <p className="hero-card-title">Tilfeldig flashcard</p>
        {current && (
          <span className="qf-meta">
            {deck?.name} · T{current.topic} {topicNames[current.topic]}
          </span>
        )}
      </div>
      <div
        ref={card}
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
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setRevealed(true)} onMouseDown={focusCard} disabled={!current} aria-keyshortcuts="Space F">
            Vis svar
          </button>
        )}
        {current && (
          <div className="lvl-pick" role="group" aria-label="Vurder kortet">
            {([0, 1, 2] as Level[]).map((l) => (
              <button key={l} type="button" className="btn btn-sm" aria-pressed={levelOf(current) === l} onClick={() => rate(l)} onMouseDown={focusCard} aria-keyshortcuts={`${'ZXC'[l]} ${l + 1}`} title={`Tast ${'ZXC'[l]}`}>
                <Dot level={l} />
                {levelNames[l]}
              </button>
            ))}
          </div>
        )}
        <button type="button" className="btn btn-sm" onClick={prev} onMouseDown={focusCard} disabled={!hasPrev} aria-keyshortcuts="ArrowLeft" aria-label="Forrige kort" title="Forrige kort (←)">
          ←
        </button>
        <button type="button" className="btn btn-sm" onClick={next} onMouseDown={focusCard} disabled={!current} aria-keyshortcuts="ArrowRight N" title="Nytt kort (→)">
          Nytt kort →
        </button>
        <span style={{ flex: 1 }} />
        <Link to="/tdt4160/ov" search={{ modus: 'flashkort' }} className="qf-all">
          Alle kort →
        </Link>
      </div>
    </div>
  )
}

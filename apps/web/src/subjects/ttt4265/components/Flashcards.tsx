// Flashcards gjennom oppfølgingsspørsmålene. Bunken ligger i «ui:bunke», så den overlever en sidelasting.
import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Tex } from '#/shared/components/Tex'
import { useHydrated } from '#/shared/state/store'
import { getChapter } from '../data/pensum'
import { topics } from '../data/topics'
import { areas, type Area } from '../data/types'
import { trackQuestionRated } from '../lib/analytics'
import { newDeck, rate, selectCards, type Deck } from '../lib/deck'
import { LEVELS, setQuestionLevel, useQuestionLevels } from '../lib/levels'
import { levelNames, store, type Level } from '../lib/store'
import { Icon } from './Icon'
import { LevelIcon } from './Level'
import { Links } from './Links'
import { Md } from '#/shared/components/Md'
import { QuestionContext } from './QuestionContext'

type Props = { utvalg: string | undefined; onUtvalg: (utvalg: string) => void }

export function Flashcards({ utvalg, onUtvalg }: Props) {
  const hydrated = useHydrated()
  const levels = useQuestionLevels()
  const [deck, setDeck] = store.useStored<Deck | null>('ui:bunke', null)
  const [onlyWeak, setOnlyWeak] = store.useStored('ui:bare-svake', false)
  const [setup, setSetup] = useState(false)

  if (!hydrated) return <p className="muted">…</p>

  const start = (keys: string[], u: string) => {
    setDeck(newDeck(u, keys))
    setSetup(false)
    onUtvalg(u)
  }

  const chosen = utvalg ?? 'alle'
  const showSetup = setup || !deck || (utvalg !== undefined && utvalg !== deck.utvalg)

  if (deck && !showSetup) return <DeckView deck={deck} setDeck={setDeck} onNew={(keys) => start(keys, deck.utvalg)} onSetup={() => setSetup(true)} />

  const cards = selectCards(topics, chosen, onlyWeak, levels)
  const left = deck ? deck.order.length - deck.pos : 0
  return (
    <section className="box">
      <div className="field">
        <select
          id="utvalg"
          aria-label="Utvalg"
          className="input"
          value={chosen}
          onChange={(e) => {
            setSetup(true)
            onUtvalg(e.target.value)
          }}
        >
          <option value="alle">Alle</option>
          <optgroup label="Område">
            {(Object.keys(areas) as Area[]).map((a) => (
              <option key={a} value={`omrade:${a}`}>
                {areas[a]}
              </option>
            ))}
          </optgroup>
          <optgroup label="Tema">
            {topics.map((t) => (
              <option key={t.id} value={`tema:${t.id}`}>
                {t.id}. {t.title.replace(/\$/g, '')}
              </option>
            ))}
          </optgroup>
        </select>
      </div>
      <label className="check">
        <input type="checkbox" checked={onlyWeak} onChange={(e) => setOnlyWeak(e.target.checked)} />
        <span>Bare svake</span>
      </label>
      <div className="row">
        <button type="button" className="btn btn-primary btn-lg" disabled={!cards.length} onClick={() => start(cards.map((c) => c.key), chosen)}>
          Start ({cards.length})
        </button>
        {deck && left > 0 && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSetup(false)
              onUtvalg(deck.utvalg)
            }}
          >
            Fortsett ({left})
          </button>
        )}
      </div>
    </section>
  )
}

type DeckProps = { deck: Deck; setDeck: (d: Deck | null) => void; onNew: (keys: string[]) => void; onSetup: () => void }

function DeckView({ deck, setDeck, onNew, onSetup }: DeckProps) {
  const levels = useQuestionLevels()
  const [shownKey, setShownKey] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const byKey = new Map(selectCards(topics, 'alle', false, {}).map((c) => [c.key, c]))
  // Spørsmål som er fjernet fra innholdet siden bunken ble laget, hoppes over.
  let pos = deck.pos
  while (pos < deck.order.length && !byKey.has(deck.order[pos])) pos++
  const card = byKey.get(deck.order[pos])
  const shown = !!card && shownKey === card.key

  function answer(level: Level) {
    if (!card) return
    setQuestionLevel(card.key, level)
    store.log('question', { topic: card.topic.id, question: card.question.id, level })
    trackQuestionRated(card.topic.id, card.question.id, level, 'flashcards')
    setDeck(rate({ ...deck, pos }, card.key, level))
    setShownKey(null)
    // Vurderingsknappene forsvinner, så fokus flyttes til kortet.
    cardRef.current?.focus()
  }

  function show() {
    if (!card) return
    setShownKey(card.key)
    cardRef.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!card || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [contenteditable]')) return
      if (e.key === ' ') {
        // På knapper og lenker gjør mellomrom det det pleier.
        if (shown || el.closest('button, a')) return
        e.preventDefault()
        show()
      } else if (shown && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault()
        answer((Number(e.key) - 1) as Level)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const total = deck.order.length
  const counts = LEVELS.map((l) => Object.values(deck.ratings).filter((x) => x === l).length)

  if (!card) {
    const weak = deck.order.filter((k) => byKey.has(k) && deck.ratings[k] !== 2)
    return (
      <section className="box box-key" ref={cardRef} tabIndex={-1}>
        <h2 className="sr-only">Bunken er ferdig</h2>
        <p className="row">
          {LEVELS.map((l) => (
            <span key={l} className="row tally">
              <LevelIcon level={l} /> {counts[l]}
            </span>
          ))}
        </p>
        <div className="row">
          {weak.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => onNew(weak)}>
              Svake ({weak.length})
            </button>
          )}
          <button type="button" className="btn" onClick={() => onNew(deck.order.filter((k) => byKey.has(k)))}>
            Alle på nytt
          </button>
          <button type="button" className="btn" onClick={onSetup}>
            Nytt utvalg
          </button>
        </div>
      </section>
    )
  }

  return (
    <div className="stack">
      <div className="row between">
        <p className="count" role="status">
          <span className="sr-only">Spørsmål </span>
          {pos + 1}/{total}
        </p>
        <div className="row">
          {pos > 0 && (
            <button
              type="button"
              className="btn btn-icon"
              aria-label="Forrige"
              title="Forrige"
              onClick={() => {
                setShownKey(null)
                setDeck({ ...deck, pos: pos - 1 })
              }}
            >
              <Icon name="left" />
            </button>
          )}
          <button type="button" className="btn btn-icon" onClick={onSetup} aria-label="Nytt utvalg" title="Nytt utvalg">
            <Icon name="filter" />
          </button>
        </div>
      </div>
      <div className="bar" role="progressbar" aria-label="Fremgang i bunken" aria-valuemin={0} aria-valuemax={total} aria-valuenow={pos}>
        {LEVELS.map((l) => counts[l] > 0 && <span key={l} className={`lvl-${l}`} style={{ width: `${(100 * counts[l]) / total}%` }} />)}
      </div>
      <div className={`box flash a-${card.topic.area}`} data-note-page={`/tema/${card.topic.id}`} ref={cardRef} tabIndex={-1}>
        <div className="flash-head">
          <Link to="/ttt4265/tema/$id" params={{ id: card.topic.id }} className="flash-topic">
            <span className="num num-sm">{card.topic.id}</span>
            <Tex>{card.topic.title}</Tex>
          </Link>
          <LevelIcon level={levels[card.key]} />
        </div>
        <Md className="flash-q">{card.question.q}</Md>
        <QuestionContext topic={card.topic} />
        <div className="flash-answer">
          {shown ? (
            <>
              <div className="q-answer" id={`svar-${card.question.id}`}>
                <Md>{card.question.a}</Md>
              </div>
              <div className="picker" role="group" aria-label="Hvor godt kunne du det?">
                {LEVELS.map((l) => (
                  <button key={l} type="button" className={`picker-btn picker-fill lvl-${l}`} onClick={() => answer(l)}>
                    <kbd>{l + 1}</kbd>
                    {levelNames[l]}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={show} title="Mellomrom">
              Vis svar
            </button>
          )}
        </div>
      </div>
      {/* Stoffet bak spørsmålet. Bunken husker hvor man er. */}
      <Links chapters={card.topic.chapters.flatMap((id) => getChapter(id) ?? [])} />
    </div>
  )
}

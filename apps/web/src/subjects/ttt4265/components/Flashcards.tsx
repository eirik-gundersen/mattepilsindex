// Flashcards gjennom oppfølgingsspørsmålene. Bunken ligger i «ui:bunke», så den overlever en sidelasting.
import { Link } from '@tanstack/react-router'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import { useHydrated } from '#/shared/state/store'
import { getChapter } from '../data/pensum'
import { topics } from '../data/topics'
import { areas, type Area } from '../data/types'
import { trackQuestionRated } from '../lib/analytics'
import { newDeck, rate, selectCards, type Deck } from '../lib/deck'
import { LEVELS, setQuestionLevel, useQuestionLevels } from '../lib/levels'
import { levelNames, store, type Level } from '../lib/store'
import type { Swipe } from '../lib/swipe'
import { useHandSwipe } from '../lib/useHandSwipe'
import { Icon } from './Icon'
import { LevelIcon } from './Level'
import { Links } from './Links'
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
type RatingSource = 'flashcards' | 'sveip'
type TouchStart = { id: number; x: number; y: number; time: number; horizontal: boolean }

const SWIPE_DISTANCE = 90
const byKey = new Map(selectCards(topics, 'alle', false, {}).map((c) => [c.key, c]))
const arrowSwipes = new Map<string, Swipe>([['ArrowLeft', 'left'], ['ArrowRight', 'right'], ['ArrowUp', 'up']])

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const hasSelection = () => window.getSelection()?.isCollapsed === false
const dragTransform = (x: number) => `translateX(${x}px) rotate(${Math.max(-14, Math.min(14, x / 10))}deg)`

function clearDrag(el: HTMLElement) {
  delete el.dataset.dragging
  el.style.removeProperty('--swipe-transform')
  el.style.removeProperty('--swipe-opacity')
}

function DeckView({ deck, setDeck, onNew, onSetup }: DeckProps) {
  const levels = useQuestionLevels()
  const [shownKey, setShownKey] = useState<string | null>(null)
  const [handsOn, setHandsOn] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const motion = useRef<Animation | null>(null)
  const entering = useRef<Deck | null>(null)
  const touch = useRef<TouchStart | null>(null)

  // Spørsmål som er fjernet fra innholdet siden bunken ble laget, hoppes over.
  let pos = deck.pos
  while (pos < deck.order.length && !byKey.has(deck.order[pos])) pos++
  const card = byKey.get(deck.order[pos])
  const cardKey = card?.key
  const shown = !!cardKey && shownKey === cardKey
  const handStatus = useHandSwipe(
    handsOn && !!card,
    (direction) => {
      if (handsOn) swipe(direction, 'sveip')
    },
    cardKey,
  )

  // Når bunken er ferdig, slås kameraet av for godt. Ny bunke krever et nytt trykk.
  useEffect(() => {
    if (!cardKey) setHandsOn(false)
  }, [cardKey])

  useLayoutEffect(() => {
    const el = cardRef.current
    let arrival: Animation | undefined
    if (el && cardKey && entering.current === deck && !reducedMotion()) {
      arrival = el.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: 'none' }], { duration: 180, easing: 'ease-out' })
    }
    entering.current = null
    return () => {
      arrival?.cancel()
      motion.current?.cancel()
      motion.current = null
      touch.current = null
      if (el) {
        clearDrag(el)
        delete el.dataset.flying
      }
    }
  }, [deck, cardKey])

  function answer(level: Level, kilde: RatingSource = 'flashcards', animateNext = false) {
    if (!card) return
    setQuestionLevel(card.key, level)
    store.log('question', { topic: card.topic.id, question: card.question.id, level })
    trackQuestionRated(card.topic.id, card.question.id, level, kilde)
    const next = rate({ ...deck, pos }, card.key, level)
    if (animateNext) entering.current = next
    setDeck(next)
    setShownKey(null)
    // Vurderingsknappene forsvinner, så fokus flyttes til kortet.
    cardRef.current?.focus({ preventScroll: animateNext })
  }

  function show() {
    if (!card || motion.current) return
    setShownKey(card.key)
    cardRef.current?.focus({ preventScroll: true })
  }

  function swipe(direction: Swipe, kilde: RatingSource, x = 0) {
    const el = cardRef.current
    if (!el || !card || motion.current || touch.current || direction === 'down') return
    if (direction === 'up') {
      if (shown) return
      if (reducedMotion()) return show()
      const nudge = el.animate(
        [{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }],
        { duration: 160, easing: 'ease-out' },
      )
      motion.current = nudge
      nudge.onfinish = () => {
        if (motion.current !== nudge) return
        motion.current = null
        show()
      }
      return
    }

    const level = direction === 'left' ? 0 : 2
    if (reducedMotion()) return answer(level, kilde)
    const side = direction === 'left' ? -1 : 1
    const distance = Math.max(1.1 * el.offsetWidth, Math.abs(x) + 80)
    el.dataset.flying = direction
    clearDrag(el)
    const flight = el.animate(
      [{ transform: dragTransform(x), opacity: 1 }, { transform: `translateX(${side * distance}px) rotate(${side * 16}deg)`, opacity: 0 }],
      { duration: 300, easing: 'ease-in', fill: 'forwards' },
    )
    motion.current = flight
    flight.onfinish = () => {
      if (motion.current === flight) answer(level, kilde, true)
    }
  }

  function startTouch(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'touch' || !e.isPrimary || touch.current || motion.current || hasSelection()) return
    if ((e.target as Element).closest('a, button, input, select, textarea, label, summary, [contenteditable], .fig, .md-table, .md-code')) return
    touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp, horizontal: false }
  }

  function moveTouch(e: PointerEvent<HTMLDivElement>) {
    const start = touch.current
    if (!start || start.id !== e.pointerId) return
    const el = e.currentTarget
    const dx = e.clientX - start.x
    if (!start.horizontal) {
      const dy = e.clientY - start.y
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return
      if (Math.abs(dx) <= Math.abs(dy) || hasSelection()) {
        touch.current = null
        return
      }
      start.horizontal = true
      el.setPointerCapture(e.pointerId)
    }
    el.dataset.dragging = dx < 0 ? 'left' : 'right'
    el.style.setProperty('--swipe-transform', dragTransform(dx))
    el.style.setProperty('--swipe-opacity', String(Math.min(Math.abs(dx) / SWIPE_DISTANCE, 1)))
  }

  function endTouch(e: PointerEvent<HTMLDivElement>) {
    const start = touch.current
    if (!start || start.id !== e.pointerId) return
    // Den opprinnelige trefflaten kan miste grepet når kortet tar over.
    if (e.type === 'lostpointercapture' && e.target !== e.currentTarget) return
    touch.current = null
    if (e.type === 'pointerup' && !hasSelection()) {
      const dx = e.clientX - start.x
      const distance = Math.abs(dx)
      const flick = distance >= 28 && distance > 0.55 * (e.timeStamp - start.time)
      const horizontal = start.horizontal || distance > Math.abs(e.clientY - start.y)
      if (horizontal && (distance >= SWIPE_DISTANCE || flick)) return swipe(dx < 0 ? 'left' : 'right', 'sveip', dx)
    }
    clearDrag(e.currentTarget)
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!card || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [contenteditable]')) return
      const direction = arrowSwipes.get(e.key)
      if (direction) {
        // Bare når fokus er på siden eller kortet, så piltaster i chat, meny og lenker gjør det de pleier.
        if (e.shiftKey || hasSelection() || (el !== document.body && !cardRef.current?.contains(el))) return
        if (direction === 'up' && shown) return
        e.preventDefault()
        swipe(direction, 'flashcards')
      } else if (motion.current) {
        return
      } else if (e.key === ' ') {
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
                if (motion.current) return
                setShownKey(null)
                setDeck({ ...deck, pos: pos - 1 })
              }}
            >
              <Icon name="left" />
            </button>
          )}
          <button
            type="button"
            className="btn btn-icon hand-swipe"
            aria-label="Håndsveip"
            title="Håndsveip"
            aria-pressed={handsOn}
            data-status={handsOn ? handStatus : 'av'}
            onClick={() => setHandsOn((on) => !on)}
          >
            <Icon name="hand" />
          </button>
          <button type="button" className="btn btn-icon" onClick={onSetup} aria-label="Nytt utvalg" title="Nytt utvalg">
            <Icon name="filter" />
          </button>
        </div>
      </div>
      <div className="bar" role="progressbar" aria-label="Fremgang i bunken" aria-valuemin={0} aria-valuemax={total} aria-valuenow={pos}>
        {LEVELS.map((l) => counts[l] > 0 && <span key={l} className={`lvl-${l}`} style={{ width: `${(100 * counts[l]) / total}%` }} />)}
      </div>
      <div
        className={`box flash a-${card.topic.area}`}
        data-note-page={`/tema/${card.topic.id}`}
        ref={cardRef}
        tabIndex={-1}
        onPointerDown={startTouch}
        onPointerMove={moveTouch}
        onPointerUp={endTouch}
        onPointerCancel={endTouch}
        onLostPointerCapture={endTouch}
      >
        <span className="flash-stamp lvl-0" aria-hidden="true">KAN IKKE</span>
        <span className="flash-stamp lvl-2" aria-hidden="true">KAN</span>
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
                  <button
                    key={l}
                    type="button"
                    className={`picker-btn picker-fill lvl-${l}`}
                    onClick={() => {
                      if (!motion.current) answer(l)
                    }}
                  >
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
      {handsOn && (
        <div className="flash-swipe-help small muted">
          <p>Åpen hånd, sveip: ← Kan ikke · ↑ Svar · Kan →</p>
          <p role="status">{handStatus === 'feil' && <span className="error">Fikk ikke tilgang til kameraet</span>}</p>
        </div>
      )}
      {/* Stoffet bak spørsmålet. Bunken husker hvor man er. */}
      <Links chapters={card.topic.chapters.flatMap((id) => getChapter(id) ?? [])} />
    </div>
  )
}

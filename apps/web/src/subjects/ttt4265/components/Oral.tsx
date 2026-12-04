// Muntlig øving. Runden ligger i «ui:runde», så den overlever en sidelasting.
import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { getTopic, topics } from '../data/topics'
import type { Topic } from '../data/types'
import { trackOralDone } from '../lib/analytics'
import { setTopicLevel, useTopicLevels } from '../lib/levels'
import { criteria, criterionKeys, draw, isScored, newRound, PREP_MS, redraw, scoreNames, toReview, toTalk, type Round, type Score } from '../lib/oral'
import { store, type Attempt } from '../lib/store'
import { elapsed, formatTime, startClock, stopClock, type Clock } from '../lib/time'
import { Answer, Questions } from './Answer'
import { Icon } from './Icon'
import { LevelPicker } from './Level'
import { Prompt } from './Prompt'
import { noSuggestions } from '#/shared/noSuggestions'

function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!running) return
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [running])
  // Ved stans kan `now` være eldre enn klokka; elapsed() bruker da bare oppsamlet tid.
  return now
}

export function Oral() {
  const hydrated = useHydrated()
  const [round, setRound] = store.useStored<Round | null>('ui:runde', null)
  const [saved, setSaved] = useState<string | null>(null)
  const topic = round ? getTopic(round.topic) : undefined

  if (!hydrated) return <p className="muted">…</p>

  return (
    <div className="stack">
      {round && topic ? (
        <RoundView
          key={topic.id}
          round={round}
          topic={topic}
          setRound={setRound}
          onSaved={() => {
            setSaved(topic.id)
            setRound(null)
            scrollTo(0, 0)
          }}
        />
      ) : (
        <>
          {saved && (
            <p className="box notice" role="status">
              Lagret
            </p>
          )}
          <Start
            onStart={(r) => {
              setSaved(null)
              setRound(r)
            }}
          />
          <History />
        </>
      )}
    </div>
  )
}

function Start({ onStart }: { onStart: (r: Round) => void }) {
  const levels = useTopicLevels()
  const [weighted, setWeighted] = store.useStored('ui:vektet', false)
  return (
    <section className="box start">
      <Steps />
      <button
        type="button"
        className="btn btn-primary btn-lg"
        disabled={!topics.length}
        onClick={() => {
          const id = draw(topics.map((t) => t.id), levels, weighted)
          if (id) onStart(newRound(id, weighted))
        }}
      >
        Trekk tema
      </button>
      <label className="check">
        <input type="checkbox" checked={weighted} onChange={(e) => setWeighted(e.target.checked)} />
        <span>Oftere svake</span>
      </label>
    </section>
  )
}

const steps = { prep: '15 min', talk: 'Presenter', review: 'Vurder' } as const

/** Fasene i en runde. Forklarer også hva som skjer før man trekker. */
function Steps({ phase }: { phase?: Round['phase'] }) {
  return (
    <ol className="steps" aria-label="Faser">
      {(Object.keys(steps) as Round['phase'][]).map((p) => (
        <li key={p} aria-current={p === phase ? 'step' : undefined}>
          {steps[p]}
        </li>
      ))}
    </ol>
  )
}

type RoundProps = { round: Round; topic: Topic; setRound: (r: Round | null) => void; onSaved: () => void }

function RoundView({ round, topic, setRound, onSaved }: RoundProps) {
  const levels = useTopicLevels()
  const abort = () => confirm('Avbryte runden? Den blir ikke lagret.') && setRound(null)
  // Ny fase begynner øverst på siden.
  const go = (r: Round) => {
    setRound(r)
    scrollTo(0, 0)
  }

  return (
    <>
      <div className="row between">
        <Steps phase={round.phase} />
        <button type="button" className="btn btn-icon" onClick={abort} aria-label="Avbryt runden" title="Avbryt runden">
          <Icon name="close" />
        </button>
      </div>
      <div className={`topic-head a-${topic.area}`}>
        <span className="num">{topic.id}</span>
        <h2>{topic.title}</h2>
      </div>

      {round.phase === 'prep' && (
        <Timer clock={round.prep} limit={PREP_MS} onChange={(prep) => setRound({ ...round, prep })}>
          <button type="button" className="btn btn-primary" onClick={() => go(toTalk(round, Date.now()))}>
            Presenter
            <Icon name="right" />
          </button>
          {round.first === undefined ? (
            <button
              type="button"
              className="btn btn-icon"
              aria-label="Trekk på nytt (én gang)"
              title="Trekk på nytt (én gang)"
              disabled={topics.length < 2}
              onClick={() => {
                const id = draw(topics.map((t) => t.id).filter((id) => id !== topic.id), levels, round.weighted)
                if (id) go(redraw(round, id))
              }}
            >
              <Icon name="redraw" />
            </button>
          ) : (
            <span className="tag" title="Dette temaet må du svare på">2. trekk</span>
          )}
        </Timer>
      )}
      {round.phase === 'talk' && (
        <Timer clock={round.talk} onChange={(talk) => setRound({ ...round, talk })}>
          <button type="button" className="btn btn-primary" onClick={() => go(toReview(round, Date.now()))}>
            Fasit
            <Icon name="right" />
          </button>
        </Timer>
      )}

      <Prompt topic={topic} />

      {round.phase === 'review' && (
        <>
          <p className="small muted">
            Forberedt {formatTime(round.prep.acc / 1000)} · Presentert {formatTime(round.talk.acc / 1000)}
          </p>
          <Answer topic={topic} />
          <Questions topic={topic} />
          <Review round={round} topic={topic} setRound={setRound} onSaved={onSaved} />
        </>
      )}
    </>
  )
}

function Timer({ clock, limit, onChange, children }: { clock: Clock; limit?: number; onChange: (c: Clock) => void; children: React.ReactNode }) {
  const running = clock.startedAt !== null
  const now = useNow(running)
  const used = elapsed(clock, now)
  const left = limit === undefined ? null : limit - used
  const over = left !== null && left <= 0
  // Nedtellingen rundes opp, så den starter på 15:00 og er 0:00 først når tiden er ute.
  const text = formatTime(left === null ? used / 1000 : Math.ceil(Math.max(0, left) / 1000))
  return (
    <section className={`box timer ${over ? 'timer-over' : ''}`}>
      <div>
        <p className="clock" role="timer" aria-label={limit === undefined ? 'Tid brukt' : 'Tid igjen'}>
          {text}
        </p>
        {over && <p role="status">Tiden er ute</p>}
      </div>
      <div className="row">
        {!over && (
          <button
            type="button"
            className="btn btn-icon"
            aria-label={running ? 'Stopp klokka' : 'Start klokka'}
            title={running ? 'Stopp klokka' : 'Start klokka'}
            onClick={() => onChange(running ? stopClock(clock, Date.now()) : startClock(clock, Date.now()))}
          >
            <Icon name={running ? 'pause' : 'play'} />
          </button>
        )}
        {children}
      </div>
    </section>
  )
}

function Review({ round, topic, setRound, onSaved }: RoundProps) {
  const levels = useTopicLevels()
  const ready = isScored(round)
  return (
    <section className="box box-key">
      <h2 className="sr-only">Vurder deg selv</h2>
      <div className="scores">
        {criterionKeys.map((k) => (
          <div key={k} role="group" aria-label={criteria[k].name} title={criteria[k].hint}>
            <strong>{criteria[k].name}</strong>
            <div className="picker">
              {([1, 2, 3] as Score[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`picker-btn lvl-${s - 1}`}
                  aria-label={`${s} ${scoreNames[s]}`}
                  title={scoreNames[s]}
                  aria-pressed={round.scores[k] === s}
                  onClick={() => setRound({ ...round, scores: { ...round.scores, [k]: s } })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="field">
          <textarea {...noSuggestions} id="forsok-notat" aria-label="Notat" placeholder="Notat" className="input" rows={2} value={round.note} onChange={(e) => setRound({ ...round, note: e.target.value })} />
        </div>
        <div>
          <strong>Temaet</strong>
          <LevelPicker label="Hvor godt kan du temaet?" level={levels[topic.id]} onChange={(l) => setTopicLevel(topic.id, l)} />
        </div>
      </div>
      <button
        type="button"
        className="btn btn-primary btn-lg"
        disabled={!ready}
        onClick={() => {
          const { bredde, dybde, kommunikasjon } = round.scores
          if (!bredde || !dybde || !kommunikasjon) return
          const note = round.note.trim()
          store.log<Attempt>('attempt', { topic: topic.id, bredde, dybde, kommunikasjon, ...(note && { note }) })
          trackOralDone(round, { bredde, dybde, kommunikasjon })
          onSaved()
        }}
      >
        Lagre
      </button>
    </section>
  )
}

function History() {
  const events = store.useRows<Attempt & { type: string }>('events')
  const attempts = events.filter((e) => e.type === 'attempt').reverse()
  if (!attempts.length) return null
  return (
    <section className="box">
      <h2 className="sr-only">Tidligere forsøk</h2>
      <ul className="history">
        {attempts.map((a) => {
          const t = getTopic(a.topic)
          return (
            <li key={a.id}>
              <p>
                <strong>{t ? <Link to="/ttt4265/tema/$id" params={{ id: t.id }}>{`${t.id}. ${t.title}`}</Link> : `Tema ${a.topic}`}</strong>{' '}
                <span className="small muted">
                  {new Date(a.updatedAt).toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </p>
              <p className="row">
                {criterionKeys.map((k) => (
                  <span key={k} className={`lvl lvl-${a[k] - 1}`} title={`${criteria[k].name}: ${scoreNames[a[k]]}`}>
                    {criteria[k].name[0]}
                    <span className="sr-only">{criteria[k].name.slice(1)}</span> {a[k]}
                  </span>
                ))}
              </p>
              {a.note && <p className="comment-text">{a.note}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

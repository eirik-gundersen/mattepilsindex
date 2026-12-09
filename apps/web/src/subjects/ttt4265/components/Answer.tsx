// Fasiten til et samtaletema, og oppfølgingsspørsmålene med skjulte svar.
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Tex, texToHtml } from '#/shared/components/Tex'
import type { Topic } from '../data/types'
import { trackQuestionRated } from '../lib/analytics'
import { setQuestionLevel, useQuestionLevels } from '../lib/levels'
import { useReveal } from '#/shared/sidenotes/reveal'
import { questionKey } from '../lib/store'
import { hasOwnQuestionFigure } from './figures'
import { Icon } from './Icon'
import { LevelIcon, LevelPicker } from './Level'
import { Md } from '#/shared/components/Md'
import { QuestionContext } from './QuestionContext'

export function Answer({ topic }: { topic: Topic }) {
  return (
    <div className="stack" data-note-page={`/tema/${topic.id}`}>
      <section className="box box-key">
        <h2 className="sr-only">Kort svar</h2>
        <Md>{topic.short}</Md>
      </section>
      {topic.outline.length > 0 && (
        <section className="box">
          <h2 className="h2">Disposisjon</h2>
          <ol className="talk">
            {topic.outline.map((o, i) => (
              <li key={i}>
                <h3 className="h3">
                  <Tex>{o.title}</Tex>
                </h3>
                <Md>{o.body}</Md>
              </li>
            ))}
          </ol>
        </section>
      )}
      {topic.board.length > 0 && (
        <section className="box">
          <h2 className="h2">Tavla</h2>
          <ul className="list">
            {topic.board.map((b, i) => (
              <li key={i}>
                <Md>{b}</Md>
              </li>
            ))}
          </ul>
        </section>
      )}
      {topic.formulas.length > 0 && (
        <section className="box">
          <h2 className="h2">Formler</h2>
          <Formulas list={topic.formulas.filter((f) => !f.extra)} />
          {topic.formulas.some((f) => f.extra) && (
            <details className="more">
              <summary>Trengs ikke utenat</summary>
              <Formulas list={topic.formulas.filter((f) => f.extra)} />
            </details>
          )}
        </section>
      )}
      {topic.pitfalls.length > 0 && (
        <section className="box">
          <h2 className="h2">Fallgruver</h2>
          <ul className="list">
            {topic.pitfalls.map((p, i) => (
              <li key={i}>
                <Md>{p}</Md>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Formulas({ list }: { list: Topic['formulas'] }) {
  return (
    <dl className="formulas">
      {list.map((f, i) => (
        <div key={i}>
          <dt>
            <Tex>{f.name}</Tex>
          </dt>
          <dd dangerouslySetInnerHTML={{ __html: texToHtml(`$$${f.tex}$$`) }} />
        </div>
      ))}
    </dl>
  )
}

/** Trykk på et spørsmål for å se svaret. Vurderingen kommer først når svaret er åpent. */
export function Questions({ topic }: { topic: Topic }) {
  const levels = useQuestionLevels()
  const [open, setOpen] = useState<string[]>([])
  useReveal((section) => {
    const q = topic.questions.find((x) => section === `svar-${x.id}`)
    if (q) setOpen((p) => (p.includes(q.id) ? p : [...p, q.id]))
  })
  if (!topic.questions.length) return null
  return (
    <section className="box" data-note-page={`/tema/${topic.id}`}>
      <div className="row between">
        <h2 className="h2">Spørsmål</h2>
        <Link to="/ttt4265/ov" search={{ modus: 'sporsmal', utvalg: `tema:${topic.id}` }} className="btn btn-icon" aria-label="Øv på spørsmålene" title="Øv på spørsmålene">
          <Icon name="practice" />
        </Link>
      </div>
      <QuestionContext topic={topic} figure={hasOwnQuestionFigure(topic.id)} />
      <ol className="questions">
        {topic.questions.map((q) => {
          const key = questionKey(topic.id, q.id)
          const shown = open.includes(q.id)
          return (
            <li key={q.id}>
              <button
                type="button"
                className="q-btn"
                aria-expanded={shown}
                aria-controls={shown ? `svar-${q.id}` : undefined}
                onClick={() => setOpen((p) => (shown ? p.filter((x) => x !== q.id) : [...p, q.id]))}
              >
                <LevelIcon level={levels[key]} />
                <Md>{q.q}</Md>
                <Icon name="down" />
              </button>
              {shown && (
                <div className="q-answer" id={`svar-${q.id}`}>
                  <Md>{q.a}</Md>
                  <LevelPicker label="Hvor godt kan du det?" level={levels[key]} onChange={(l) => {
                      setQuestionLevel(key, l)
                      trackQuestionRated(topic.id, q.id, l, 'liste')
                    }} />
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

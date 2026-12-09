// Én eksamensoppgave med flervalg, sammenligning av svar og egenvurdering.
import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useReveal } from '#/shared/sidenotes/reveal'
import { useHydrated } from '#/shared/state/store'
import { problemAnchor, type ProblemRef } from '../data/exams'
import { topicNames } from '../data/topics'
import type { Problem, Section } from '../data/types'
import { usePracticeShortcuts } from '../lib/practice-shortcuts'
import { setProblemLevel, store, type AnswerState, type ChoiceEvent, type Level, type ProblemState } from '../lib/store'
import { AskAI, askPrompt } from './AskAI'
import { AnswerFields, MyAnswer } from './MyAnswer'
import { LevelPicker } from './ui'

const kindName = { svar: 'svar', forklar: 'forklar', flervalg: 'flervalg' } as const

export function ProblemCard({
  p,
  withSource,
  hidden,
  answer,
  onNext,
  onRated,
  locked,
}: {
  p: ProblemRef
  withSource?: boolean
  hidden?: boolean
  answer?: { open: boolean; setOpen: (open: boolean) => void }
  onNext?: () => void
  onRated?: () => void
  /** Eksamen på tid pågår: fasiten og sjekk av flervalg er låst. */
  locked?: boolean
}) {
  const hydrated = useHydrated()
  const row = store.useRow<ProblemState>('problems', p.key)
  const savedAnswer = store.useRow<AnswerState>('answers', p.key)
  const hasText = hydrated && !!savedAnswer?.text?.trim()
  const [localOpen, setLocalOpen] = useState(false)
  // Svaret du redigerer mens fasiten er åpen, så det lukkes når øvingen bytter oppgave.
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const open = !locked && (answer?.open ?? localOpen)
  const { problem, exam } = p
  const fields = problem.fields
  // Forklaringer og svar uten felt får tekstboksen. Den er åpen, bortsett fra når svaret vises ved siden av fasiten.
  const textBox = !fields && problem.kind !== 'flervalg'
  const writing = textBox && (!open || !hasText || editingKey === p.key)
  const comparing = textBox && open && hasText && !writing
  // Når fasiten åpnes, vises svaret ferdig formatert ved siden av den.
  useEffect(() => setEditingKey(null), [open])
  const setOpen = answer?.setOpen ?? setLocalOpen
  const toggleAnswer = () => {
    if (!locked) setOpen(!open)
  }
  const rate = (level: Level | undefined) => {
    if (level !== row?.level) setProblemLevel(p.key, level)
    if (level !== undefined) onRated?.()
  }
  usePracticeShortcuts(hydrated ? onNext : undefined, toggleAnswer, rate)
  // Et sidenotat i fasiten kan bare vises når fasiten er åpen (src/shared/sidenotes).
  useReveal((section) => {
    if (section === `svar-${p.key}` && !locked) setOpen(true)
  })

  const myAnswer = (
    <MyAnswer
      key={p.key}
      refKey={p.key}
      row={hydrated ? savedAnswer : undefined}
      editing={writing}
      onEdit={() => setEditingKey(p.key)}
      onDone={open && hasText ? () => setEditingKey(null) : undefined}
    />
  )

  const levelPicker = (
    <LevelPicker
      label={comparing ? 'Hvordan gikk det?' : `Hvor godt kan du oppgave ${problem.id}?`}
      level={hydrated ? row?.level : undefined}
      disabled={!hydrated}
      onChange={rate}
    />
  )

  return (
    <article
      className={`sunken prob stack${hidden ? ' ux-hidden' : ''}`}
      id={problemAnchor(problem.id)}
      style={{ gap: 10 }}
      aria-labelledby={`h-${problemAnchor(problem.id)}`}
      data-note-page={`/eksamen/${exam.id}`}
    >
      <div className="prob-head">
        <h3 className="prob-num" id={`h-${problemAnchor(problem.id)}`}>
          {withSource ? `${exam.id.toUpperCase()} ${problem.id}` : problem.id}
        </h3>
        {problem.points != null && <span className="prob-pts">{problem.points} p</span>}
        <Link to="/tdt4160/tema/$id" params={{ id: problem.topic }} className="tag">
          T{problem.topic} {topicNames[problem.topic]}
        </Link>
        <span className="tag">{kindName[problem.kind]}</span>
        {problem.outOfScope && <span className="oos" title={problem.outOfScope}>Utenfor pensum</span>}
      </div>

      <Md>{problem.q}</Md>
      {problem.kind === 'flervalg' && problem.choices && <Choices refKey={p.key} problem={problem} locked={locked} onCheck={() => setOpen(true)} />}
      {textBox && writing && myAnswer}
      {fields && <AnswerFields key={p.key} refKey={p.key} fields={fields} row={hydrated ? savedAnswer : undefined} showFasit={open} />}

      <div className="row">
        {locked ? (
          <span className="muted">Fasit når du har levert</span>
        ) : (
          <button type="button" className="btn" aria-expanded={open} onClick={toggleAnswer}>
            {open ? 'Skjul fasit' : 'Vis fasit'}
          </button>
        )}
        {!locked && <AskAI label={`oppgave ${problem.id}`} prompt={askPrompt(`/eksamen/${exam.id}`, `oppgave ${problem.id} (${exam.title})`, problem.q)} />}
        {!locked && aboutControl(problem) && (
          <Link to="/tdt4160/datasti" search={{ modus: 'kontroll' }} className="ask-ai-btn" title="Øv på kontrollsignalene i et interaktivt diagram">
            Øv i datastien
          </Link>
        )}
        <span style={{ flex: 1 }} />
        {!comparing && levelPicker}
      </div>

      <div className={comparing ? 'my-answer-comparison' : 'my-answer-flow'}>
        {textBox && !writing && myAnswer}
        {open && (problem.answer || problem.explain) && (
          <div className="answer" id={`svar-${p.key}`}>
            {problem.answer && (
              <>
                <span className="answer-label">{fields ? 'Fra sensorveiledningen' : 'Fasit'}</span>
                <Md>{problem.answer}</Md>
              </>
            )}
            {problem.explain && (
              <>
                <span className="answer-label">Fremgangsmåte</span>
                <Md>{problem.explain}</Md>
              </>
            )}
          </div>
        )}
      </div>
      {comparing && (
        <div className="row my-answer-rating">
          <span>Hvordan gikk det?</span>
          {levelPicker}
        </div>
      )}
    </article>
  )
}

function Choices({ refKey, problem, locked, onCheck }: { refKey: string; problem: Problem; locked?: boolean; onCheck: () => void }) {
  const choices = problem.choices ?? []
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [checked, setChecked] = useState(false)
  const multi = choices.filter((c) => c.correct).length !== 1
  const name = `c-${refKey}`

  const check = () => {
    const ok = choices.every((c, i) => c.correct === picked.has(i))
    store.log<ChoiceEvent>('choice', { ref: refKey, ok })
    setChecked(true)
    onCheck()
  }

  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend className="sr-only">Alternativer{multi ? ' (ett eller flere)' : ''}</legend>
      <ul className="choices">
        {choices.map((c, i) => {
          const mark = checked ? (c.correct ? 'right' : picked.has(i) ? 'wrong' : '') : ''
          return (
            <li key={i}>
              <label className={`choice ${mark}`}>
                <input
                  type={multi ? 'checkbox' : 'radio'}
                  name={name}
                  checked={picked.has(i)}
                  onChange={(e) => {
                    setChecked(false)
                    setPicked((prev) => {
                      const next = new Set(multi ? prev : [])
                      if (e.target.checked) next.add(i)
                      else next.delete(i)
                      return next
                    })
                  }}
                />
                <Md>{c.text}</Md>
                {checked && c.correct && <span aria-label="riktig">✔</span>}
              </label>
            </li>
          )
        })}
      </ul>
      <div className="row" style={{ marginTop: 6 }}>
        {!locked && (
          <button type="button" className="btn btn-sm" onClick={check} disabled={!picked.size}>
            Sjekk
          </button>
        )}
        {multi && <span className="muted" style={{ fontSize: '0.8125rem' }}>Ett eller flere riktige</span>}
      </div>
    </fieldset>
  )
}

/** Feltet for antagelser etter seksjonen, som i Inspera. Ingen fasit eller vurdering, og det telles ikke. */
export function SectionAssumptions({ examId, section }: { examId: string; section: Section }) {
  const hydrated = useHydrated()
  const a = section.assumptions
  const row = store.useRow<AnswerState>('answers', a ? `${examId}:${a.id}` : '')
  if (!a) return null
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="muted" style={{ fontSize: '0.875rem' }}>
        {a.q} <span className="prob-pts">0 p</span>
      </span>
      <MyAnswer refKey={`${examId}:${a.id}`} row={hydrated ? row : undefined} editing onEdit={() => {}} placeholder="Antagelser til sensor, hvis du har noen." />
    </div>
  )
}

/** Det som gjelder alle deloppgavene i en seksjon: figur, tabeller, kode. */
export function SectionContext({ section }: { section: Section }) {
  if (!section.context) return null
  return (
    <div className="groupbox figure-win">
      <span className="legend">Figur</span>
      <Md>{section.context}</Md>
    </div>
  )
}

/** Oppgaver om kontrollsignalene i enkeltsykelprosessoren får en lenke til datastien. */
const aboutControl = (p: Problem) => p.topic === '3' && /RegWrite|ALUSrc|MemtoReg|kontrollsignal|kontrollord/i.test(p.q)

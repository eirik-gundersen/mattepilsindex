// Et kontrollspørsmål med svar bak en knapp og egenvurdering.
import { useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import type { Question } from '../data/types'
import { usePracticeShortcuts } from '../lib/practice-shortcuts'
import { questionKey, setQuestionLevel, store, type Level, type QuestionState } from '../lib/store'
import { AskAI, askPrompt } from './AskAI'
import { LevelPicker } from './ui'

export function QuestionItem({ topic, q, n, onNext, onRated }: { topic: string; q: Question; n: number; onNext?: () => void; onRated?: () => void }) {
  const hydrated = useHydrated()
  const key = questionKey(topic, q.id)
  const row = store.useRow<QuestionState>('questions', key)
  const [open, setOpen] = useState(false)
  const toggleAnswer = () => setOpen(!open)
  const rate = (level: Level | undefined) => {
    if (level !== row?.level) setQuestionLevel(key, level)
    if (level !== undefined) onRated?.()
  }
  usePracticeShortcuts(hydrated ? onNext : undefined, toggleAnswer, rate)
  return (
    <div className="qa" id={`q-${q.id}`}>
      <div className="qa-q">
        <span className="qa-num">
          {n}.
        </span>
        <Md>{q.q}</Md>
      </div>
      <div className="row">
        <button type="button" className="btn btn-sm" aria-expanded={open} onClick={toggleAnswer}>
          {open ? 'Skjul svar' : 'Vis svar'}
        </button>
        <AskAI label={`spørsmål ${n}`} prompt={askPrompt(`/tema/${topic}`, `kontrollspørsmål ${n}`, q.q)} />
        <span style={{ flex: 1 }} />
        <LevelPicker label={`Hvor godt kan du spørsmål ${n}?`} level={hydrated ? row?.level : undefined} disabled={!hydrated} onChange={rate} />
      </div>
      {open && (
        <div className="answer">
          <Md>{q.a}</Md>
        </div>
      )}
    </div>
  )
}

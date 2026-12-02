// Et kontrollspørsmål med svar bak en knapp og egenvurdering.
import { useState } from 'react'
import { Md } from '#/shared/components/Md'
import { useHydrated } from '#/shared/state/store'
import type { Question } from '../data/types'
import { questionKey, setQuestionLevel, store, type QuestionState } from '../lib/store'
import { LevelPicker } from './ui'

export function QuestionItem({ topic, q, n }: { topic: string; q: Question; n: number }) {
  const hydrated = useHydrated()
  const key = questionKey(topic, q.id)
  const row = store.useRow<QuestionState>('questions', key)
  const [open, setOpen] = useState(false)
  return (
    <div className="qa" id={`q-${q.id}`}>
      <div className="qa-q">
        <span className="pixel" style={{ fontSize: '1.25rem', lineHeight: 1.2 }}>
          {n}.
        </span>
        <Md>{q.q}</Md>
      </div>
      <div className="row">
        <button type="button" className="btn btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Skjul svar' : 'Vis svar'}
        </button>
        <span style={{ flex: 1 }} />
        <LevelPicker label={`Hvor godt kan du spørsmål ${n}?`} level={hydrated ? row?.level : undefined} disabled={!hydrated} onChange={(l) => setQuestionLevel(key, l)} />
      </div>
      {open && (
        <div className="answer">
          <Md>{q.a}</Md>
        </div>
      )}
    </div>
  )
}

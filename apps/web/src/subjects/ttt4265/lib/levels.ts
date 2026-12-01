// Egenvurdering av temaer og spørsmål: lesing, skriving og opptelling.
import { useMemo } from 'react'
import { useHydrated } from '#/shared/state/store'
import type { Topic } from '../data/types'
import { questionKey, store, type Level, type QuestionState, type TopicState } from './store'

export type Levels = Record<string, Level | undefined>

const toLevels = (rows: { id: string; level?: Level }[]): Levels => Object.fromEntries(rows.map((r) => [r.id, r.level]))

const NONE: Levels = {}

/** Nivå per tema. Tomt til siden er hydrert. */
export function useTopicLevels(): Levels {
  const hydrated = useHydrated()
  const rows = store.useRows<TopicState>('topics')
  return useMemo(() => (hydrated ? toLevels(rows) : NONE), [hydrated, rows])
}

/** Nivå per spørsmål, med questionKey som nøkkel. Tomt til siden er hydrert. */
export function useQuestionLevels(): Levels {
  const hydrated = useHydrated()
  const rows = store.useRows<QuestionState>('questions')
  return useMemo(() => (hydrated ? toLevels(rows) : NONE), [hydrated, rows])
}

export const setTopicLevel = (topic: string, level: Level | undefined) => store.put<TopicState>('topics', topic, { level })
export const setQuestionLevel = (key: string, level: Level | undefined) => store.put<QuestionState>('questions', key, { level })

/** Hvor mange av spørsmålene i temaet som er «Kan». */
export const knownCount = (t: Topic, levels: Levels) => t.questions.filter((q) => levels[questionKey(t.id, q.id)] === 2).length

export const LEVELS: Level[] = [0, 1, 2]
export const levelSlug = (level: Level | undefined) => (level === undefined ? 'none' : String(level))

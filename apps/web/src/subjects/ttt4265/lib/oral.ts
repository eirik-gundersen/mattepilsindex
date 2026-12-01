// Muntlig øving: en runde går trekk → forberedelse → presentasjon → fasit og vurdering.
import type { Level } from './store'
import { newClock, startClock, stopClock, type Clock } from './time'

export const PREP_MS = 15 * 60 * 1000

export type Score = 1 | 2 | 3
export const criteria = {
  bredde: { name: 'Bredde', hint: 'Fikk du med alle delene av temaet?' },
  dybde: { name: 'Dybde', hint: 'Forklarte du hvorfor, ikke bare hva?' },
  kommunikasjon: { name: 'Kommunikasjon', hint: 'Var det ryddig, og brukte du tavla?' },
} as const
export type Criterion = keyof typeof criteria
export const criterionKeys = Object.keys(criteria) as Criterion[]
export const scoreNames: Record<Score, string> = { 1: 'Svak', 2: 'Grei', 3: 'God' }

export type Round = {
  topic: string
  phase: 'prep' | 'talk' | 'review'
  /** Temaet som ble trukket først, hvis det ble trukket på nytt. */
  first?: string
  weighted: boolean
  prep: Clock
  talk: Clock
  scores: Partial<Record<Criterion, Score>>
  note: string
}

const weight = (l: Level | undefined) => (l === 0 ? 5 : l === undefined ? 4 : l === 1 ? 3 : 1)

/** Trekker en id. Vektet trekning gir temaer man kan dårlig større sjanse. null hvis det ikke er noe å trekke. */
export function draw(ids: string[], levels: Record<string, Level | undefined>, weighted: boolean, random = Math.random): string | null {
  const weights = ids.map((id) => (weighted ? weight(levels[id]) : 1))
  let left = random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < ids.length; i++) {
    left -= weights[i]
    if (left < 0) return ids[i]
  }
  return ids.at(-1) ?? null
}

export const newRound = (topic: string, weighted: boolean): Round => ({
  topic,
  phase: 'prep',
  weighted,
  prep: newClock(),
  talk: newClock(),
  scores: {},
  note: '',
})

/** Nytt trekk: bare én gang, og klokka begynner på nytt. */
export const redraw = (r: Round, topic: string): Round => (r.first !== undefined ? r : { ...newRound(topic, r.weighted), first: r.topic })

export const toTalk = (r: Round, now: number): Round => ({ ...r, phase: 'talk', prep: stopClock(r.prep, now), talk: startClock(r.talk, now) })
export const toReview = (r: Round, now: number): Round => ({ ...r, phase: 'review', talk: stopClock(r.talk, now) })
export const isScored = (r: Round) => criterionKeys.every((k) => r.scores[k] !== undefined)

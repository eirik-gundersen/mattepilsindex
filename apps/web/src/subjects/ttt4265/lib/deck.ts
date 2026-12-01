// Bunken med spørsmål. Et utvalg er «alle», «omrade:<område>» eller «tema:<id>».
import { areas, type Area, type Question, type Topic } from '../data/types'
import { questionKey, type Level } from './store'

export type Card = { key: string; topic: Topic; question: Question }
export type Deck = { utvalg: string; order: string[]; pos: number; ratings: Record<string, Level> }

export function selectCards(topics: Topic[], utvalg: string, onlyWeak: boolean, levels: Record<string, Level | undefined>): Card[] {
  const [kind, value] = utvalg.split(':')
  return topics
    .filter((t) => (kind === 'omrade' ? t.area === value : kind === 'tema' ? t.id === value : true))
    .flatMap((topic) => topic.questions.map((question) => ({ key: questionKey(topic.id, question.id), topic, question })))
    .filter((c) => !onlyWeak || levels[c.key] !== 2)
}

export function shuffle<T>(list: T[], random = Math.random): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export const newDeck = (utvalg: string, keys: string[]): Deck => ({ utvalg, order: shuffle(keys), pos: 0, ratings: {} })

export function rate(deck: Deck, key: string, level: Level): Deck {
  return { ...deck, pos: deck.pos + 1, ratings: { ...deck.ratings, [key]: level } }
}

export function isUtvalg(s: unknown, topics: Topic[]): s is string {
  if (typeof s !== 'string') return false
  if (s === 'alle') return true
  const [kind, value] = s.split(':')
  return kind === 'omrade' ? Object.hasOwn(areas, value as Area) : kind === 'tema' && topics.some((t) => t.id === value)
}

// Sjekker at flashkortene henger sammen med innholdet de er laget av.
import { expect, test } from 'bun:test'
import { deckCount, decks, flashcards } from './flashcards'
import { getTopic, topicIds } from './topics'

test('flashkortene har unike id-er og gyldig tema', () => {
  const ids = flashcards.map((c) => c.id)
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  expect(flashcards.filter((c) => !(topicIds as string[]).includes(c.topic))).toEqual([])
})

test('alle bunkene har kort med forside og bakside', () => {
  for (const d of decks) expect(deckCount(d.id)).toBeGreaterThan(0)
  expect(flashcards.filter((c) => !c.front.trim() || !c.back.trim())).toEqual([])
})

test('spørsmålskortene peker på et kontrollspørsmål som finnes', () => {
  const missing = flashcards
    .filter((c) => c.question)
    .filter((c) => {
      const t = getTopic(c.question!.topic)
      return !t?.questions.some((q) => q.id === c.question!.id)
    })
    .map((c) => c.id)
  expect(missing).toEqual([])
})

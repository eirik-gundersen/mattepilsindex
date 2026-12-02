import { expect, test } from 'bun:test'
import { MAX_LENGTH, SEED_PATTERN, cleanText, nameFromSeed, newSeed, within } from './rules'

test('navnet følger id-en, og nye id-er er gyldige', () => {
  const seed = newSeed()
  expect(seed).toMatch(SEED_PATTERN)
  expect(nameFromSeed(seed)).toBe(nameFromSeed(seed))
  expect(nameFromSeed(seed)).toMatch(/^\S+ \S+$/)
  const names = new Set(Array.from({ length: 300 }, () => nameFromSeed(newSeed())))
  expect(names.size).toBeGreaterThan(200)
})

test('teksten blir én ren linje, og tom eller for lang avvises', () => {
  expect(cleanText('  hei\n\npå\tdeg  ')).toBe('hei på deg')
  expect(cleanText('a‮b')).toBe('a b')
  expect(cleanText('   ')).toBeNull()
  expect(cleanText(42)).toBeNull()
  expect(cleanText('x'.repeat(MAX_LENGTH))).toHaveLength(MAX_LENGTH)
  expect(cleanText('x'.repeat(MAX_LENGTH + 1))).toBeNull()
})

test('bare tidspunkter innenfor vinduet teller', () => {
  expect(within([0, 5_000, 9_000], 10_000, 6_000)).toEqual([5_000, 9_000])
})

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

test('snapshots vaskes: trygge adresser, tittel som tekst, for store avvises', async () => {
  const { cleanSnapshot } = await import('./rules')
  const { MAX_SNAPSHOT_BYTES } = await import('./snapshot')
  const page = cleanSnapshot({
    title: '  Min\nside ',
    blocks: [
      { type: 'paragraph', content: [{ type: 'link', href: 'javascript:alert(1)', content: [] }, { type: 'link', href: 'https://ntnu.no' }] },
      { type: 'image', props: { url: 'fil:abc' } },
      { type: 'image', props: { url: 'data:image/png;base64,AAAA' } },
    ],
  })
  expect(page?.title).toBe('Min side')
  const json = JSON.stringify(page)
  expect(json).not.toContain('javascript:')
  expect(json).not.toContain('fil:abc')
  expect(json).toContain('https://ntnu.no')
  expect(json).toContain('data:image/png;base64,AAAA')
  expect(cleanSnapshot({ title: 'x', blocks: [] })).toBeNull()
  expect(cleanSnapshot({ title: 'x', blocks: ['y'.repeat(MAX_SNAPSHOT_BYTES)] })).toBeNull()
})

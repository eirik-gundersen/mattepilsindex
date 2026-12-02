import { expect, test } from 'bun:test'
import { fileIdsIn, hasLocalChanges } from './client'
import { normalizeCode, formatCode, isSyncedKey } from './api'

test('bildene snapshoten peker på', () => {
  const data = { 'pages/a': { blocks: [{ props: { url: 'fil:mj3k2-abc123' } }, { props: { url: 'https://x' } }] }, 'pages/b': 'fil:mj3k2-abc123 fil:zz9-q1w2e3' }
  expect(fileIdsIn(data).sort()).toEqual(['mj3k2-abc123', 'zz9-q1w2e3'])
})

test('lokale endringer: nyere tidsstempel eller nøkler serveren ikke har', () => {
  expect(hasLocalChanges({ times: { a: 2 } }, { times: { a: 2 } })).toBe(false)
  expect(hasLocalChanges({ times: { a: 3 } }, { times: { a: 2 } })).toBe(true)
  expect(hasLocalChanges({ times: { b: 1 } }, { times: { a: 2 } })).toBe(true)
})

test('koden tåler bindestreker, små bokstaver og forvekslinger', () => {
  expect(normalizeCode('abcd-efgh-jkmn-pq0o')).toBe('ABCDEFGHJKMNPQ00')
  expect(normalizeCode('il11 2222 3333 4444')).toBe('1111222233334444')
  expect(normalizeCode('kort')).toBeNull()
  expect(normalizeCode('UUUU-UUUU-UUUU-UUUU')).toBeNull()
  expect(formatCode('ABCDEFGHJKMNPQRS')).toBe('ABCD-EFGH-JKMN-PQRS')
  expect(isSyncedKey('ui:chat')).toBe(false)
  expect(isSyncedKey('pages/a')).toBe(true)
})

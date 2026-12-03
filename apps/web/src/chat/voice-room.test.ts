import { expect, test } from 'bun:test'
import { MAX_VOICE } from './voice'
import { planPulls } from './voice-room'

test('beholder ønskede spor og fjerner spor fra dem som har gått ut', () => {
  const members = new Set(['meg', 'behold', 'fjern', 'ny'])
  expect(planPulls(
    ['meg', 'behold', 'borte', 'ny', 'ny', null, 3],
    [{ id: 'behold', mid: '1' }, { id: 'borte', mid: '2' }, { id: 'fjern', mid: '3' }],
    members,
    'meg',
  )).toEqual({ add: ['ny'], remove: ['2', '3'] })
})

test('setter tak etter filtrering og deduplisering', () => {
  const ids = Array.from({ length: MAX_VOICE + 1 }, (_, i) => String(i))
  expect(planPulls(['meg', 'ukjent', ids[0], ...ids], [], new Set(ids), 'meg'))
    .toEqual({ add: ids.slice(0, MAX_VOICE), remove: [] })
})

test('en tom ønskeliste lukker alle spor', () => {
  expect(planPulls([], [{ id: 'a', mid: '0' }], new Set(['a']), 'meg'))
    .toEqual({ add: [], remove: ['0'] })
})

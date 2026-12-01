import { describe, expect, test } from 'bun:test'
import { filterState, gain } from './filterMap'

const ids = Array.from({ length: 21 }, (_, i) => String(i + 1))
const firstKnown = (k: number) => Object.fromEntries(ids.slice(0, k).map((id) => [id, 2 as const]))

describe('filterState', () => {
  test('ingenting vurdert: tomt platå, alle temaene dempet i nummerrekkefølge', () => {
    const s = filterState(ids, {})
    expect(gain(0.1, s.fc, s.n)).toBeGreaterThan(0.95)
    for (const id of ids) expect(gain(s.pos[id], s.fc, s.n)).toBeLessThan(0.5)
    expect([...ids].sort((a, b) => s.pos[a] - s.pos[b])).toEqual(ids)
  })

  test('Kan på platået, Usikker rundt knekken, resten dempet', () => {
    const s = filterState(ids, { '20': 2, '7': 2, '3': 1, '1': 0 })
    const g = (id: string) => gain(s.pos[id], s.fc, s.n)
    expect(g('7')).toBeGreaterThan(0.94)
    expect(g('20')).toBeGreaterThan(0.94)
    expect(g('3')).toBeCloseTo(Math.SQRT1_2, 5)
    expect(g('1')).toBeLessThan(0.5)
    expect(s.pos['1']).toBeLessThan(s.pos['2'])
  })

  test('platået vokser med det man kan, og alle punktene holder seg på aksen', () => {
    let fc = 0
    for (let k = 0; k <= 21; k++) {
      const s = filterState(ids, firstKnown(k))
      expect(s.fc).toBeGreaterThan(fc)
      fc = s.fc
      for (const id of ids) expect(s.pos[id] > 0 && s.pos[id] < 1).toBe(true)
    }
    const all = filterState(ids, firstKnown(21))
    expect(gain(all.pos['21'], all.fc, all.n)).toBeGreaterThan(0.95)
    const unsure = filterState(ids, Object.fromEntries(ids.map((id) => [id, 1 as const])))
    for (const id of ids) expect(unsure.pos[id]).toBeLessThan(1)
  })
})

import { describe, expect, test } from 'bun:test'
import { filterState, gain } from './filterMap'

const ids = Array.from({ length: 21 }, (_, i) => String(i + 1))

describe('filterState', () => {
  test('ingenting vurdert: alle linjene er dempet, i nummerrekkefølge', () => {
    const s = filterState(ids, {})
    expect(ids.map((id) => s.slot[id])).toEqual(ids.map((_, i) => i))
    expect(gain(0.5, s.fc, s.n)).toBeLessThan(0.5)
  })

  test('det man kan, kommer først og slipper gjennom, og resten dempes', () => {
    const s = filterState(ids, { '20': 2, '7': 2, '3': 1, '1': 0 })
    expect([s.slot['7'], s.slot['20'], s.slot['3'], s.slot['1'], s.slot['2']]).toEqual([0, 1, 2, 3, 4])
    const g = (id: string) => gain(s.slot[id] + 0.5, s.fc, s.n)
    expect(g('20')).toBeGreaterThan(0.9)
    expect(g('3')).toBeCloseTo(Math.SQRT1_2, 5)
    expect(g('1')).toBeLessThan(0.5)
  })

  test('båndbredden vokser med det man kan, til alt slipper gjennom', () => {
    const fcs = ids.map((_, k) => filterState(ids, Object.fromEntries(ids.slice(0, k + 1).map((id) => [id, 2 as const]))).fc)
    expect(fcs.every((f, i) => i === 0 || f > fcs[i - 1])).toBe(true)
    const all = filterState(ids, Object.fromEntries(ids.map((id) => [id, 2 as const])))
    expect(gain(20.5, all.fc, all.n)).toBeGreaterThan(0.9)
  })
})

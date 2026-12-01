import { describe, expect, test } from 'bun:test'
import { videos } from '../data/videos'
import { latest, nextUnseen, whenText } from './lastVideo'

describe('lastVideo', () => {
  test('velger den som sist ble åpnet, og hopper over ukjente og uåpnede', () => {
    expect(latest([])).toBeUndefined()
    expect(latest([{ id: 't1-1' }])).toBeUndefined()
    expect(latest([{ id: 't1-1', openedAt: 5 }, { id: 'ks1-2', openedAt: 9 }, { id: 'finnes-ikke', openedAt: 20 }, { id: 't2-1' }])).toEqual({ id: 'ks1-2', at: 9 })
  })

  test('neste usette', () => {
    expect(nextUnseen('t1-1', new Set(['t1-2']))?.id).toBe('t1-3')
    expect(nextUnseen('t1-12', new Set())?.id).toBe('t2-1')
    expect(nextUnseen(videos[videos.length - 1].id, new Set())).toBeUndefined()
  })

  test('tidspunkt', () => {
    const now = new Date(2026, 11, 2, 15, 0).getTime()
    expect(whenText(new Date(2026, 11, 2, 9, 5).getTime(), now)).toBe('i dag 09:05')
    expect(whenText(new Date(2026, 11, 1, 23, 59).getTime(), now)).toBe('i går 23:59')
    expect(whenText(new Date(2026, 10, 28, 12, 0).getTime(), now)).toContain('28. nov')
  })
})

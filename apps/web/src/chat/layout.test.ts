import { expect, test } from 'bun:test'
import { GROUP_MS, dayLabel, layoutRows } from './layout'
import type { ChatMessage } from './rules'

const now = new Date(2026, 11, 3, 12, 0).getTime()
const msg = (id: number, name: string, at: number, from = 'ttt4265'): ChatMessage => ({ id, name, text: `m${id}`, at, from })

test('samme person rett etter hverandre får ett navn, og ny dag får dato', () => {
  const yesterday = now - 86_400_000
  const rows = layoutRows(
    [
      msg(1, 'Lat Elg', yesterday),
      msg(2, 'Lat Elg', now - 60_000),
      msg(3, 'Lat Elg', now - 30_000),
      msg(4, 'Lat Elg', now - 20_000, 'tdt4160'),
      msg(5, 'Sur Hval', now - 10_000),
      msg(6, 'Sur Hval', now - 10_000 + GROUP_MS),
    ],
    now,
  )
  expect(rows.map((r) => r.head)).toEqual([true, true, false, true, true, true])
  expect(rows.map((r) => r.day ?? null)).toEqual(['I går', 'I dag', null, null, null, null])
})

test('datoer lenger tilbake', () => {
  expect(dayLabel(new Date(2026, 10, 2).getTime(), now)).toMatch(/2\. nov/)
  expect(dayLabel(new Date(2025, 10, 2).getTime(), now)).toMatch(/2025/)
})

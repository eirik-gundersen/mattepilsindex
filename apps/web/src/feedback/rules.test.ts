import { expect, test } from 'bun:test'
import { cleanText, LIMIT_WINDOW_MS, MAX_LENGTH, recent } from './rules'

test('teksten ryddes, og tom, for lang eller feil type avvises', () => {
  expect(cleanText('  hei\r\nder ')).toBe('hei\nder')
  expect(cleanText('x'.repeat(MAX_LENGTH))).toHaveLength(MAX_LENGTH)
  for (const bad of ['', ' \n ', 'x'.repeat(MAX_LENGTH + 1), null, undefined, 3, {}]) expect(() => cleanText(bad)).toThrow()
})

test('grensen teller bare det siste vinduet', () => {
  expect(recent([0, 1, LIMIT_WINDOW_MS], LIMIT_WINDOW_MS)).toEqual([1, LIMIT_WINDOW_MS])
})

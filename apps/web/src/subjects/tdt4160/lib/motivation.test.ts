import { expect, test } from 'bun:test'
import { COOLDOWN_MS, shouldShow, verdict, WINDOW_MS, type AnswerEvent } from './motivation'

const now = 10 * COOLDOWN_MS
const since = now - 5 * 60_000
const wrong = (t: number): AnswerEvent => ({ type: 'choice', ok: false, updatedAt: now - t })
const right = (t: number): AnswerEvent => ({ type: 'drill', ok: true, updatedAt: now - t })

test('feil, riktig og ikke et svar', () => {
  expect(verdict({ type: 'choice', ok: false, updatedAt: 0 })).toBe(false)
  expect(verdict({ type: 'drill', ok: true, updatedAt: 0 })).toBe(true)
  expect(verdict({ type: 'problem', level: 0, updatedAt: 0 })).toBe(false)
  expect(verdict({ type: 'problem', level: 1, updatedAt: 0 })).toBe(true)
  expect(verdict({ type: 'problem', level: null, updatedAt: 0 })).toBeUndefined()
  expect(verdict({ type: 'card', level: 0, updatedAt: 0 })).toBeUndefined()
})

test('tre feil på rad gir popup', () => {
  expect(shouldShow([wrong(3000), wrong(2000), wrong(1000)], { now, since, lastShown: 0 })).toBe(true)
  // «Kan ikke» på en eksamensoppgave teller som feil.
  expect(shouldShow([wrong(3000), { type: 'problem', level: 0, updatedAt: now - 2000 }, wrong(1000)], { now, since, lastShown: 0 })).toBe(true)
})

test('to feil, eller et riktig svar imellom, gir ingen popup', () => {
  expect(shouldShow([wrong(2000), wrong(1000)], { now, since, lastShown: 0 })).toBe(false)
  expect(shouldShow([wrong(4000), wrong(3000), right(2000), wrong(1000)], { now, since, lastShown: 0 })).toBe(false)
  // Hendelser som ikke er svar, bryter ikke rekka.
  expect(shouldShow([wrong(4000), { type: 'exam', updatedAt: now - 3000 }, wrong(2000), wrong(1000)], { now, since, lastShown: 0 })).toBe(true)
})

test('maks én gang i timen', () => {
  const three = [wrong(3000), wrong(2000), wrong(1000)]
  expect(shouldShow(three, { now, since, lastShown: now - 10 * 60_000 })).toBe(false)
  expect(shouldShow(three, { now, since, lastShown: now - COOLDOWN_MS })).toBe(true)
})

test('gamle feil gir ingen popup', () => {
  // Den siste feilen var før siden ble åpnet.
  expect(shouldShow([wrong(30 * 60_000), wrong(20 * 60_000), wrong(10 * 60_000)], { now, since, lastShown: 0 })).toBe(false)
  // Den første feilen er for lenge siden.
  expect(shouldShow([wrong(WINDOW_MS + 1000), wrong(2000), wrong(1000)], { now, since: 0, lastShown: 0 })).toBe(false)
})

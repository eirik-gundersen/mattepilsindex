// Formen på dataene i TDT4110. Fasitene i kodelesingen og løsningsforslagene er sjekket ved å kjøre dem i Python.
import { describe, expect, test } from 'bun:test'
import { exams } from './exams'
import { tasks } from './tasks'
import { topics, traces } from './topics'

describe('tdt4110-data', () => {
  test('temaene er 1–14 med unike id-er', () => {
    expect(topics.map((t) => t.num)).toEqual(topics.map((_, i) => i + 1))
    expect(new Set(topics.map((t) => t.id)).size).toBe(topics.length)
  })
  test('kodelesingen har unike nøkler og fasit', () => {
    expect(new Set(traces.map((t) => t.key)).size).toBe(traces.length)
    for (const t of traces) {
      expect(t.trace.code.trim().length).toBeGreaterThan(0)
      expect(t.trace.out.length).toBeGreaterThan(0)
    }
  })
  test('oppgavene peker på temaer som finnes og har tester', () => {
    const ids = new Set(topics.map((t) => t.id))
    expect(new Set(tasks.map((t) => t.id)).size).toBe(tasks.length)
    for (const t of tasks) {
      expect(t.tests.length).toBeGreaterThan(0)
      for (const id of t.topics) expect(ids.has(id)).toBe(true)
      expect(t.solution.startsWith(t.start.trim().split('\n')[0]) || t.solution.includes(t.start.trim().split('\n').at(-1)!)).toBe(true)
    }
  })
  test('eksamenene har unike id-er og minst én lenke', () => {
    expect(new Set(exams.map((e) => e.id)).size).toBe(exams.length)
    for (const e of exams) expect(e.sets.some((s) => s.q || s.lf)).toBe(true)
  })
})

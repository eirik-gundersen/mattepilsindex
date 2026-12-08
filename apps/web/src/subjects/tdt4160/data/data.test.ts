// Sjekker at innholdet henger sammen: id-er er unike, forekomstene finnes, flervalg har fasit.
import { expect, test } from 'bun:test'
import { exams, getProblem, problems } from './exams'
import { taskTypes } from './tasktypes'
import { topicIds, topics } from './topics'
import { examIds, fieldKey } from './types'

test('alle eksamenene og temaene er med', () => {
  expect(exams.map((e) => e.id)).toEqual([...examIds])
  expect(topics.map((t) => t.id)).toEqual(topicIds)
})

test('oppgavenøklene er unike og har gyldig tema', () => {
  const keys = problems.map((p) => p.key)
  expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([])
  for (const p of problems) expect(topicIds).toContain(p.problem.topic)
})

test('hver oppgave har tekst og fasit, svarfeltene har unike navn, og flervalg har minst ett riktig alternativ', () => {
  const bad = problems.filter((p) => {
    const q = p.problem
    if (!q.q.trim() || !(q.answer?.trim() || q.fields?.length)) return true
    if (q.fields) {
      const labels = q.fields.map(fieldKey)
      if (q.kind !== 'svar' || new Set(labels).size !== labels.length || q.fields.some((f) => !f.label.trim() || !f.answer.trim())) return true
    }
    if (q.kind === 'flervalg') return !q.choices?.length || !q.choices.some((c) => c.correct)
    return false
  })
  expect(bad.map((p) => p.key)).toEqual([])
})

test('follows peker på en tidligere oppgave i samme eksamen, som ikke selv følger en annen', () => {
  const bad = problems.filter((p) => {
    const parent = p.problem.follows && getProblem(`${p.exam.id}:${p.problem.follows}`)
    if (!p.problem.follows) return false
    return !parent || parent.problem.follows || problems.indexOf(parent) >= problems.indexOf(p)
  })
  expect(bad.map((p) => p.key)).toEqual([])
})

test('forekomstene i oppgavetypene finnes i eksamenene', () => {
  const missing = taskTypes.flatMap((t) => t.occ.filter((k) => !getProblem(k)).map((k) => `${t.id}: ${k}`))
  expect(missing).toEqual([])
})

test('oppgavetypene og spørsmålene har unike id-er', () => {
  const ids = taskTypes.map((t) => t.id)
  expect(ids.filter((k, i) => ids.indexOf(k) !== i)).toEqual([])
  for (const t of topics) {
    const qs = t.questions.map((q) => q.id)
    expect(qs.filter((k, i) => qs.indexOf(k) !== i)).toEqual([])
    for (const q of qs) expect(q).not.toMatch(/[./]/)
  }
})

test('ingen tekst har en backslash foran backtick (String.raw beholder den)', () => {
  const all = JSON.stringify([exams, topics, taskTypes])
  expect(all.includes('\\\\`')).toBe(false)
})

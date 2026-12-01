import { expect, test } from 'bun:test'
import { topics } from '../data/topics'
import type { Topic } from '../data/types'
import { isUtvalg, newDeck, rate, selectCards } from './deck'
import { draw, isScored, newRound, redraw, toReview, toTalk } from './oral'
import { elapsed, formatTime, newClock, parseTime, startClock, stopClock } from './time'

test('tidspunkt leses og skrives', () => {
  expect(parseTime('1:15')).toBe(75)
  expect(parseTime('75:00')).toBe(4500)
  expect(parseTime('1:01:15')).toBe(3675)
  expect(parseTime(' 0:05 ')).toBe(5)
  for (const bad of ['', '5', '1:75', '1:5', '1:75:00', 'a:bc', '-1:00']) expect(parseTime(bad)).toBeNull()
  expect(formatTime(75)).toBe('1:15')
  expect(formatTime(3675)).toBe('1:01:15')
  expect(formatTime(-3)).toBe('0:00')
})

test('klokka går videre fra lagret start og kan stoppes', () => {
  let c = startClock(newClock(), 1000)
  expect(elapsed(c, 4000)).toBe(3000)
  expect(startClock(c, 9000)).toBe(c)
  c = stopClock(c, 5000)
  expect(elapsed(c, 99_000)).toBe(4000)
  expect(elapsed(startClock(c, 10_000), 11_000)).toBe(5000)
})

test('trekning: lik sannsynlighet og vekt mot det man kan dårligst', () => {
  expect(draw([], {}, false)).toBeNull()
  expect(draw(['1', '2'], {}, false, () => 0.49)).toBe('1')
  expect(draw(['1', '2'], {}, false, () => 0.51)).toBe('2')
  expect(draw(['1', '2'], { '1': 2, '2': 0 }, true, () => 0.2)).toBe('2')
  expect(draw(['1', '2'], { '1': 2, '2': 0 }, true, () => 0.1)).toBe('1')
})

test('ett nytt trekk, og runden går gjennom fasene', () => {
  let r = redraw(newRound('1', false), '2')
  expect([r.topic, r.first]).toEqual(['2', '1'])
  expect(redraw(r, '3').topic).toBe('2')
  r = toReview(toTalk(r, 1000), 61_000)
  expect(r.phase).toBe('review')
  expect(elapsed(r.talk, 99_999)).toBe(60_000)
  expect(isScored(r)).toBe(false)
  expect(isScored({ ...r, scores: { bredde: 1, dybde: 2, kommunikasjon: 3 } })).toBe(true)
})

test('bunken: utvalg, bare det jeg ikke kan, og vurdering', () => {
  const t = (id: string, area: Topic['area']) => ({ id, area, questions: [{ id: 'a', q: '', a: '' }, { id: 'b', q: '', a: '' }] }) as Topic
  const topics = [t('1', 'filter'), t('2', 'system')]
  const keys = (u: string, weak = false) => selectCards(topics, u, weak, { '1.a': 2, '1.b': 1 }).map((c) => c.key)
  expect(keys('alle')).toEqual(['1.a', '1.b', '2.a', '2.b'])
  expect(keys('omrade:system')).toEqual(['2.a', '2.b'])
  expect(keys('tema:1', true)).toEqual(['1.b'])
  expect(isUtvalg('tema:2', topics)).toBe(true)
  expect(isUtvalg('tema:9', topics)).toBe(false)
  expect(isUtvalg('omrade:toString', topics)).toBe(false)
  const d = newDeck('alle', keys('alle'))
  expect([...d.order].sort()).toEqual(keys('alle'))
  expect(rate(d, '1.a', 0)).toMatchObject({ pos: 1, ratings: { '1.a': 0 } })
})

test('hvert tema forklarer det spørsmålene bygger på', () => {
  for (const t of topics) expect(t.given.length, `tema ${t.id}`).toBeGreaterThan(40)
})

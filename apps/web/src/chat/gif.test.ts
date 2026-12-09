import { expect, test } from 'bun:test'
import { normalizeQuery, parseGiphy } from './giphy'
import { cleanGif, gifStill, gifUrl } from './rules'

test('en GIF fra nettleseren sjekkes: bare id og heltallsstørrelse', () => {
  expect(cleanGif({ id: 'aQQ0V6tr9DsCA', w: 200, h: 150 })).toEqual({ id: 'aQQ0V6tr9DsCA', w: 200, h: 150 })
  // Ekstra felt følger ikke med.
  expect(cleanGif({ id: 'aQQ0V6tr9DsCA', w: 200, h: 150, url: 'https://evil.example/x.gif' })).toEqual({ id: 'aQQ0V6tr9DsCA', w: 200, h: 150 })
  expect(cleanGif({ id: '../../x', w: 200, h: 150 })).toBeNull()
  expect(cleanGif({ id: 'https://evil.example/x.gif', w: 200, h: 150 })).toBeNull()
  expect(cleanGif({ id: 'aQQ0V6tr9DsCA', w: 200.5, h: 150 })).toBeNull()
  expect(cleanGif({ id: 'aQQ0V6tr9DsCA', w: 0, h: 150 })).toBeNull()
  expect(cleanGif({ id: 'aQQ0V6tr9DsCA', w: '200', h: 150 })).toBeNull()
  expect(cleanGif(null)).toBeNull()
})

test('adressen lages bare ut fra id-en', () => {
  expect(gifUrl('aQQ0V6tr9DsCA')).toBe('https://media.giphy.com/media/aQQ0V6tr9DsCA/200w.webp')
  expect(gifStill('aQQ0V6tr9DsCA')).toBe('https://media.giphy.com/media/aQQ0V6tr9DsCA/200w_s.gif')
})

test('svaret fra GIPHY: id, størrelse og tittel uten « GIF» og « by …»', () => {
  const body = {
    data: [
      { id: 'aQQ0V6tr9DsCA', title: 'Exam GIF', images: { fixed_width: { width: '200', height: '150' } } },
      { id: 'MqHkqekNL811K', title: 'Studying Cat GIF by Mashable', images: { fixed_width: { width: '200', height: '112' } } },
      { id: 'bad id!', title: 'x', images: { fixed_width: { width: '200', height: '100' } } },
      { id: 'NoSizeAtAll1', title: 'x', images: {} },
    ],
  }
  expect(parseGiphy(body)).toEqual([
    { id: 'aQQ0V6tr9DsCA', w: 200, h: 150, title: 'Exam' },
    { id: 'MqHkqekNL811K', w: 200, h: 112, title: 'Studying Cat' },
  ])
  expect(parseGiphy({})).toEqual([])
})

test('søket caches likt uansett store bokstaver og mellomrom', () => {
  expect(normalizeQuery('  Eksamen   STRESS ')).toBe('eksamen stress')
  expect(normalizeQuery('x'.repeat(80))).toHaveLength(50)
})

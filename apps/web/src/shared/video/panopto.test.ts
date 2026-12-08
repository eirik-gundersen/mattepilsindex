import { expect, test } from 'bun:test'
import { PANOPTO_ORIGIN, playbackTime as time, playbackSample as sampleOf, remoteEmbed } from './panopto'

const EMBED_ID = 'test-player'
const playbackTime = (e: Parameters<typeof time>[0], f: Window | null) => time(e, f, EMBED_ID)

test('Embed API får riktig avsenderadresse og beholder starttid og spillerinnstillinger', () => {
  const url = new URL(remoteEmbed(`${PANOPTO_ORIGIN}/Panopto/Pages/Embed.aspx?id=video&start=75&autoplay=true`, 'https://ttt4265.mattepils.no', EMBED_ID))
  expect(url.searchParams.get('remoteHost')).toBe('https://ttt4265.mattepils.no')
  expect(url.searchParams.get('remoteEmbed')).toBe('true')
  expect(url.searchParams.get('embedApiId')).toBe(EMBED_ID)
  expect(url.searchParams.get('start')).toBe('75')
  expect(url.searchParams.get('autoplay')).toBe('true')
})

test('leser faktisk tid, også 0, men avviser feil iframe, domene og ugyldige meldinger', () => {
  const frame = {} as Window
  const message = { source: 'PanoptoEmbed', id: EMBED_ID, msg: 'iframeState', data: { currentTime: 83.6 } }
  const event = { origin: PANOPTO_ORIGIN, source: frame, data: JSON.stringify(message) }
  expect(playbackTime(event, frame)).toBe(83.6)
  expect(playbackTime({ ...event, data: { ...message, data: { currentTime: 0 } } }, frame)).toBe(0)
  expect(playbackTime(event, {} as Window)).toBeUndefined()
  expect(playbackTime(event, null)).toBeUndefined()
  expect(playbackTime({ ...event, origin: 'https://example.com' }, frame)).toBeUndefined()
  for (const data of ['invalid JSON', null, { ...message, id: 'other' }, { ...message, msg: 'iframeLoginShown' }, { ...message, source: 'other' }]) {
    expect(playbackTime({ ...event, data }, frame)).toBeUndefined()
  }
  for (const currentTime of [-1, NaN, Infinity, '83', undefined]) {
    expect(playbackTime({ ...event, data: { ...message, data: { currentTime } } }, frame)).toBeUndefined()
  }
})

test('tracking krever gyldig lengde, hastighet og avspillingstilstand', () => {
  const playbackSample = (e: Parameters<typeof sampleOf>[0], f: Window | null) => sampleOf(e, f, EMBED_ID)
  const frame = {} as Window
  const data = { currentTime: 50, duration: 100, speed: 2, isPaused: false, isFinished: false }
  const event = (state: object) => ({ origin: PANOPTO_ORIGIN, source: frame, data: { source: 'PanoptoEmbed', id: EMBED_ID, msg: 'iframeState', data: state } })
  expect(playbackSample(event(data), frame)).toEqual({ time: 50, duration: 100, speed: 2, paused: false, finished: false })
  for (const invalid of [{ duration: 0 }, { currentTime: 150 }, { speed: 0 }, { isPaused: undefined }, { isFinished: 'false' }]) {
    expect(playbackSample(event({ ...data, ...invalid }), frame)).toBeUndefined()
  }
})

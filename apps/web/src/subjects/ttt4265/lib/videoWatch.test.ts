import { expect, test } from 'bun:test'
import { canAutoMark } from './store'
import type { PlaybackSample } from './panopto'
import { VideoWatch, watchConfidence } from './videoWatch'

const sample = (time: number, options: Partial<PlaybackSample> = {}): PlaybackSample => ({ time, duration: 100, speed: 1, paused: false, finished: false, ...options })
function play(watch: VideoWatch, from: number, to: number, clock = 0, speed = 1) {
  for (let t = from; t <= to; t++) watch.record(sample(t, { speed }), clock + (t - from) / speed * 1000)
}

test('normal avspilling og dobbel hastighet gir samme dekning', () => {
  for (const speed of [0.5, 1, 2]) {
    const watch = new VideoWatch()
    play(watch, 0, 70, 0, speed)
    expect(watch.complete()).toBe(false)
    play(watch, 70, 96, 70 / speed * 1000, speed)
    expect(watch.complete()).toBe(true)
    expect(watch.snapshot().bins.length).toBe(192)
  }
})

test('hopp til slutten, pause og lange meldingsopphold gir ikke dekning', () => {
  const watch = new VideoWatch()
  watch.record(sample(0), 0)
  watch.record(sample(99), 1000)
  watch.record(sample(100, { paused: true, finished: true }), 2000)
  expect(watch.complete()).toBe(false)
  expect(watch.snapshot().bins.length).toBeLessThan(5)
  const paused = new VideoWatch()
  paused.record(sample(0, { paused: true }), 0)
  paused.record(sample(80, { paused: true }), 80_000)
  paused.record(sample(100), 100_000)
  expect(paused.snapshot().bins).toEqual([])
  const gap = new VideoWatch()
  gap.record(sample(0), 0)
  gap.record(sample(95), 95_000)
  expect(gap.snapshot().bins).toEqual([])
})

test('å se samme del flere ganger gir ikke dobbel dekning', () => {
  const watch = new VideoWatch()
  for (let i = 0; i < 4; i++) { watch.reset(); play(watch, 0, 30, i * 40_000) }
  expect(watch.snapshot().bins.length).toBe(60)
  expect(watch.complete()).toBe(false)
})

test('dekning overlever sidelasting, men en ny video med annen lengde starter på nytt', () => {
  const first = new VideoWatch()
  play(first, 0, 50)
  const resumed = new VideoWatch(first.snapshot())
  play(resumed, 50, 96)
  expect(resumed.complete()).toBe(true)
  resumed.record(sample(0, { duration: 200 }), 99_000)
  expect(resumed.snapshot().bins).toEqual([])
  expect(resumed.complete()).toBe(false)
})

test('avslutningen veier litt, men kan ikke erstatte bred dekning', () => {
  const score = (bins: number[]) => watchConfidence({ version: 1, duration: 100, bins })
  expect(score(Array.from({ length: 170 }, (_, i) => i + 30))).toBeGreaterThan(0.95)
  expect(score(Array.from({ length: 170 }, (_, i) => i))).toBeLessThan(0.95)
  expect(score(Array.from({ length: 20 }, (_, i) => i + 180))).toBeLessThan(0.1)
})

test('manuelle valg, også gamle avkrysninger, overstyres aldri', () => {
  expect(canAutoMark(undefined)).toBe(true)
  expect(canAutoMark({ openedAt: 1 })).toBe(true)
  expect(canAutoMark({ seen: true, seenBy: 'auto' })).toBe(true)
  for (const seen of [true, false]) {
    expect(canAutoMark({ seen })).toBe(false)
    expect(canAutoMark({ seen, seenBy: 'manual' })).toBe(false)
  }
})

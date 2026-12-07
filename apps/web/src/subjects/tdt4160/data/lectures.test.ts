// Sjekker at forelesningene henger sammen med temaene.
import { expect, test } from 'bun:test'
import { lectureOf, lectures } from './lectures'
import { topics } from './topics'

test('forelesningene har unike id-er og Panopto-id-er', () => {
  const ids = lectures.map((l) => l.id)
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  const videos = lectures.flatMap((l) => l.videos.map((v) => v.panopto))
  expect(videos.filter((id, i) => videos.indexOf(id) !== i)).toEqual([])
  expect(videos.filter((id) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))).toEqual([])
})

test('alle forelesningene temaene viser til har opptak', () => {
  const missing = topics.flatMap((t) => t.lectures.filter((s) => !lectureOf(s)).map((s) => `T${t.id}: ${s}`))
  expect(missing).toEqual([])
})

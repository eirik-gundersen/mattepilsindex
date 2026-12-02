import { expect, test } from 'bun:test'
import { MAX_SNAPSHOT_BYTES } from '#/chat/snapshot'
import { createFileStore } from '#/shared/state/files'
import { createStore } from '#/shared/state/store'
import { createNotebook } from './pages'
import { importSnapshot, snapshotOf, SnapshotTooLargeError } from './snapshot'

test('en manglende fil blir en plassholder uten at kildesiden endres', async () => {
  const files = { ...createFileStore('snapshot-test'), url: async () => '' }
  const image = { type: 'image', props: { url: 'fil:mangler', caption: 'Figur 1' } }
  const page = { title: 'Notat', blocks: [{ type: 'paragraph', children: [image] }] }
  const snapshot = await snapshotOf(page, files)

  expect(snapshot.blocks).toEqual([{
    type: 'paragraph',
    children: [{ type: 'paragraph', content: [{ type: 'text', text: '[bilde fjernet] Figur 1', styles: {} }] }],
  }])
  expect(image.props.url).toBe('fil:mangler')
})

test('grensen regnes i UTF-8-bytes, også for sider uten bilder', async () => {
  const files = createFileStore('snapshot-test')
  const page = { title: 'Notat', blocks: [{ type: 'paragraph', content: 'ø'.repeat(MAX_SNAPSHOT_BYTES / 2) }] }

  expect(JSON.stringify(page).length).toBeLessThan(MAX_SNAPSHOT_BYTES)
  await expect(snapshotOf(page, files)).rejects.toBeInstanceOf(SnapshotTooLargeError)
})

test('kopiering lagrer bildet én gang og peker til samme fil fra underblokker', async () => {
  const code = 'snapshot-copy-test'
  const store = createStore(code)
  const saved: Blob[] = []
  const files = {
    ...createFileStore(code),
    save: async (file: Blob) => {
      saved.push(file)
      return 'fil:lokal'
    },
  }
  const notebook = createNotebook({ code, store, files })
  const image = { type: 'image', props: { url: 'data:image/png;base64,AA==' } }
  const id = await importSnapshot(notebook, { title: 'Kopi', blocks: [{ ...image, children: [image] }] })
  const local = { type: 'image', props: { url: 'fil:lokal' } }
  expect(saved).toHaveLength(1)
  expect(saved[0].type).toBe('image/png')
  expect(store.row('pages', id)).toMatchObject({ title: 'Kopi', blocks: [{ ...local, children: [local] }] })
})

import { expect, test } from 'bun:test'
import type { SideNote } from './notes'
import { notesToBlocks } from './pages'

test('sidenotater får én lenket overskrift per side og sorteres etter opprettelsestid', () => {
  const notes: SideNote[] = [
    { id: 'c', createdAt: 3, updatedAt: 3, page: '/tema/4', text: 'Nyere notat' },
    { id: 'b', createdAt: 2, updatedAt: 5, page: '/tema/2', text: 'Notat på en annen side' },
    { id: 'a', createdAt: 1, updatedAt: 4, page: '/tema/4', text: 'Eldste notat', quote: 'Et sitat' },
  ]

  expect(notesToBlocks(notes, (page) => page === '/tema/4' ? 'Tema 4' : 'Tema 2')).toEqual([
    { type: 'heading', props: { level: 2 }, content: [
      { type: 'link', href: '/tema/4', content: [{ type: 'text', text: 'Tema 4', styles: {} }] },
    ] },
    { type: 'quote', content: [{ type: 'text', text: 'Et sitat', styles: {} }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Eldste notat', styles: {} }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Nyere notat', styles: {} }] },
    { type: 'heading', props: { level: 2 }, content: [
      { type: 'link', href: '/tema/2', content: [{ type: 'text', text: 'Tema 2', styles: {} }] },
    ] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Notat på en annen side', styles: {} }] },
  ])
})

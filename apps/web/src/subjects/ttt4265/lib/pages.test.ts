import { expect, test } from 'bun:test'
import type { SideNote } from './notes'
import { blocksText, createPage, emptyOldTrash, fileRefs, notesToBlocks, textToBlocks, textToInline, TRASH_DAYS } from './pages'
import { store } from './store'

test('filreferanser finnes også i underblokker, og eksterne adresser utelates', () => {
  expect(fileRefs([
    { type: 'image', props: { url: 'fil:forside' } },
    {
      type: 'paragraph',
      children: [{
        type: 'image',
        props: { url: 'https://eksempel.no/bilde.png' },
        children: [{ type: 'image', props: { url: 'fil:figur' } }],
      }],
    },
  ])).toEqual(['fil:forside', 'fil:figur'])
})

test('blokktekst tar med lenketekst, formler, tabellceller og bildetekst og hopper over tomme linjer', () => {
  expect(blocksText([
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Les ' },
        { type: 'link', href: '/tema/4', content: [{ type: 'text', text: 'temaet' }] },
        { type: 'text', text: ' om ' },
        { type: 'math', props: { tex: 'x' } },
      ],
    },
    { type: 'paragraph', content: [{ type: 'text', text: '  ' }] },
    { type: 'formula', props: { tex: 'x^2' } },
    {
      type: 'table',
      content: { rows: [{ cells: [
        [{ type: 'text', text: 'Verdi' }],
        { type: 'tableCell', content: [{ type: 'math', props: { tex: 'y' } }] },
      ] }] },
    },
    { type: 'image', props: { caption: 'Et målepunkt' } },
    { type: 'paragraph', content: [] },
  ])).toBe('Les temaet om $x$\n$$x^2$$\nVerdi | $y$\nEt målepunkt')
})

test('tekst med dollartegn blir tekst og en formel i samme linje', () => {
  expect(textToInline('La $x$ være gitt.')).toEqual([
    { type: 'text', text: 'La ', styles: {} },
    { type: 'math', props: { tex: 'x' } },
    { type: 'text', text: ' være gitt.', styles: {} },
  ])
})

test('blanke linjer skiller avsnitt, og formler og listepunkter får egne blokker', () => {
  expect(textToBlocks('Første avsnitt\n\nAndre avsnitt\n\n$$x^2$$\n\n- Finn $x$\n- Sjekk svaret')).toEqual([
    { type: 'paragraph', content: [{ type: 'text', text: 'Første avsnitt', styles: {} }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Andre avsnitt', styles: {} }] },
    { type: 'formula', props: { tex: 'x^2' } },
    { type: 'bulletListItem', content: [
      { type: 'text', text: 'Finn ', styles: {} },
      { type: 'math', props: { tex: 'x' } },
    ] },
    { type: 'bulletListItem', content: [{ type: 'text', text: 'Sjekk svaret', styles: {} }] },
  ])
})

test('CRLF og linjer med bare mellomrom skiller også avsnitt', () => {
  for (const skille of ['\r\n\r\n', '\n  \n']) {
    expect(textToBlocks(`Første${skille}Andre`)).toHaveLength(2)
  }
})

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

test('bare sider som har ligget lenger enn fristen i papirkurven slettes', async () => {
  const now = Date.UTC(2025, 0, 1)
  const grense = now - TRASH_DAYS * 86_400_000
  const gammel = createPage({ trashedAt: grense - 1 })
  const påGrensen = createPage({ trashedAt: grense })
  const nyere = createPage({ trashedAt: grense + 1 })

  const aktiv = createPage()
  store.put('pages', aktiv, { createdAt: grense - 1 })

  try {
    await emptyOldTrash(now)

    expect(store.row('pages', gammel)).toBeUndefined()
    expect(store.row('pages', påGrensen)).toBeDefined()
    expect(store.row('pages', nyere)).toBeDefined()
    expect(store.row('pages', aktiv)).toBeDefined()
  } finally {
    for (const id of [gammel, påGrensen, nyere, aktiv]) store.remove('pages', id)
  }
})

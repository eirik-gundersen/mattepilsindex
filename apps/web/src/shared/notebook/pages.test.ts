import { expect, test } from 'bun:test'
import { createFileStore } from '#/shared/state/files'
import { createStore } from '#/shared/state/store'
import { blocksText, createNotebook, fileRefs, textToBlocks, textToInline, TRASH_DAYS } from './pages'

const code = 'notebook-test'
const store = createStore(code)
const { createPage, emptyOldTrash } = createNotebook({ code, store, files: createFileStore(code) })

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

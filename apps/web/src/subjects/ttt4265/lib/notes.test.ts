import { expect, test } from 'bun:test'
import { splitMath } from '#/shared/notebook/splitMath'
import { noteToHtml, quoteToHtml } from '#/shared/sidenotes/noteFormat'
import { addNote, migrateTopicNotes, notesToPrompt, pageOf, pathOf, removeNote, type SideNote } from './notes'
import { matchQuote } from '#/shared/sidenotes/quote'
import { store, type Note, type TopicState } from './store'

test('formler: alle skilletegn, og escapet innliming fra en chat', () => {
  expect(splitMath('a $x$ b')).toEqual([
    { math: false, text: 'a ' },
    { math: true, tex: 'x', display: false },
    { math: false, text: ' b' },
  ])
  expect(splitMath('$$x$$')).toEqual([{ math: true, tex: 'x', display: true }])
  expect(splitMath('\\(x\\)')).toEqual([{ math: true, tex: 'x', display: false }])
  expect(splitMath('\\\\[x\\_1\\\\,dx\\\\]')).toEqual([{ math: true, tex: 'x_1\\,dx', display: true }])
  // Linjeskift i matriser: \\\ foran mellomrom er \\, ikke \.
  expect(splitMath('\\\\(a \\\\\\ b\\\\)')).toEqual([{ math: true, tex: 'a \\\\ b', display: false }])
})

test('notater er trygg HTML', () => {
  expect(noteToHtml('<img src=x onerror=alert(1)> **fet** `k`')).toBe('&#60;img src=x onerror=alert(1)&#62; <strong>fet</strong> <code>k</code>')
  expect(noteToHtml('$\\href{javascript:alert(1)}{x}$')).not.toContain('href="javascript')
  expect(noteToHtml('$<b>$')).not.toContain('<b>')
  expect(noteToHtml('- a\n- b')).toBe('• a\n• b')
  // I et sitat er * gange, ikke kursiv.
  expect(quoteToHtml('x *h* y')).toBe('x *h* y')
})

test('sitatet finnes igjen der teksten foran ligner mest', () => {
  const text = 'Først: $H(s)$ er gitt. Så: $H(s)$ er gitt.'
  expect(matchQuote(text, { quote: '$H(s)$', before: 'Først: ' })).toBe(7)
  expect(matchQuote(text, { quote: '$H(s)$', before: 'gitt. Så: ' })).toBe(27)
  expect(matchQuote(text, { quote: '$H(s)$', before: '' })).toBe(7)
  expect(matchQuote(text, { quote: 'borte', before: '' })).toBe(-1)
  expect(matchQuote(text, { quote: '', before: '' })).toBe(-1)
})

test('sider og stier', () => {
  for (const page of ['/', '/tema/4', '/pensum/signaler']) expect(pageOf(pathOf(page))).toBe(page)
  expect(pageOf('/ttt4265/')).toBe('/')
})

test('tomt notat lagres ikke, men et sitat alene gjør det', () => {
  expect(addNote({ text: '  ' }, '/ov')).toBeUndefined()
  const id = addNote({ text: '', quote: 'q', before: '', page: '/tema/2' }, '/ov')!
  expect(store.row<Note>('notes', id)).toMatchObject({ text: '', quote: 'q', page: '/tema/2' })
  removeNote(id)
})

test('gamle temanotater flyttes én gang, og det gamle blir liggende', () => {
  // Lageret bruker localStorage, som ikke finnes her.
  const data = new Map<string, string>()
  const ls = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size
    },
  }
  const g = globalThis as { window?: unknown }
  g.window = { localStorage: ls }
  try {
    store.put<TopicState>('topics', '7', { note: 'husk dette' })
    migrateTopicNotes()
    expect(store.row<Note>('notes', 'tema-7')).toMatchObject({ text: 'husk dette', page: '/tema/7' })
    removeNote('tema-7')
    migrateTopicNotes()
    expect(store.row('notes', 'tema-7')).toBeUndefined()
    expect(store.row<TopicState>('topics', '7')?.note).toBe('husk dette')
  } finally {
    delete g.window
    store.invalidate()
  }
})

test('kopien til chatbot har lenke, sitat og notat, eldste først', () => {
  const n = (id: string, createdAt: number, text: string, quote?: string): SideNote => ({ id, updatedAt: 0, createdAt, page: '/tema/4', text, quote })
  const md = notesToPrompt([n('b', 2, 'andre'), n('a', 1, 'første', '$x$')], 'https://ttt4265.mattepils.no', () => '4. Tema')
  expect(md).toContain('## 4. Tema\n\nhttps://ttt4265.mattepils.no/tema/4.md\n\n> $x$\n\nførste\n\n---\n\nandre')
})

test('et tema henter notatene fra videoene sine', async () => {
  const { relatedVideos } = await import('./noteLabel')
  const { topics } = await import('../data/topics')
  const t = topics.find((x) => x.videos.length)!
  expect(relatedVideos(`/tema/${t.id}`)).toEqual(t.videos)
  expect(relatedVideos('/tema/finnes-ikke')).toEqual([])
  expect(relatedVideos(`/video/${t.videos[0]}`)).toEqual([])
})

import { expect, test } from 'bun:test'
import { commentEntry, groupEntries, type RailEntry } from './rail'

const entry = (key: string, kind: string, id: string, at: number, pos?: number): RailEntry => ({
  group: { key, kind, title: key, href: `/fag/${key}` },
  item: { id, kind, html: '', blocks: [], inGroup: [], at, pos, open: () => {} },
})

test('gruppene står med den sist endrede først', () => {
  const groups = groupEntries([entry('side:/a', 'side', '1', 10), entry('side:/b', 'side', '2', 30), entry('side:/a', 'side', '3', 20)])
  expect(groups.map((g) => g.key)).toEqual(['side:/b', 'side:/a'])
  expect(groups[1].at).toBe(20)
  // Andre notater: nyeste først.
  expect(groups[1].items.map((i) => i.id)).toEqual(['3', '1'])
})

test('i en video står notatene i rekkefølgen i videoen, og de uten tidspunkt sist', () => {
  const [g] = groupEntries([entry('video:f4-1', 'video', 'sent', 1, 300), entry('video:f4-1', 'video', 'uten', 2), entry('video:f4-1', 'video', 'tidlig', 3, 60)])
  expect(g.items.map((i) => i.id)).toEqual(['tidlig', 'sent', 'uten'])
})

test('et videonotat lenker til tidspunktet, med videoen i lenken når det står alene', () => {
  const c = { id: 'k1', video: 'f4-2', text: 'Kritisk sti', at: 90, createdAt: 1, updatedAt: 1 }
  const e = commentEntry(c, { title: 'F4 Prosessoren · andre time', href: '/video/f4?time=2&t=90', page: '/tdt4160/video/f4', open: () => {} })
  expect(e.group).toEqual({ key: 'video:f4-2', kind: 'video', title: 'F4 Prosessoren · andre time', href: '/tdt4160/video/f4' })
  expect(e.item.pos).toBe(90)
  expect(e.item.html).toContain('1:30')
  expect(JSON.stringify(e.item.blocks)).toContain('"href":"/video/f4?time=2&t=90"')
  expect(JSON.stringify(e.item.blocks)).toContain('1:30 · F4 Prosessoren · andre time')
  // Under overskriften for videoen er tidspunktet nok.
  expect(JSON.stringify(e.item.inGroup)).not.toContain('andre time')
})

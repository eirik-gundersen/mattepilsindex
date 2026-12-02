import { beforeEach, describe, expect, test } from 'bun:test'

// Minimal nettleser: localStorage, location, history og storage-events.
class MemoryStorage {
  m = new Map<string, string>()
  get length() {
    return this.m.size
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null
  }
  getItem(k: string) {
    return this.m.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v))
  }
  removeItem(k: string) {
    this.m.delete(k)
  }
}

const storage = new MemoryStorage()
const g = globalThis as Record<string, unknown>
g.window = { localStorage: storage, addEventListener() {}, removeEventListener() {} }
g.localStorage = storage
g.location = { hash: '', pathname: '/', search: '' }
g.history = { state: null, replaceState() {} }

const { createStore } = await import('./store')
const { handoffPage } = await import('../handoff')

beforeEach(() => {
  storage.m.clear()
  ;(g.location as { hash: string }).hash = ''
})

describe('lager', () => {
  test('leser nøkler som allerede ligger i localStorage (ttk4115 sitt gamle format)', () => {
    storage.setItem('ttk4115:done-topics', JSON.stringify(['a', 'b']))
    const s = createStore('ttk4115')
    expect(s.get<string[]>('done-topics', [])).toEqual(['a', 'b'])
    expect(s.keys()).toEqual(['done-topics'])
  })

  test('hver endring får tidsstempel, og sletting beholder tidsstempelet', () => {
    const s = createStore('x1')
    s.set('a', 1)
    expect(s.times().a).toBeNumber()
    s.set('a', undefined)
    expect(storage.getItem('x1:a')).toBeNull()
    expect(s.times().a).toBeNumber()
    expect(s.keys()).toEqual([])
  })

  test('rader flettes, listes og slettes hver for seg', () => {
    const s = createStore('x2')
    s.put<{ status: string; note?: string }>('problems', '2024-1', { status: 'ok' })
    s.put<{ status: string; note?: string }>('problems', '2024-1', { note: 'husk fortegn' })
    s.put('problems', '2024-2', { status: 'igjen' })
    expect(s.row('problems', '2024-1')).toMatchObject({ id: '2024-1', status: 'ok', note: 'husk fortegn' })
    expect(s.rows('problems').map((r) => r.id).sort()).toEqual(['2024-1', '2024-2'])
    s.remove('problems', '2024-2')
    expect(s.rows('problems').map((r) => r.id)).toEqual(['2024-1'])
    expect(() => s.put('problems', 'a/b', {})).toThrow()
  })

  test('hendelser blir egne rader', () => {
    const s = createStore('x3')
    s.log('visit', { ref: '2024:1' })
    s.log('visit', { ref: '2024:2' })
    expect(s.rows<{ type: string; ref: string }>('events').map((e) => e.ref).sort()).toEqual(['2024:1', '2024:2'])
  })

  test('replaceAll erstatter alt, og dump gir det tilbake', () => {
    const s = createStore('x4')
    s.set('gammel', true)
    s.replaceAll({ ny: [1, 2] })
    expect(s.dump()).toEqual({ ny: [1, 2] })
    expect(s.times().gammel).toBeNumber()
  })

  test('snapshot tar ikke med ui:-nøkler, og merge lar nyeste endring vinne', async () => {
    const a = createStore('a1')
    a.set('ui:chat', true)
    a.set('notes/1', { text: 'her' })
    a.set('notes/2', { text: 'slettes' })
    const snap = a.snapshot()
    expect(Object.keys(snap.data).sort()).toEqual(['notes/1', 'notes/2'])

    const later = Date.now() + 10_000
    let changes = 0
    a.onChange(() => changes++)
    const n = a.merge({
      data: { 'notes/1': { text: 'eldre' }, 'notes/3': { text: 'ny' } },
      times: { 'notes/1': 1, 'notes/2': later, 'notes/3': later, 'ui:chat': later },
    })
    expect(n).toBe(2)
    expect(changes).toBe(1)
    expect(a.get<unknown>('notes/1', null)).toEqual({ text: 'her' })
    expect(a.get<unknown>('notes/2', null)).toBeNull()
    expect(a.get<unknown>('notes/3', null)).toEqual({ text: 'ny' })
    expect(a.times()['notes/3']).toBe(later)
    expect(a.get<unknown>('ui:chat', null)).toBe(true)
  })
})

describe('flytting fra gammel adresse', () => {
  function payloadFrom(data: Record<string, string>, code: string) {
    // Kjør skriptet fra handoffPage mot en «gammel» localStorage og fang adressen det sender til.
    const html = handoffPage(code, 'https://ny.example/side')
    const script = html.match(/<script>([\s\S]*)<\/script>/)![1]
    const old = new MemoryStorage()
    for (const [k, v] of Object.entries(data)) old.setItem(k, v)
    let target = ''
    new Function('localStorage', 'location', 'btoa', 'TextEncoder', script)(old, { replace: (u: string) => (target = u) }, btoa, TextEncoder)
    return target
  }

  test('nøklene med fagets prefiks kommer over, også med æøå', () => {
    const target = payloadFrom({ 'ttk4115:husk': JSON.stringify(['Øving på tid']), 'annet:x': '1' }, 'ttk4115')
    expect(target.startsWith('https://ny.example/side#flytt=')).toBe(true)
    ;(g.location as { hash: string }).hash = target.slice(target.indexOf('#'))
    const s = createStore('ttk4115')
    expect(s.get<string[]>('husk', [])).toEqual(['Øving på tid'])
    expect(storage.getItem('annet:x')).toBeNull()
  })

  test('overskriver ikke data som allerede finnes på ny adresse', () => {
    const target = payloadFrom({ 'ttk4115:husk': JSON.stringify(['gammel']) }, 'ttk4115')
    storage.setItem('ttk4115:husk', JSON.stringify(['ny']))
    ;(g.location as { hash: string }).hash = target.slice(target.indexOf('#'))
    expect(createStore('ttk4115').get<string[]>('husk', [])).toEqual(['ny'])
  })

  test('uten data går den bare videre', () => {
    expect(payloadFrom({}, 'ttk4115')).toBe('https://ny.example/side')
  })
})

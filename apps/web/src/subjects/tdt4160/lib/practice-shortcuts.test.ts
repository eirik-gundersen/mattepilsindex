import { expect, test } from 'bun:test'

// Uten DOM i testene: nok av Element til at instanceof virker.
class FakeElement {
  constructor(private readonly matches: string[] = []) {}
  isContentEditable = false
  closest(selector: string) {
    return this.matches.some((m) => selector.includes(m)) ? this : null
  }
}
Object.assign(globalThis, { HTMLElement: FakeElement, Element: FakeElement })
const { practiceAction, runPracticeKey } = await import('./practice-shortcuts')

const key = (k: string, target: unknown = new FakeElement(), more: Partial<KeyboardEvent> = {}) =>
  ({ key: k, target, defaultPrevented: false, repeat: false, isComposing: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...more }) as unknown as KeyboardEvent

test('Z, X og C (eller 1–3) vurderer, N og → gir neste, F viser svaret', () => {
  expect(practiceAction(key('z'))).toEqual({ type: 'rate', level: 0 })
  expect(practiceAction(key('X'))).toEqual({ type: 'rate', level: 1 })
  expect(practiceAction(key('c'))).toEqual({ type: 'rate', level: 2 })
  expect(practiceAction(key('1'))).toEqual({ type: 'rate', level: 0 })
  expect(practiceAction(key('2'))).toEqual({ type: 'rate', level: 1 })
  expect(practiceAction(key('3'))).toEqual({ type: 'rate', level: 2 })
  expect(practiceAction(key('n'))).toEqual({ type: 'next' })
  expect(practiceAction(key('N'))).toEqual({ type: 'next' })
  expect(practiceAction(key('ArrowRight'))).toEqual({ type: 'next' })
  expect(practiceAction(key('ArrowLeft'))).toEqual({ type: 'prev' })
  expect(practiceAction(key('f'))).toEqual({ type: 'toggle' })
  expect(practiceAction(key(' '))).toEqual({ type: 'toggle' })
  expect(practiceAction(key('4'))).toBeUndefined()
})

test('tastene gjør det de ellers gjør i tekstfelt, med Ctrl og når de alt er brukt', () => {
  expect(practiceAction(key('1', new FakeElement(['input'])))).toBeUndefined()
  expect(practiceAction(key('n', new FakeElement(['textarea'])))).toBeUndefined()
  expect(practiceAction(key('2', undefined, { ctrlKey: true }))).toBeUndefined()
  // Ctrl/⌘ + C kopierer og Ctrl/⌘ + Z angrer, som før.
  expect(practiceAction(key('c', undefined, { ctrlKey: true }))).toBeUndefined()
  expect(practiceAction(key('z', undefined, { metaKey: true }))).toBeUndefined()
  expect(practiceAction(key('2', undefined, { defaultPrevented: true }))).toBeUndefined()
  expect(practiceAction(key('2', undefined, { repeat: true }))).toBeUndefined()
})

test('mellomrom på en knapp trykker på knappen', () => {
  expect(practiceAction(key(' ', new FakeElement(['button'])))).toBeUndefined()
  expect(practiceAction(key('f', new FakeElement(['button'])))).toEqual({ type: 'toggle' })
})

test('← går tilbake bare der det finnes et forrige kort, ellers gjør pila det den ellers gjør', () => {
  let prevented = false
  const left = () => ({ ...key('ArrowLeft'), preventDefault: () => (prevented = true) }) as unknown as KeyboardEvent
  const none = () => {}
  expect(runPracticeKey(left(), none, none, none)).toBe(false)
  expect(prevented).toBe(false)
  let back = 0
  expect(runPracticeKey(left(), none, none, none, () => back++)).toBe(true)
  expect(back).toBe(1)
  expect(prevented).toBe(true)
})

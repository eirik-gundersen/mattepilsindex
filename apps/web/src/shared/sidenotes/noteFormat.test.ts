import { expect, test } from 'bun:test'
import { noteToHtml } from './noteFormat'

// KaTeX skriver kilden i <annotation>, så vi kan se hva som ble tegnet.
const sources = (html: string) => [...html.matchAll(/<annotation[^>]*>([\s\S]*?)<\/annotation>/g)].map((m) => m[1])

test('en formel alene på linja vises i full størrelse, inne i en setning ikke', () => {
  const [a, b] = sources(noteToHtml('$\\omega_0 = \\frac{1}{\\sqrt{LC}}$\n  $\\zeta = \\frac{R}{2}$  '))
  expect(a).toStartWith('\\displaystyle')
  expect(b).toStartWith('\\displaystyle')
  const [c] = sources(noteToHtml('der $f_0$ er bærefrekvensen'))
  expect(c).toBe('f_0')
  const [d] = sources(noteToHtml('$x$ og $y$'))
  expect(d).toBe('x')
})

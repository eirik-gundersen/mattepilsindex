import { expect, test } from 'bun:test'
import { LATEX_EXAMPLES, buildLatexMessages, cleanLatex, isFaithful, latexMaxTokens } from './prompt'

test('eksemplene består sin egen sjekk', () => {
  for (const [input, output] of LATEX_EXAMPLES) expect(isFaithful(input, output)).toBe(true)
})

test('meldingene: system, eksempler som par, og teksten til slutt', () => {
  const m = buildLatexMessages('x^2 + y^2 = r^2')
  expect(m[0].role).toBe('system')
  expect(m).toHaveLength(2 + LATEX_EXAMPLES.length * 2)
  expect(m.at(-1)).toEqual({ role: 'user', content: '<tekst>\nx^2 + y^2 = r^2\n</tekst>' })
})

test('svaret vaskes for merker og gjerder', () => {
  expect(cleanLatex('<tekst>\n$x^2$\n</tekst>')).toBe('$x^2$')
  expect(cleanLatex('```latex\n$x^2$ er fint\n```')).toBe('$x^2$ er fint')
  expect(cleanLatex('  $a$\r\n$b$ ')).toBe('$a$\n$b$')
})

test('svar som skriver om eller svarer på teksten avvises', () => {
  const input = 'hva er integralet av x^2 fra 0 til 1'
  expect(isFaithful(input, 'hva er $\\int_0^1 x^2\\,dx$')).toBe(true)
  expect(isFaithful(input, 'Integralet blir $\\frac{1}{3}$, fordi antideriverte av andregradsfunksjonen gir tredjedel')).toBe(false)
  expect(isFaithful(input, '')).toBe(false)
  expect(isFaithful('a', 'x'.repeat(500))).toBe(false)
})

test('svaret får nok tokens, men har et tak', () => {
  expect(latexMaxTokens('x')).toBeGreaterThan(100)
  expect(latexMaxTokens('x'.repeat(4000))).toBeLessThanOrEqual(3000)
})

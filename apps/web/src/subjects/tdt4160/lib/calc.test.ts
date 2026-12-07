import { expect, test } from 'bun:test'
import { copyText, engineering, evaluate, plain, powerOfTwo, pretty, radixes } from './calc'

const val = (s: string, ans?: number) => {
  const r = evaluate(s, ans)
  if (!r.ok) throw new Error(`${s}: ${r.error}`)
  return r.value
}

test('vanlig regning som i GeoGebra', () => {
  expect(val('2800000*1.5 / (18*10^9)')).toBeCloseTo(2.3333333e-4, 10)
  expect(val('2 + 3 * 4')).toBe(14)
  expect(val('2^3^2')).toBe(512)
  expect(val('-2^2')).toBe(-4)
  expect(val('2^-1')).toBe(0.5)
  expect(val('2**10')).toBe(1024)
  expect(val('10 mod 3')).toBe(1)
  expect(val('5!')).toBe(120)
  expect(val('= 1+1')).toBe(2)
})

test('ganging uten tegn og x som gangetegn', () => {
  expect(val('2pi')).toBeCloseTo(2 * Math.PI)
  expect(val('3(4+1)')).toBe(15)
  expect(val('(1+1)(2+2)')).toBe(8)
  expect(val('2 x 3')).toBe(6)
  expect(val('2x3')).toBe(6)
  expect(val('2·3')).toBe(6)
})

test('komma som desimaltegn, men ikke mellom argumenter', () => {
  expect(val('1,5 * 2')).toBe(3)
  expect(val('max(1,5)')).toBe(5)
  expect(val('max(1, 2,5)')).toBe(5) // inne i argumenter er komma alltid skilletegn
  expect(val('log(2, 8)')).toBeCloseTo(3)
})

test('tallsystemer og prefikser', () => {
  expect(val('0x1F')).toBe(31)
  expect(val('0b1010')).toBe(10)
  expect(val('0o17')).toBe(15)
  expect(val('0xFF_FF')).toBe(65535)
  expect(val('2ns')).toBeCloseTo(2e-9, 20)
  expect(val('3GHz')).toBe(3e9)
  expect(val('4KiB')).toBe(4096)
  expect(val('64k')).toBe(64000)
  expect(val('1 / 2.5GHz')).toBeCloseTo(4e-10, 20)
  expect(val('8B')).toBe(8)
  expect(val('2e9')).toBe(2e9)
})

test('bitoperasjoner', () => {
  expect(val('0xF0 | 0x0F')).toBe(255)
  expect(val('0xFF & 0x0F')).toBe(15)
  expect(val('5 xor 3')).toBe(6)
  expect(val('1 << 12')).toBe(4096)
  expect(val('0x100 >> 4')).toBe(16)
  expect(val('~0')).toBe(-1)
  expect(evaluate('1.5 & 1').ok).toBe(false)
})

test('funksjoner, konstanter og ans', () => {
  expect(val('log2(4096)')).toBe(12)
  expect(val('ld 1024')).toBe(10)
  expect(val('log(1000)')).toBeCloseTo(3)
  expect(val('ln e')).toBe(1)
  expect(val('sqrt(16) + abs(-2)')).toBe(6)
  expect(val('ans * 2', 21)).toBe(42)
  expect(evaluate('ans').ok).toBe(false)
})

test('omgjøring og feil', () => {
  const r = evaluate('255 i hex')
  expect(r.ok && r.base).toBe('hex')
  expect(copyText(255, 'hex')).toBe('0xFF')
  expect(copyText(10, 'bin')).toBe('0b1010')
  expect(evaluate('2 +').ok).toBe(false)
  expect(evaluate('foo').ok).toBe(false)
  expect(evaluate('(1').ok).toBe(false)
  expect(evaluate('').ok).toBe(false)
})

test('visning', () => {
  expect(plain(0.1 + 0.2)).toBe('0.3')
  expect(pretty(1234567)).toBe('1 234 567')
  expect(pretty(2.3333333333e-4)).toBe('2.333333333 × 10⁻⁴')
  expect(engineering(2.3333333333e-4)).toBe('233.333 µ')
  expect(engineering(3e9)).toBe('3 G')
  expect(powerOfTwo(4096)).toBe('2¹²')
  expect(radixes(255)?.hex).toBe('0xFF')
  expect(radixes(-1)?.hex).toBe('0xFFFFFFFF')
  expect(radixes(16)?.bin).toBe('0b1_0000')
})

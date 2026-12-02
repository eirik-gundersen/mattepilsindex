import { expect, test } from 'bun:test'
import {
  amat, drills, explainFloatToHex, explainHexToFloat, floatToHex, fromFormat, hexToFloat, parseDecimal,
  randomAmat, randomCache, randomCacheReverse, randomFloat, randomNumberTask, seeded, solveCache,
} from './index'

test('D25 5.1–5.2 og K26 3.1–3.4: IEEE 754-fasiter i begge retninger', () => {
  for (const [hex, decimal] of [['0x40980000', 4.75], ['0x410C0000', 8.75], ['0x40D00000', 6.5]] as const) {
    expect(hexToFloat(hex)).toBe(decimal)
    expect(floatToHex(decimal)).toBe(hex)
    expect(explainHexToFloat(hex).join(' ')).toContain(String(decimal).replace('.', '{,}'))
    expect(explainFloatToHex(decimal).join(' ')).toContain(hex)
  }
  expect(explainHexToFloat('0x40980000').join(' ')).toContain('129-127=2')
  expect(explainHexToFloat('0x410C0000').join(' ')).toContain('2^{-4} + 2^{-5}')
  expect(explainFloatToHex(6.5).join(' ')).toContain('2^{-1} + 2^{-3}')
})

test('IEEE 754: fortegn, subnormaler, spesialverdier og desimalinntasting', () => {
  expect(floatToHex(-0.15625)).toBe('0xBE200000')
  expect(hexToFloat('BE 20 00 00')).toBe(-0.15625)
  expect(floatToHex(-0)).toBe('0x80000000')
  expect(Object.is(hexToFloat('0x80000000'), -0)).toBe(true)
  expect(hexToFloat('00000001')).toBe(2 ** -149)
  expect(explainHexToFloat('00000001').join(' ')).toContain('-126')
  expect(floatToHex(2 ** -149)).toBe('0x00000001')
  expect(hexToFloat('FF800000')).toBe(-Infinity)
  expect(hexToFloat('7FC00000')).toBeNaN()
  expect(hexToFloat('0x409g0000')).toBeNull()
  expect(hexToFloat('0x4098000')).toBeNull()
  expect(parseDecimal('  -0,15625  ')).toBe(-0.15625)
  expect(parseDecimal('4.75')).toBe(4.75)
  for (const invalid of ['', '7,4.5', '0x10', 'NaN', 'Infinity', '19/4']) {
    expect(parseDecimal(invalid)).toBeNull()
  }
})

test('D25 7.1–7.2, K25 4.2–4.4 og D24 5.2: adressefelt og tagminne', () => {
  const d25 = solveCache({ capacity: 256 * 1024, block: 128, ways: 2, addressBits: 32, text: '' })
  expect(d25).toMatchObject({ offset: 7, index: 10, tag: 15, sets: 1024, blocks: 2048 })
  expect(d25.steps.join(' ')).toContain('bit 31–17')
  const k25 = solveCache({ capacity: 256 * 1024, block: 64, ways: 1, addressBits: 32, text: '' })
  expect(k25).toMatchObject({ offset: 6, index: 12, tag: 14, sets: 4096, blocks: 4096 })
  expect(k25.tag * k25.blocks / 8).toBe(7 * 1024)
  const d24 = solveCache({ capacity: 32 * 1024, block: 4, ways: 1, addressBits: 32, text: '' })
  expect(d24).toMatchObject({ offset: 2, index: 13, tag: 17, sets: 8192, blocks: 8192 })
  const full = solveCache({ capacity: 32 * 1024, block: 4, ways: 'full', addressBits: 64, text: '' })
  expect(full).toMatchObject({ offset: 2, index: 0, tag: 62, sets: 1, blocks: 8192 })
})

test('K26 6.3–6.4: beregn kapasitet fra adresseformatet', () => {
  expect(fromFormat({ offset: 5, index: 9, ways: 2 })).toMatchObject({
    capacity: 32 * 1024, block: 32, sets: 512, blocks: 1024,
  })
})

test('D25 7.3–7.4, K26 6.1–6.2 og D24 5.3–5.4: gjennomsnittlig minneaksesstid', () => {
  expect(amat([{ hitTime: 3, missRate: 0.15 }, { hitTime: 10, missRate: 0.3 }], 75).value).toBe(7.875)
  expect(amat([{ hitTime: 2, missRate: 0.1 }, { hitTime: 15, missRate: 0.5 }], 50).value).toBe(6)
  const twoLevels = amat([{ hitTime: 1, missRate: 0.2 }, { hitTime: 10, missRate: 0.4 }], 100).value
  const oneLevel = amat([{ hitTime: 1, missRate: 0.2 }], 100).value
  expect(twoLevels).toBe(11)
  expect(oneLevel).toBe(21)
  expect(1 / (0.7 + 0.3 * twoLevels / oneLevel)).toBeCloseTo(1.17, 2)
})

test('Tilfeldige flyttall og hurtigbufferoppgaver har konsistente fasiter', () => {
  const rand = seeded(4160)
  const signs = new Set<number>()
  for (let i = 0; i < 100; i++) {
    const float = randomFloat(rand)
    expect(hexToFloat(float.hex)).toBe(float.value)
    expect(parseDecimal(float.text)).toBe(float.value)
    signs.add(Math.sign(float.value))

    const cache = randomCache(rand)
    const { offset, index, tag } = solveCache(cache)
    expect(offset + index + tag).toBe(cache.addressBits)
    if (cache.ways !== 'full') {
      expect(fromFormat({ offset, index, ways: cache.ways }).capacity).toBe(cache.capacity)
    }

    const reverse = randomCacheReverse(rand)
    expect(solveCache(reverse)).toMatchObject({ offset: reverse.offset, index: reverse.index, tag: reverse.tag })
    const access = randomAmat(rand)
    expect(access.value).toBe(amat(access.levels, access.memory).value)
  }
  expect(signs.size).toBe(2)
})

test('Talloppgaver godtar grupperte sifre og valgfrie prefiks', () => {
  const rand = seeded(4160)
  const widths = new Set<string>()
  for (let i = 0; i < 100; i++) {
    const task = randomNumberTask(rand)
    expect(task.check(task.answer)).toBe(true)
    expect(task.check(task.answer.replace(/^0[bBxX]/, '').toLowerCase().split('').join(' '))).toBe(true)
    expect(task.check('')).toBe(false)
    const width = /i toerkomplement med (\d+) bit\.$/.exec(task.prompt)
    if (width) {
      widths.add(width[1])
      expect(task.check('0B' + task.answer)).toBe(true)
      expect(task.check('0' + task.answer)).toBe(false)
    }
  }
  expect([...widths].sort()).toEqual(['12', '16', '32', '8'])

  const values = [0.5, 0.99, 0, 0, 0]
  const smallest = randomNumberTask(() => values.shift()!)
  expect(smallest.prompt).toContain('`-2147483648`')
  expect(smallest.answer).toBe('1' + '0'.repeat(31))
  expect(smallest.check('0B' + smallest.answer)).toBe(true)
})

test('Øvelses-API gir fasit og delvis retting for dynamiske felt', () => {
  const coding = drills.koding.make(() => 0)
  const answers = { opcode: '011 0011', rs1: '00000', rs2: '00000', rd: '00001', funct3: '0b000', funct7: '0000000' }
  expect(coding.check(answers).ok).toBe(true)
  expect(coding.check({ ...answers, rd: '1' })).toEqual({
    ok: false,
    perInput: { opcode: true, rs1: true, rs2: true, rd: false, funct3: true, funct7: true },
  })
  expect(drills.dekoding.make(() => 0).check({ asm: ' ADD RA, ZERO, X0 ' }).ok).toBe(true)
  expect(drills.flyttall.make(() => 0).check({ decimal: '-0,0625' }).ok).toBe(true)
  expect(drills.flyttall.make(() => 0.5).check({ hex: '40 C0 00 00' }).ok).toBe(true)
  expect(drills.cache.make(() => 0).check({ capacity: '4096' }).ok).toBe(true)
  expect(drills.cache.make(() => 0.3).check({ amat: '4,85' }).ok).toBe(true)
  expect(drills.cache.make(() => 0.99).check({ offset: '8', index: '0', tag: '56' }).ok).toBe(true)
  for (const drill of Object.values(drills)) {
    const task = drill.make(seeded(42))
    expect(task.check({}).ok).toBe(false)
    expect(task.inputs.map(({ id }) => id)).toEqual(Object.keys(task.check({}).perInput))
    expect(task.steps.length).toBeGreaterThan(0)
  }
})

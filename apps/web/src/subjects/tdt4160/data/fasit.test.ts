// Regner ut fasiten på nytt der det går, og sammenligner med svarfeltene i eksamenene:
// maskinkode (med assembleren i lib/drill/riscv.ts) og flyttall (lib/drill/float.ts).
import { expect, test } from 'bun:test'
import { assemble } from '../lib/drill/riscv'
import { floatToHex, hexToFloat, parseDecimal } from '../lib/drill/float'
import { problems } from './exams'
import { matchesFasit } from './types'

/**
 * Felt der eksamenen selv bruker en annen koding enn standard RISC-V, nøkkel '<eksamen>:<oppgave>:<felt>'.
 * Fasiten følger da tabellen i oppgaven. Skriv hvorfor.
 */
const exceptions: Record<string, string> = {
  'k26:1.1:func7': 'Tabellen i oppgaven oppgir funct7 = 0110000 for sub.',
}

const clean = (v: string) => v.replace(/\s/g, '').replace(/^0b/i, '')

/** Feltene en instruksjon har, med eksamenens navn i små bokstaver: opcode, rd, rs1, rs2, funct3, funct7, imm, imm[11:5] … */
function expected(asm: string): ((label: string) => string | undefined) | null {
  const enc = assemble(asm)
  if ('error' in enc) return null
  const byName = new Map(enc.fields.map((f) => [f.name, f.bits]))
  const imm = enc.fields.find((f) => f.name === 'imm')
  const top = imm ? Number(/imm\[(\d+):/.exec(imm.label)?.[1] ?? imm.bits.length - 1) : 0
  const low = imm ? top - imm.bits.length + 1 : 0
  return (label) => {
    const l = label.toLowerCase().replace(/\s/g, '').replace(/^func(\d)$/, 'funct$1')
    if (byName.has(l)) return byName.get(l)
    if (!imm) return undefined
    if (l === 'imm' || l === 'immediate') return imm.bits
    const m = /^imm(?:ediate)?\[(\d+)(?::(\d+))?\]$/.exec(l)
    if (!m) return undefined
    const hi = Number(m[1])
    const lo = m[2] === undefined ? hi : Number(m[2])
    if (hi > top || lo < low) return undefined
    return imm.bits.slice(top - hi, top - lo + 1)
  }
}

test('maskinkoden i svarfeltene stemmer med assembleren', () => {
  const wrong: string[] = []
  let checked = 0
  for (const p of problems) {
    const fields = p.problem.fields
    const m = /^Angi maskinkode(?:n)? for (?:instruksjonen )?(.+?)(?:[.:](?:\s|$)|$)/im.exec(p.problem.q)
    if (!fields || !m || /^0x/i.test(m[1].trim())) continue
    const get = expected(m[1].replace(/[`*]/g, ''))
    if (!get) {
      wrong.push(`${p.key}: assembleren kjenner ikke «${m[1]}»`)
      continue
    }
    for (const f of fields) {
      const want = get(f.label)
      const key = `${p.key}:${f.label}`
      if (want === undefined || exceptions[key]) continue
      checked++
      if (clean(f.answer) !== want) wrong.push(`${key}: fasit ${f.answer}, assembleren gir ${want}`)
    }
  }
  expect(wrong).toEqual([])
  expect(checked).toBeGreaterThan(0)
})

test('flyttallene i svarfeltene stemmer', () => {
  const wrong: string[] = []
  for (const p of problems) {
    const fields = p.problem.fields
    if (fields?.length !== 1) continue
    const answer = fields[0].answer
    const toDec = /flyttallet (0x[0-9a-f]{8})/i.exec(p.problem.q)
    if (toDec) {
      const n = parseDecimal(answer)
      if (n === null || n !== hexToFloat(toDec[1])) wrong.push(`${p.key}: fasit ${answer}, riktig er ${hexToFloat(toDec[1])}`)
    }
    const toHex = /desimaltallet (-?[\d,.]+) som .*flyttall/i.exec(p.problem.q)
    if (toHex) {
      const n = parseDecimal(toHex[1].replace(/\.$/, ''))
      const hex = n === null ? '' : floatToHex(n)
      if (clean(answer).toUpperCase().replace(/^0X/, '') !== hex.toUpperCase().replace(/^0X/, '')) wrong.push(`${p.key}: fasit ${answer}, riktig er ${hex}`)
    }
  }
  expect(wrong).toEqual([])
})

test('matchesFasit: rødt bare når svaret ditt er noe annet enn fasiten', () => {
  for (const [input, answer] of [
    ['0000 1010', '00001010'], ['0x0a', '0x0A'], ['0A', '0x0A'], ['1.17', '1,17'], ['0,040', '0,04'],
    ['10400', '10 400'], ['32 kib', '32 KiB'], ['1', 'X'], ['00010100', 'XX0XX1XX'], ['ja', 'Ja'],
  ]) expect(matchesFasit(input, answer), `${input} vs ${answer}`).toBe(true)
  for (const [input, answer] of [
    ['1010', '00001010'], ['01011011', '01011010'], ['0x0B', '0x0A'], ['1,2', '1,17'], ['00100100', 'XX0XX1XX'],
    ['11', 'X'], ['Nei', 'Ja'],
  ]) expect(matchesFasit(input, answer), `${input} vs ${answer}`).toBe(false)
  for (const p of problems) for (const f of p.problem.fields ?? []) expect(matchesFasit(f.answer, f.answer)).toBe(true)
})

import { expect, test } from 'bun:test'
import { seeded } from './drill/rand'
import { assemble } from './riscv'
import { asm, controlFor, effects, encode, grade, klassFromControl, klassOf, ops, randomInstr, signals, simulate, type Control, type Instr } from './datapath'

const word = (src: string) => new DataView(assemble(src).sections['.text'].buffer).getUint32(0, true)

test('maskinkoden er den samme som assembleren lager', () => {
  const rand = seeded(7)
  for (let n = 0; n < 200; n++) {
    const i = randomInstr(rand, ops[n % ops.length])
    // beq-målet er relativt til PC, og assembleren legger instruksjonen på adresse 0.
    expect(encode(i)).toBe(word(asm(i)))
  }
})

test('riktig kontrollord gjør det instruksjonen skal', () => {
  const rand = seeded(11)
  for (let n = 0; n < 300; n++) {
    const i = randomInstr(rand)
    const s = simulate(i, controlFor(i))
    const a = i.regs[i.rs1]
    const b = i.regs[i.rs2]
    const k = klassOf(i.op)
    if (k === 'R') {
      const want = i.op === 'add' ? a + b : i.op === 'sub' ? a - b : i.op === 'and' ? a & b : a | b
      expect(s.regWrite).toEqual({ rd: i.rd, value: want })
      expect(s.memWrite).toBeNull()
    }
    if (k === 'lw') expect(s.regWrite).toEqual({ rd: i.rd, value: i.memWord })
    if (k === 'sw') {
      expect(s.memWrite).toEqual({ addr: a + i.imm, value: b })
      expect(s.regWrite).toBeNull()
    }
    expect(s.nextPc).toBe(k === 'beq' && a === b ? i.pc + i.imm : i.pc + 4)
  }
})

test('X står bare der 0 og 1 gir samme resultat', () => {
  const rand = seeded(3)
  for (let n = 0; n < 200; n++) {
    const i = randomInstr(rand)
    const c = controlFor(i)
    const fx = (ctl: Control) => {
      const s = simulate(i, ctl)
      return effects(s, i)
    }
    for (const sig of signals) {
      if (c[sig] !== 'X') continue
      expect(fx({ ...c, [sig]: 0 })).toEqual(fx({ ...c, [sig]: 1 }))
    }
    // Et X i et signal som betyr noe, gjør resultatet ukjent. (For beq kan rs2 tilfeldigvis være lik immediate.)
    if (klassOf(i.op) !== 'beq') expect(effects(simulate(i, { ...c, ALUSrc: 'X' }), i).join(' ')).toContain('?')
  }
})

test('eksamensfasitene: K26 2.1 (sw) og K25 (R-type og lw)', () => {
  const base: Omit<Instr, 'op'> = { rd: 0, rs1: 7, rs2: 4, imm: 32, pc: 64, regs: Array(32).fill(5), memWord: 9 }
  const sw = controlFor({ ...base, op: 'sw' })
  expect(sw).toEqual({ RegWrite: 0, ALUSrc: 1, MemRead: 0, MemWrite: 1, MemtoReg: 'X', Branch: 0, PCSrc: 0, ALUOp1: 0, ALUOp0: 0 })
  expect(controlFor({ ...base, op: 'add', rd: 3 })).toMatchObject({ RegWrite: 1, ALUSrc: 0, PCSrc: 0, MemWrite: 0, MemRead: 0, MemtoReg: 0 })
  expect(controlFor({ ...base, op: 'lw', rd: 3 })).toMatchObject({ RegWrite: 1, ALUSrc: 1, PCSrc: 0, MemWrite: 0, MemRead: 1, MemtoReg: 1 })
})

test('retting med eksamensregelen og klassen fra et kontrollord', () => {
  const i = randomInstr(seeded(1), 'sw')
  const right = controlFor(i)
  expect(grade(i, right)).toMatchObject({ points: 4.5, max: 4.5, allRight: true })
  const g = grade(i, { ...right, MemtoReg: 0, RegWrite: 1, ALUOp0: undefined })
  expect(g.marks.MemtoReg).toBe('burde-vaert-x')
  expect(g.marks.RegWrite).toBe('feil')
  expect(g.marks.ALUOp0).toBe('tom')
  expect(g.points).toBe(4.5 - 0.75 - 0.75 - 0.5)
  for (const op of ops) {
    const j = randomInstr(seeded(5), op)
    expect(klassFromControl(controlFor(j))).toBe(klassOf(op))
  }
})

// Enkeltsykelprosessoren i P&H figur 4.21 som modell: instruksjonene den kan (add, sub, and, or, lw, sw, beq),
// maskinkoden, kontrollordet og en simulering av én klokkesykel. Simuleringen tar et kontrollord der hvert signal
// kan være 0, 1, X eller ikke satt, og regner ut verdien på hver ledning med tre-verdi-logikk (null = ukjent).
// Slik kan diagrammet (components/Datapath.tsx) vise hva et kontrollord faktisk gjør, også når det er feil.
import { int, pick, type Rand } from './drill/rand'

export const ops = ['add', 'sub', 'and', 'or', 'lw', 'sw', 'beq'] as const
export type Op = (typeof ops)[number]
export type Klass = 'R' | 'lw' | 'sw' | 'beq'
export const klasses: Klass[] = ['R', 'lw', 'sw', 'beq']
export const klassName: Record<Klass, string> = { R: 'R-type (add, sub, and, or)', lw: 'lw', sw: 'sw', beq: 'beq' }
export const klassOf = (op: Op): Klass => (op === 'lw' || op === 'sw' || op === 'beq' ? op : 'R')

export const signals = ['RegWrite', 'ALUSrc', 'MemRead', 'MemWrite', 'MemtoReg', 'Branch', 'PCSrc', 'ALUOp1', 'ALUOp0'] as const
export type Signal = (typeof signals)[number]
export type Bit = 0 | 1 | 'X'
export type Control = Record<Signal, Bit>
/** Et kontrollord som er under utfylling: signaler som ikke er satt, er undefined. */
export type PartialControl = Partial<Record<Signal, Bit>>

export type Instr = {
  op: Op
  rd: number
  rs1: number
  rs2: number
  /** Konstanten slik den står i assembly: forskyvning i byte for lw, sw og beq. */
  imm: number
  pc: number
  /** Hele registerfila (x0 = 0). Også registre instruksjonen ikke bruker har verdier, som i ekte maskinvare. */
  regs: number[]
  /** Ordet som ligger på adressen lw leser fra. */
  memWord: number
}

// ── Maskinkode ──────────────────────────────────────────────

const rFunct: Record<'add' | 'sub' | 'and' | 'or', [funct7: number, funct3: number]> = { add: [0, 0], sub: [0x20, 0], and: [0, 7], or: [0, 6] }
export const opcodes: Record<Klass, number> = { R: 0b0110011, lw: 0b0000011, sw: 0b0100011, beq: 0b1100011 }

export function encode(i: Instr): number {
  const k = klassOf(i.op)
  const imm = i.imm & 0xfff
  if (k === 'R') {
    const [f7, f3] = rFunct[i.op as keyof typeof rFunct]
    return ((f7 << 25) | (i.rs2 << 20) | (i.rs1 << 15) | (f3 << 12) | (i.rd << 7) | opcodes.R) >>> 0
  }
  if (k === 'lw') return ((imm << 20) | (i.rs1 << 15) | (2 << 12) | (i.rd << 7) | opcodes.lw) >>> 0
  if (k === 'sw') return (((imm >> 5) << 25) | (i.rs2 << 20) | (i.rs1 << 15) | (2 << 12) | ((imm & 31) << 7) | opcodes.sw) >>> 0
  const b = i.imm & 0x1fff
  return (
    ((((b >> 12) & 1) << 31) | (((b >> 5) & 0x3f) << 25) | (i.rs2 << 20) | (i.rs1 << 15) | (0 << 12) | (((b >> 1) & 0xf) << 8) | (((b >> 11) & 1) << 7) | opcodes.beq) >>> 0
  )
}

export type Field = { name: string; bits: string; hi: number; lo: number; feeds: Wire | null }

const bitsOf = (word: number, hi: number, lo: number) => ((word >>> lo) & ((1 << (hi - lo + 1)) - 1)).toString(2).padStart(hi - lo + 1, '0')

/** Feltene i instruksjonsordet, fra bit 31 til bit 0, og hvilken ledning hvert felt går ut på. */
export function fields(i: Instr): Field[] {
  const w = encode(i)
  const f = (name: string, hi: number, lo: number, feeds: Wire | null): Field => ({ name, bits: bitsOf(w, hi, lo), hi, lo, feeds })
  const k = klassOf(i.op)
  if (k === 'R') return [f('funct7', 31, 25, 'inst-aluctl'), f('rs2', 24, 20, 'inst-rs2'), f('rs1', 19, 15, 'inst-rs1'), f('funct3', 14, 12, 'inst-aluctl'), f('rd', 11, 7, 'inst-rd'), f('opcode', 6, 0, 'inst-ctrl')]
  if (k === 'lw') return [f('imm[11:0]', 31, 20, 'inst-imm'), f('rs1', 19, 15, 'inst-rs1'), f('funct3', 14, 12, 'inst-aluctl'), f('rd', 11, 7, 'inst-rd'), f('opcode', 6, 0, 'inst-ctrl')]
  if (k === 'sw') return [f('imm[11:5]', 31, 25, 'inst-imm'), f('rs2', 24, 20, 'inst-rs2'), f('rs1', 19, 15, 'inst-rs1'), f('funct3', 14, 12, 'inst-aluctl'), f('imm[4:0]', 11, 7, 'inst-imm'), f('opcode', 6, 0, 'inst-ctrl')]
  return [f('imm[12|10:5]', 31, 25, 'inst-imm'), f('rs2', 24, 20, 'inst-rs2'), f('rs1', 19, 15, 'inst-rs1'), f('funct3', 14, 12, 'inst-aluctl'), f('imm[4:1|11]', 11, 7, 'inst-imm'), f('opcode', 6, 0, 'inst-ctrl')]
}

export function asm(i: Instr): string {
  const k = klassOf(i.op)
  if (k === 'R') return `${i.op} x${i.rd}, x${i.rs1}, x${i.rs2}`
  if (k === 'lw') return `lw x${i.rd}, ${i.imm}(x${i.rs1})`
  if (k === 'sw') return `sw x${i.rs2}, ${i.imm}(x${i.rs1})`
  return `beq x${i.rs1}, x${i.rs2}, ${i.imm}`
}

export const hex = (n: number, digits = 8) => `0x${(n >>> 0).toString(16).toUpperCase().padStart(digits, '0')}`

// ── Kontrollordet ───────────────────────────────────────────

const table: Record<Klass, Omit<Control, 'PCSrc'>> = {
  R: { RegWrite: 1, ALUSrc: 0, MemRead: 0, MemWrite: 0, MemtoReg: 0, Branch: 0, ALUOp1: 1, ALUOp0: 0 },
  lw: { RegWrite: 1, ALUSrc: 1, MemRead: 1, MemWrite: 0, MemtoReg: 1, Branch: 0, ALUOp1: 0, ALUOp0: 0 },
  sw: { RegWrite: 0, ALUSrc: 1, MemRead: 0, MemWrite: 1, MemtoReg: 'X', Branch: 0, ALUOp1: 0, ALUOp0: 0 },
  beq: { RegWrite: 0, ALUSrc: 0, MemRead: 0, MemWrite: 0, MemtoReg: 'X', Branch: 1, ALUOp1: 0, ALUOp0: 1 },
}

export const taken = (i: Instr) => i.op === 'beq' && i.regs[i.rs1] === i.regs[i.rs2]

/** Riktig kontrollord. PCSrc er Branch AND Zero, så for beq avhenger det av registerverdiene. */
export function controlFor(i: Instr): Control {
  return { ...table[klassOf(i.op)], PCSrc: taken(i) ? 1 : 0 }
}

/** Kort begrunnelse for hvert signal, slik du ville skrevet den på eksamen. */
export function why(i: Instr, s: Signal): string {
  const k = klassOf(i.op)
  const c = controlFor(i)
  switch (s) {
    case 'RegWrite':
      return k === 'R' || k === 'lw' ? `Resultatet skal skrives til x${i.rd}.` : `${i.op} endrer ingen register.`
    case 'ALUSrc':
      return k === 'R' ? 'ALU-en skal ha verdien i rs2.' : k === 'beq' ? 'ALU-en sammenligner rs1 og rs2, ikke immediate.' : 'Adressen er rs1 + immediate.'
    case 'MemRead':
      return k === 'lw' ? 'Ordet hentes fra dataminnet.' : 'Dataminnet skal ikke leses.'
    case 'MemWrite':
      return k === 'sw' ? `Verdien i x${i.rs2} skrives til minnet.` : 'Dataminnet skal ikke endres.'
    case 'MemtoReg':
      return k === 'R' ? 'ALU-resultatet skal til registerfila.' : k === 'lw' ? 'Det som ble lest fra minnet skal til registerfila.' : 'X: RegWrite er 0, så verdien muxen velger blir ikke skrevet noe sted.'
    case 'Branch':
      return k === 'beq' ? 'Instruksjonen er et betinget hopp.' : 'Ikke et hopp.'
    case 'PCSrc':
      return k === 'beq'
        ? c.PCSrc === 1
          ? `Branch AND Zero: x${i.rs1} = x${i.rs2}, så ALU-en gir 0 og hoppet tas.`
          : `Branch AND Zero: x${i.rs1} ≠ x${i.rs2}, så Zero er 0 og neste instruksjon er PC + 4.`
        : 'Neste instruksjon er PC + 4.'
    case 'ALUOp1':
    case 'ALUOp0':
      return k === 'R' ? 'ALUOp = 10: funct-feltene bestemmer operasjonen.' : k === 'beq' ? 'ALUOp = 01: subtraksjon, så Zero sier om registerverdiene er like.' : 'ALUOp = 00: addisjon for å regne ut adressen.'
  }
}

// ── Simulering av én sykel ──────────────────────────────────

export type Wire =
  | 'pc-imem' | 'pc-add4' | 'pc-addb' | 'add4-mux' | 'addb-mux' | 'mux-pc'
  | 'inst-ctrl' | 'inst-rs1' | 'inst-rs2' | 'inst-rd' | 'inst-imm' | 'inst-aluctl'
  | 'rd1-alu' | 'rd2-mux' | 'rd2-dmem' | 'imm-mux' | 'imm-shl' | 'shl-addb' | 'mux-alu'
  | 'aluctl-alu' | 'alu-dmem' | 'alu-wbmux' | 'zero-and' | 'dmem-wbmux' | 'wbmux-reg'

export type AluFn = 'add' | 'sub' | 'and' | 'or'
export const aluCode: Record<AluFn, string> = { and: '0000', or: '0001', add: '0010', sub: '0110' }

type V = number | null

export type Sim = {
  word: number
  pc4: number
  rd1: number
  rd2: number
  /** Det ImmGen gir ut (for beq: forskyvningen delt på 2, før «shift left 1»). Null for R-type, som ikke har immediate. */
  imm: V
  aluB: V
  fn: AluFn | null
  alu: V
  zero: 0 | 1 | null
  target: V
  memData: V
  wb: V
  pcSrc: 0 | 1 | null
  nextPc: V
  /** Hva sykelen gjør med tilstanden. null = ingenting, 'ukjent' = avhenger av et signal som ikke er bestemt. */
  regWrite: { rd: number; value: V } | null | 'ukjent'
  memWrite: { addr: V; value: number } | null | 'ukjent'
  memRead: boolean | 'ukjent'
  /** Ledningene som bærer en verdi som brukes. */
  used: Set<Wire>
}

const known = (b: Bit | undefined): b is 0 | 1 => b === 0 || b === 1
const mux = (sel: Bit | undefined, a: V, b: V): V => (sel === 0 ? a : sel === 1 ? b : a !== null && a === b ? a : null)
const toI32 = (n: number) => n | 0

export function immOf(i: Instr): V {
  const k = klassOf(i.op)
  if (k === 'R') return null
  return k === 'beq' ? i.imm >> 1 : i.imm
}

export function aluFn(aluOp1: Bit | undefined, aluOp0: Bit | undefined, i: Instr): AluFn | null {
  if (!known(aluOp1) || !known(aluOp0)) return null
  if (aluOp1 === 0) return aluOp0 === 0 ? 'add' : 'sub'
  if (aluOp0 === 1) return null
  // ALUOp = 10: funct7 bit 30 og funct3 bestemmer. Andre felt (som funct3 = 010 i lw og sw) gir ingen kjent operasjon.
  const w = encode(i)
  const f3 = (w >>> 12) & 7
  const f30 = (w >>> 30) & 1
  if (f3 === 0) return f30 ? 'sub' : 'add'
  if (f3 === 7) return 'and'
  if (f3 === 6) return 'or'
  return null
}

const apply = (fn: AluFn, a: number, b: number) => toI32(fn === 'add' ? a + b : fn === 'sub' ? a - b : fn === 'and' ? a & b : a | b)

export function simulate(i: Instr, c: PartialControl): Sim {
  const word = encode(i)
  const k = klassOf(i.op)
  const fieldRs2 = (word >>> 20) & 31
  const rd1 = i.regs[i.rs1]
  // Read register 2 får alltid bit 24:20, også for lw der de bitene er en del av immediate.
  const rd2 = i.regs[fieldRs2]
  const imm = immOf(i)
  const aluB = mux(c.ALUSrc, rd2, imm)
  const fn = aluFn(c.ALUOp1, c.ALUOp0, i)
  const alu = fn && aluB !== null ? apply(fn, rd1, aluB) : null
  const zero = alu === null ? null : alu === 0 ? 1 : 0
  const pc4 = i.pc + 4
  const target = imm === null ? null : i.pc + imm * 2
  const memData = c.MemRead === 1 ? (alu === null ? null : i.memWord) : c.MemRead === 0 ? null : null
  const wb = mux(c.MemtoReg, alu, memData)
  // PCSrc = Branch AND Zero. 0 AND noe er 0, også når det andre er ukjent.
  const pcSrc: 0 | 1 | null = c.Branch === 0 || zero === 0 ? 0 : c.Branch === 1 && zero === 1 ? 1 : c.Branch === undefined && known(c.PCSrc) ? c.PCSrc : null
  const nextPc = pcSrc === 0 ? pc4 : pcSrc === 1 ? target : null

  const regWrite = c.RegWrite === 0 ? null : c.RegWrite === 1 ? { rd: i.rd, value: wb } : 'ukjent'
  const memWrite = c.MemWrite === 0 ? null : c.MemWrite === 1 ? { addr: alu, value: rd2 } : 'ukjent'
  const memRead = c.MemRead === 1 ? true : c.MemRead === 0 ? false : 'ukjent'

  // Ledninger lyser for signaler som er 1 eller X (kanskje). Signaler som ikke er satt ennå, tenner ingenting.
  const may = (b: Bit | undefined) => b === 1 || b === 'X'
  const may0 = (b: Bit | undefined) => b === 0 || b === 'X'
  const used = new Set<Wire>(['pc-imem', 'pc-add4', 'inst-ctrl', 'mux-pc'])
  const add = (...w: Wire[]) => w.forEach((x) => used.add(x))
  if (pcSrc !== 1) add('add4-mux')
  if (pcSrc === 1 || (pcSrc === null && may(c.Branch))) add('pc-addb', 'inst-imm', 'imm-shl', 'shl-addb', 'addb-mux')
  // ALU-en brukes hvis resultatet går videre: til minnet, til registerfila eller som Zero til et hopp.
  const memUsed = may(c.MemRead) || may(c.MemWrite)
  const wbAlu = may(c.RegWrite) && may0(c.MemtoReg)
  const wbMem = may(c.RegWrite) && may(c.MemtoReg) && may(c.MemRead)
  const branchUsed = may(c.Branch)
  if (memUsed || wbAlu || branchUsed) {
    add('inst-rs1', 'rd1-alu', 'mux-alu', 'aluctl-alu')
    if (may(c.ALUOp1)) add('inst-aluctl')
    if (may0(c.ALUSrc)) add('inst-rs2', 'rd2-mux')
    if (may(c.ALUSrc) && k !== 'R') add('inst-imm', 'imm-mux')
  }
  if (memUsed) add('alu-dmem')
  if (may(c.MemWrite)) add('inst-rs2', 'rd2-dmem')
  if (branchUsed) add('zero-and')
  if (wbAlu) add('alu-wbmux')
  if (wbMem) add('dmem-wbmux')
  if (may(c.RegWrite)) add('inst-rd', 'wbmux-reg')

  return { word, pc4, rd1, rd2, imm, aluB, fn, alu, zero, target, memData, wb, pcSrc, nextPc, regWrite, memWrite, memRead, used }
}

/** Det sykelen gjør, som korte linjer: «x5 ← 42», «Mem[108] ← 7», «PC ← 68». */
export function effects(s: Sim, i: Instr): string[] {
  const v = (n: V) => (n === null ? '?' : String(n))
  const out: string[] = []
  if (s.regWrite === 'ukjent') out.push(`x${i.rd} skrives kanskje`)
  else if (s.regWrite) out.push(i.rd === 0 ? 'x0 ← (forkastes, x0 er alltid 0)' : `x${s.regWrite.rd} ← ${v(s.regWrite.value)}`)
  if (s.memWrite === 'ukjent') out.push('Minnet skrives kanskje')
  else if (s.memWrite) out.push(`Mem[${v(s.memWrite.addr)}] ← ${s.memWrite.value}`)
  if (s.memRead === true && !(s.regWrite && s.regWrite !== 'ukjent')) out.push(`Leser Mem[${v(s.alu)}]`)
  out.push(`PC ← ${v(s.nextPc)}`)
  return out
}

// ── Retting ─────────────────────────────────────────────────

export type Mark = 'riktig' | 'feil' | 'tom' | 'burde-vaert-x'
export type Graded = { marks: Record<Signal, Mark>; points: number; max: number; allRight: boolean }

/** Eksamensregelen: +0,5 for riktig, −0,25 for feil, 0 for tomt. X kreves der X er mulig. */
export function grade(i: Instr, answer: PartialControl, include: readonly Signal[] = signals): Graded {
  const right = controlFor(i)
  const marks = {} as Record<Signal, Mark>
  let points = 0
  for (const s of include) {
    const a = answer[s]
    const r = right[s]
    const m: Mark = a === undefined ? 'tom' : a === r ? 'riktig' : r === 'X' ? 'burde-vaert-x' : 'feil'
    marks[s] = m
    points += m === 'riktig' ? 0.5 : m === 'tom' ? 0 : -0.25
  }
  return { marks, points, max: include.length * 0.5, allRight: include.every((s) => marks[s] === 'riktig') }
}

/** Hvilken instruksjonsklasse et kontrollord hører til (ser bort fra PCSrc, som avhenger av Zero). */
export function klassFromControl(c: PartialControl): Klass | null {
  return klasses.find((k) => (Object.keys(table[k]) as (keyof (typeof table)[Klass])[]).every((s) => c[s] === table[k][s])) ?? null
}

// ── Tilfeldige instruksjoner ────────────────────────────────

const small = (rand: Rand) => int(rand, 1, 60)

export function randomInstr(rand: Rand, op: Op = pick(rand, ops), opts: { taken?: boolean } = {}): Instr {
  const regs = Array.from({ length: 32 }, (_, n) => (n === 0 ? 0 : small(rand)))
  const distinct = (avoid: number[]) => {
    let r = int(rand, 1, 31)
    while (avoid.includes(r)) r = int(rand, 1, 31)
    return r
  }
  const rs1 = distinct([])
  const rs2 = distinct([rs1])
  const rd = distinct([rs1, rs2])
  const pc = 4 * int(rand, 16, 64)
  let imm = 0
  if (op === 'lw' || op === 'sw') {
    regs[rs1] = 4 * int(rand, 250, 500) // en basisadresse
    imm = 4 * int(rand, -4, 16)
  } else if (op === 'beq') {
    imm = 4 * pick(rand, [-6, -4, -3, -2, 2, 3, 4, 5, 8])
    const isTaken = opts.taken ?? rand() < 0.5
    if (isTaken) regs[rs2] = regs[rs1]
    else if (regs[rs2] === regs[rs1]) regs[rs2] = regs[rs1] + 1
  }
  return { op, rd: op === 'sw' || op === 'beq' ? 0 : rd, rs1, rs2: op === 'lw' ? 0 : rs2, imm, pc, regs, memWord: small(rand) * 3 }
}

// ── Trinnene i «Følg signalet» ──────────────────────────────

export const stages = ['IF', 'ID', 'EX', 'MEM', 'WB'] as const
export type Stage = (typeof stages)[number]

export const stageWires: Record<Stage, Wire[]> = {
  IF: ['pc-imem', 'pc-add4'],
  ID: ['inst-ctrl', 'inst-rs1', 'inst-rs2', 'inst-rd', 'inst-imm', 'inst-aluctl'],
  EX: ['rd1-alu', 'rd2-mux', 'imm-mux', 'mux-alu', 'aluctl-alu', 'zero-and', 'pc-addb', 'imm-shl', 'shl-addb'],
  MEM: ['alu-dmem', 'rd2-dmem'],
  WB: ['alu-wbmux', 'dmem-wbmux', 'wbmux-reg', 'add4-mux', 'addb-mux', 'mux-pc'],
}

export function stageText(st: Stage, i: Instr, s: Sim): string {
  const k = klassOf(i.op)
  switch (st) {
    case 'IF':
      return `PC = ${i.pc} sender adressen til instruksjonsminnet, som gir ut ${hex(s.word)}. Samtidig regner adderen PC + 4 = ${s.pc4}.`
    case 'ID':
      return k === 'R'
        ? `Kontrollenheten ser opcode ${bitsOf(s.word, 6, 0)} (R-type) og setter kontrollordet. Registerfila leser x${i.rs1} = ${s.rd1} og x${i.rs2} = ${s.rd2}.`
        : k === 'lw'
          ? `Opcode ${bitsOf(s.word, 6, 0)} betyr lw. Registerfila leser basisadressen x${i.rs1} = ${s.rd1}, og ImmGen gir forskyvningen ${s.imm}.`
          : k === 'sw'
            ? `Opcode ${bitsOf(s.word, 6, 0)} betyr sw. Registerfila leser x${i.rs1} = ${s.rd1} (adressen) og x${i.rs2} = ${s.rd2} (verdien som skal lagres). ImmGen gir ${s.imm}.`
            : `Opcode ${bitsOf(s.word, 6, 0)} betyr beq. Registerfila leser x${i.rs1} = ${s.rd1} og x${i.rs2} = ${s.rd2}. ImmGen gir ${s.imm}, som blir ${i.imm} etter skift.`
    case 'EX':
      return k === 'beq'
        ? `ALU-en regner ${s.rd1} − ${s.rd2} = ${s.alu}, så Zero = ${s.zero}. Den egne adderen regner hoppmålet ${i.pc} + ${i.imm} = ${s.target}.`
        : `ALU-en regner ${s.rd1} ${s.fn === 'sub' ? '−' : s.fn === 'and' ? 'AND' : s.fn === 'or' ? 'OR' : '+'} ${s.aluB} = ${s.alu}${k === 'R' ? '' : ', som er minneadressen'}.`
    case 'MEM':
      return k === 'lw' ? `Dataminnet leser Mem[${s.alu}] = ${i.memWord}.` : k === 'sw' ? `Dataminnet skriver ${s.rd2} til Mem[${s.alu}].` : 'Dataminnet brukes ikke.'
    case 'WB':
      return k === 'R' || k === 'lw'
        ? `MemtoReg velger ${k === 'lw' ? 'minnedata' : 'ALU-resultatet'}, og ${s.wb} skrives til x${i.rd}. PC blir ${s.nextPc}.`
        : k === 'sw'
          ? `Ingenting skrives til registerfila. PC blir ${s.nextPc}.`
          : `Branch AND Zero = ${s.pcSrc}, så PC-muxen velger ${s.pcSrc ? `hoppmålet ${s.target}` : `PC + 4 = ${s.pc4}`}.`
  }
}

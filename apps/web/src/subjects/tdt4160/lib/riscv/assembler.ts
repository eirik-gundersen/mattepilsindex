import { operations, registers, signExtend } from './isa'
import { AssemblyError, sectionStarts, type Program, type Section } from './model'
import { evaluate, parseLine, symbolPattern, type SourceLine } from './syntax'

type Resolve = (expression: string, address?: number) => { value: bigint; usesLabel: boolean }
type Emit = (bytes: DataView, resolve: Resolve) => void
type Fragment = { section: Section; offset: number; line: number; emit: Emit }
type Value = { address: number; line: number }

const maxSectionBytes = 8 * 1024 * 1024
const utf8 = new TextEncoder()
const dataWidths = new Map([
  ['.byte', 1], ['.half', 2], ['.short', 2], ['.2byte', 2],
  ['.word', 4], ['.long', 4], ['.4byte', 4], ['.dword', 8],
])
const loadOps = new Set(['lb', 'lbu', 'lh', 'lhu', 'lw'])
const storeOps = new Set(['sb', 'sh', 'sw'])
const strings = new Set(['.string', '.ascii', '.asciz'])
const spaces = new Set(['.zero', '.space'])
const alignments = new Set(['.align', '.p2align', '.balign'])
const globals = new Set(['.globl', '.global'])
const constantDirectives = new Set(['.equ', '.set'])

export const directives = [
  ...Object.keys(sectionStarts), ...dataWidths.keys(), ...strings, ...spaces, ...alignments, ...globals, ...constantDirectives,
]

// Operand indexes in pseudo expansions are numeric; fixed operands are strings.
export const aliases = new Map<string, [number, string, ...Array<number | string>]>([
  ['nop', [0, 'addi', 'zero', 'zero', '0']],
  ['mv', [2, 'addi', 0, 1, '0']],
  ['neg', [2, 'sub', 0, 'zero', 1]],
  ['not', [2, 'xori', 0, 1, '-1']],
  ['seqz', [2, 'sltiu', 0, 1, '1']],
  ['snez', [2, 'sltu', 0, 'zero', 1]],
  ['sltz', [2, 'slt', 0, 1, 'zero']],
  ['sgtz', [2, 'slt', 0, 'zero', 1]],
  ['j', [1, 'jal', 'zero', 0]],
  ['jr', [1, 'jalr', 'zero', 0, '0']],
  ['ret', [0, 'jalr', 'zero', 'ra', '0']],
  ['beqz', [2, 'beq', 0, 'zero', 1]],
  ['bnez', [2, 'bne', 0, 'zero', 1]],
  ['bgez', [2, 'bge', 0, 'zero', 1]],
  ['blez', [2, 'bge', 'zero', 0, 1]],
  ['bltz', [2, 'blt', 0, 'zero', 1]],
  ['bgtz', [2, 'blt', 'zero', 0, 1]],
  ['bgt', [3, 'blt', 1, 0, 2]],
  ['ble', [3, 'bge', 1, 0, 2]],
  ['bgtu', [3, 'bltu', 1, 0, 2]],
  ['bleu', [3, 'bgeu', 1, 0, 2]],
])

const loadImmediate = 'li'
const addressPseudos = new Set(['la', 'call', 'tail'])
export const instructionNames = [...operations.keys(), ...aliases.keys(), loadImmediate, ...addressPseudos]

function count(line: SourceLine, min: number, max = min) {
  if (line.args.length < min || line.args.length > max) {
    const expected = min === max ? min : `${min}–${max}`
    throw new AssemblyError(`«${line.op}» forventer ${expected} operander.`, line.line)
  }
}

function reg(name: string, line: number) {
  const index = registers.get(name)
  if (index === undefined) throw new AssemblyError(`Ukjent register «${name}».`, line)
  return index
}

function fit(value: bigint, bits: number, line: number, signed = true, unsigned = true) {
  const width = BigInt(bits)
  const lower = signed ? -(1n << (width - 1n)) : 0n
  const upper = 1n << (unsigned ? width : width - 1n)
  if (value < lower || value >= upper) throw new AssemblyError(`${value} passer ikke i ${bits} bit.`, line)
  return value
}

function upperImmediate(value: number) {
  return ((value + 0x800) >>> 12) & 0xfffff
}

function uint(value: bigint) {
  return Number(BigInt.asUintN(32, value))
}

function registerFields(rd: number, rs1: number, rs2 = 0) {
  return rd << 7 | rs1 << 15 | rs2 << 20
}

function memoryOperand(operand: string) {
  return /^(.*?)\(\s*([\w]+)\s*\)$/.exec(operand)
}

function encode(source: SourceLine, pc: number, resolve: Resolve): number {
  const { op, args, line } = source
  const code = operations.get(op)
  if (code === undefined) throw new AssemblyError(`Ukjent instruksjon «${op}».`, line)
  const r = (operand: string) => reg(operand, line)
  const imm = (operand: string, bits: number, signed: boolean, unsigned: boolean) => {
    const { value } = resolve(operand, pc)
    const bitPattern = /^\+?0(?:x[0-9a-f]+|b[01]+)$/i.test(operand)
    // Hex/bin immediates may spell a signed value using its field or RV32 bit pattern.
    const converted = signed && bitPattern && value >= 0n && value <= 0xffffffffn
      ? BigInt.asIntN(value < 1n << BigInt(bits) ? bits : 32, value)
      : value
    return Number(fit(converted, bits, line, signed, unsigned))
  }
  const relative = (operand: string, bits: number) => {
    const { value, usesLabel } = resolve(operand, pc)
    const offset = Number(fit(usesLabel ? value - BigInt(pc) : value, bits, line, true, false))
    if (offset % 2) throw new AssemblyError('Hoppavstanden må være et partall.', line)
    return offset
  }

  switch (code & 0x7f) {
    case 0x33:
      count(source, 3)
      return code | registerFields(r(args[0]), r(args[1]), r(args[2]))
    case 0x13: {
      count(source, 3)
      const shift = op === 'slli' || op === 'srli' || op === 'srai'
      return code | registerFields(r(args[0]), r(args[1])) | imm(args[2], shift ? 5 : 12, !shift, shift) << 20
    }
    case 0x03:
    case 0x23:
    case 0x67: {
      count(source, 2, 3)
      const mem = memoryOperand(args[1])
      // Ripes godtar `jalr rd, rs1` som `jalr rd, 0(rs1)`. Laste- og lagreinstruksjoner må ha offset(register).
      if (args.length === 2 && !mem && op !== 'jalr') throw new AssemblyError('Forventet offset(register).', line)
      const base = mem ? mem[2] : op === 'jalr' ? args[1] : args[2]
      const offset = mem ? mem[1].trim() || '0' : op === 'jalr' ? (args[2] ?? '0') : args[1]
      if (mem && args.length !== 2) throw new AssemblyError('For mange minneoperander.', line)
      const immediate = imm(offset, 12, true, false)
      if (storeOps.has(op)) {
        return code | registerFields(immediate & 31, r(base), r(args[0])) | (immediate >> 5) << 25
      }
      return code | registerFields(r(args[0]), r(base)) | immediate << 20
    }
    case 0x63: {
      count(source, 3)
      const offset = relative(args[2], 13)
      return code | registerFields(0, r(args[0]), r(args[1])) |
        (offset & 0x1000) << 19 | (offset & 0x7e0) << 20 | (offset & 0x1e) << 7 | (offset & 0x800) >>> 4
    }
    case 0x37:
    case 0x17:
      count(source, 2)
      return code | r(args[0]) << 7 | imm(args[1], 20, true, true) << 12
    case 0x6f: {
      count(source, 1, 2)
      const rd = args.length === 1 ? 1 : r(args[0])
      const offset = relative(args.at(-1)!, 21)
      return code | rd << 7 | (offset & 0x100000) << 11 | (offset & 0x7fe) << 20 |
        (offset & 0x800) << 9 | (offset & 0xff000)
    }
    case 0x0f:
      if (op === 'fence.i' || args.length === 0) {
        count(source, 0)
        return op === 'fence' ? code | 0x0ff00000 : code
      }
      count(source, 2)
      return code | fenceMask(args[0], line) << 24 | fenceMask(args[1], line) << 20
    default:
      count(source, 0)
      return code
  }
}

function fenceMask(operand: string, line: number) {
  if (!/^i?o?r?w?$/.test(operand)) throw new AssemblyError(`Ugyldig fence-operand «${operand}».`, line)
  return [...operand].reduce((mask, char) => mask | (8 >> 'iorw'.indexOf(char)), 0)
}

function prepareInstruction(source: SourceLine, pc: number, constant: Resolve): { words: number; emit: Emit } {
  const { op, args, line } = source
  const regular = (op: string, args: string[]) => ({
    words: 1,
    emit: (bytes: DataView, resolve: Resolve) => bytes.setUint32(0, encode({ ...source, op, args }, pc, resolve), true),
  })

  const alias = aliases.get(op)
  if (alias) {
    const [operands, base, ...fields] = alias
    count(source, operands)
    return regular(base, fields.map((field) => typeof field === 'number' ? args[field] : field))
  }
  if (op === 'jalr' && args.length === 1) return regular(op, ['ra', args[0], '0'])
  if (op === loadImmediate) {
    count(source, 2)
    const rd = reg(args[0], line)
    const value = uint(fit(constant(args[1]).value, 32, line))
    const hi = upperImmediate(value)
    const lo = signExtend(value, 12)
    const codes: number[] = []
    if (hi) codes.push(0x37 | rd << 7 | hi << 12)
    if (lo || !hi) codes.push(0x13 | registerFields(rd, hi ? rd : 0) | lo << 20)
    return {
      words: codes.length,
      emit: (bytes) => codes.forEach((word, index) => bytes.setUint32(index * 4, word, true)),
    }
  }

  const symbolicLoad = loadOps.has(op) && args.length === 2 && !memoryOperand(args[1])
  const symbolicStore = storeOps.has(op) && args.length === 3 && !memoryOperand(args[1]) &&
    !/^[+-]?(?:\d+|0[xX][0-9a-fA-F]+|0[bB][01]+)$/.test(args[1])
  if (addressPseudos.has(op) || symbolicLoad || symbolicStore) {
    count(source, op === 'call' || op === 'tail' ? 1 : symbolicStore ? 3 : 2)
    const base = op === 'call' ? 1 : op === 'tail' ? 6 : reg(args[symbolicStore ? 2 : 0], line)
    const target = args[op === 'call' || op === 'tail' ? 0 : 1]
    return {
      words: 2,
      emit(bytes, resolve) {
        const delta = uint(resolve(target, pc).value - BigInt(pc))
        const lo = String(signExtend(delta, 12))
        const lower = op === 'la' ? { op: 'addi', args: [args[0], args[0], lo] }
          : op === 'call' || op === 'tail' ? { op: 'jalr', args: [op === 'call' ? 'ra' : 'zero', `x${base}`, lo] }
          : { op, args: [args[0], lo, `x${base}`] }
        bytes.setUint32(0, 0x17 | base << 7 | upperImmediate(delta) << 12, true)
        bytes.setUint32(4, encode({ ...source, ...lower }, pc + 4, resolve), true)
      },
    }
  }
  return regular(op, args)
}

export function assemble(source: string): Program {
  const input = source.split(/\r?\n/).map((line, index) => parseLine(line, index + 1))
  const symbols = new Map<string, number>()
  const localLabels = new Map<string, Value[]>()
  const constants = new Map<string, bigint>()
  const sizes = { '.text': 0, '.data': 0, '.bss': 0 }
  const sourceRanges: Program['sourceRanges'][number][] = []
  const fragments: Fragment[] = []
  let section: Section = '.text'

  const resolver = (line: number, allowLabels: boolean): Resolve => (expression, address) => {
    let usesLabel = false
    const value = (expr: string) => evaluate(expr, (name) => {
      const constant = constants.get(name)
      if (constant !== undefined) return constant
      const local = /^(\d+)([fb])$/.exec(name)
      const available = local ? localLabels.get(local[1]) ?? [] : []
      const next = available.findIndex((item) => item.line > line)
      const label = local
        ? available[local[2] === 'f' ? next : next < 0 ? available.length - 1 : next - 1]?.address
        : name === '__address__' || name === '.' ? address : symbols.get(name)
      if (!allowLabels || label === undefined) throw new AssemblyError(`Ukjent symbol «${name}».`, line)
      usesLabel = true
      return BigInt(label)
    }, line)

    const relocation = /^%(hi|lo|pcrel_hi|pcrel_lo)\s*\((.+)\)$/.exec(expression)
    if (!relocation) return { value: value(expression), usesLabel }
    const target = uint(value(relocation[2]))
    const delta = target - (address ?? 0)
    const relocated = relocation[1] === 'hi' ? target >>> 12
      : relocation[1] === 'lo' ? target & 0xfff
      : relocation[1] === 'pcrel_hi' ? upperImmediate(delta)
      : signExtend(delta, 12)
    return { value: BigInt(relocated), usesLabel: false }
  }

  for (const item of input) {
    if (!constantDirectives.has(item.op)) continue
    count(item, 2)
    const [name, expression] = item.args
    if (!symbolPattern.test(name) || constants.has(name)) {
      throw new AssemblyError(`Ugyldig eller duplisert konstant «${name}».`, item.line)
    }
    constants.set(name, resolver(item.line, false)(expression).value)
  }

  for (const item of input) {
    const { op, args, line, labels } = item
    const offset = sizes[section]
    const pc = sectionStarts[section] + offset
    for (const label of labels) {
      if (/^\d+$/.test(label)) {
        const matches = localLabels.get(label) ?? []
        matches.push({ address: pc, line })
        localLabels.set(label, matches)
      } else {
        if (symbols.has(label) || constants.has(label)) throw new AssemblyError(`Duplisert symbol «${label}».`, line)
        symbols.set(label, pc)
      }
    }
    if (!op || constantDirectives.has(op) || globals.has(op)) continue
    if (op === '.text' || op === '.data' || op === '.bss') {
      count(item, 0)
      section = op
      continue
    }

    const reserve = (size: number, emit?: Emit) => {
      if (!Number.isSafeInteger(size) || size < 0 || offset + size > maxSectionBytes) {
        throw new AssemblyError('Ugyldig størrelse eller for stor seksjon.', line)
      }
      sizes[section] += size
      if (size && emit) fragments.push({ section, offset, line, emit })
    }

    const constant = resolver(line, false)
    const width = dataWidths.get(op)
    if (width) {
      if (!args.length) throw new AssemblyError(`«${op}» krever minst én verdi.`, line)
      reserve(width * args.length, (bytes, resolve) => {
        args.forEach((arg, index) => {
          const address = pc + index * width
          let value = fit(resolve(arg, address).value, width * 8, line)
          for (let i = 0; i < width; i++) {
            bytes.setUint8(index * width + i, Number(value & 0xffn))
            value >>= 8n
          }
        })
      })
    } else if (strings.has(op)) {
      count(item, 1)
      if (!/^"(?:\\.|[^"\\])*"$/.test(args[0])) throw new AssemblyError('Forventet en streng i doble anførselstegn.', line)
      const bytes = utf8.encode(args[0].replace(/\\n/g, '\n').replace(/"/g, ''))
      reserve(bytes.length + (op === '.ascii' ? 0 : 1), (view) => {
        new Uint8Array(view.buffer, view.byteOffset, bytes.length).set(bytes)
      })
    } else if (spaces.has(op)) {
      count(item, 1)
      reserve(Number(constant(args[0]).value))
    } else if (alignments.has(op)) {
      count(item, 1, 3)
      const boundary = Number(constant(args[0]).value)
      const fill = args[1] ? Number(constant(args[1]).value) : 0
      const max = args[2] ? Number(constant(args[2]).value) : 0
      const byteBoundary = op === '.balign' ? boundary : 2 ** boundary
      if (boundary < 0 || !Number.isSafeInteger(byteBoundary) || byteBoundary < 1 || byteBoundary > 65536 || fill < 0 || fill > 255 || max < 0) {
        throw new AssemblyError('Ugyldige argumenter til justering.', line)
      }
      const padding = (byteBoundary - pc % byteBoundary) % byteBoundary
      if (!max || padding <= max) {
        reserve(padding, (view) => new Uint8Array(view.buffer, view.byteOffset, padding).fill(fill))
      }
    } else {
      if (op.startsWith('.')) throw new AssemblyError(`Ukjent direktiv «${op}».`, line)
      if (section !== '.text') throw new AssemblyError('Instruksjoner må stå i .text.', line)
      if (pc % 4) throw new AssemblyError('Instruksjonen må starte på en 4-byte-grense.', line)
      const instruction = prepareInstruction(item, pc, constant)
      reserve(instruction.words * 4, instruction.emit)
    }
    if (section === '.text' && sizes[section] > offset) {
      sourceRanges.push({ start: pc, end: pc + sizes[section] - offset, line })
    }
  }

  const sections = {
    '.text': new Uint8Array(sizes['.text']),
    '.data': new Uint8Array(sizes['.data']),
    '.bss': new Uint8Array(sizes['.bss']),
  }
  for (const { section, offset, line, emit } of fragments) {
    emit(new DataView(sections[section].buffer, offset), resolver(line, true))
  }
  return { sections, sourceRanges, symbols }
}

import { int, pick, type Rand } from './rand'

export type Format = 'R' | 'I' | 'S' | 'SB' | 'U' | 'UJ'

export type Field = { name: string; label: string; bits: string }

export type Encoded = {
  asm: string
  mnemonic: string
  format: Format
  fields: Field[]
  word: number
  hex: string
  steps: string[]
}

const registerOpcode = 0x33
const immediateOpcode = 0x13
const loadOpcode = 0x03
const jalrOpcode = 0x67

type Instruction = {
  mnemonic: string
  format: Format
  opcode: number
  funct3?: number
  funct7?: number
}

function group(format: Format, opcode: number, entries: [string, number?, number?][]): Instruction[] {
  return entries.map(([mnemonic, funct3, funct7]) => ({ mnemonic, format, opcode, funct3, funct7 }))
}

const instructions = [
  ...group('R', registerOpcode, [
    ['add', 0, 0], ['sub', 0, 0x20], ['and', 7, 0], ['or', 6, 0], ['xor', 4, 0],
    ['sll', 1, 0], ['srl', 5, 0], ['sra', 5, 0x20], ['slt', 2, 0], ['sltu', 3, 0],
  ]),
  ...group('I', immediateOpcode, [
    ['addi', 0], ['andi', 7], ['ori', 6], ['xori', 4], ['slti', 2], ['sltiu', 3],
    ['slli', 1, 0], ['srli', 5, 0], ['srai', 5, 0x20],
  ]),
  ...group('I', loadOpcode, [['lb', 0], ['lh', 1], ['lw', 2], ['lbu', 4], ['lhu', 5]]),
  ...group('S', 0x23, [['sb', 0], ['sh', 1], ['sw', 2]]),
  ...group('SB', 0x63, [['beq', 0], ['bne', 1], ['blt', 4], ['bge', 5], ['bltu', 6], ['bgeu', 7]]),
  ...group('I', jalrOpcode, [['jalr', 0]]),
  ...group('U', 0x37, [['lui']]),
  ...group('U', 0x17, [['auipc']]),
  ...group('UJ', 0x6f, [['jal']]),
]

const byMnemonic = new Map(instructions.map(instruction => [instruction.mnemonic, instruction]))
const abi = [
  'zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5',
  'a6', 'a7', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6',
]

type Operands = { rd: number; rs1: number; rs2: number; imm: number }

function reg(token: string): number {
  if (/^x[0-9]+$/.test(token)) {
    const number = Number(token.slice(1))
    if (number > 31) throw new Error('Registernummeret må være mellom 0 og 31.')
    return number
  }
  const number = token === 'fp' ? 8 : abi.indexOf(token)
  if (number === -1) throw new Error('Ukjent register.')
  return number
}

function isShift(instruction: Instruction): boolean {
  return instruction.format === 'I' && instruction.funct7 !== undefined
}

function immWidth(format: Format): number {
  if (format === 'SB') return 13
  if (format === 'U') return 20
  if (format === 'UJ') return 21
  return 12
}

function signed(value: number, width: number): number {
  return value >= 2 ** (width - 1) ? value - 2 ** width : value
}

function immediate(token: string, instruction: Instruction): number {
  const match = /^([+-]?)(0x[0-9a-f]+|0b[01]+|[0-9]+)$/.exec(token)
  if (!match) throw new Error('Oppgi immediate som et heltall.')
  const [, sign, digits] = match
  const value = Number(digits) * (sign === '-' ? -1 : 1)
  const { format } = instruction

  if (isShift(instruction)) {
    if (value < 0 || value > 31) throw new Error('Skiftlengden må være mellom 0 og 31.')
    return value
  }

  const width = immWidth(format)
  const min = -(2 ** (width - 1))
  const isOffset = format === 'SB' || format === 'UJ'
  const max = format === 'U' ? 2 ** width - 1 : -min - (isOffset ? 2 : 1)
  // K26 godtar også det usignerte bitmønsteret som heksadesimal eller binær literal.
  const asBits = !sign && (digits.startsWith('0x') || digits.startsWith('0b'))
  const parsed = asBits && format !== 'U' && value < 2 ** width ? signed(value, width) : value
  if (parsed < min || parsed > max) throw new Error(`Immediate må være mellom ${min} og ${max}.`)
  if (isOffset && parsed % 2 !== 0) throw new Error('Offset må være et partall i byte.')
  return format === 'U' && parsed < 0 ? parsed + 2 ** width : parsed
}

function parseOperands(instruction: Instruction, args: string[]): Operands {
  const { format, opcode } = instruction
  const imm = (value: string) => immediate(value, instruction)

  if (format === 'S' || opcode === loadOpcode || (opcode === jalrOpcode && args.length === 2)) {
    const memory = args.length === 2 && /^(\S+)\s*\(\s*([^()\s]+)\s*\)$/.exec(args[1])
    if (!memory) throw new Error('Bruk formen register, offset(baseregister).')
    const first = reg(args[0])
    return { rd: format === 'S' ? 0 : first, rs1: reg(memory[2]), rs2: format === 'S' ? first : 0, imm: imm(memory[1]) }
  }
  if (format === 'U' || format === 'UJ') {
    if (args.length !== 2) throw new Error('Instruksjonen forventer to operander.')
    return { rd: reg(args[0]), rs1: 0, rs2: 0, imm: imm(args[1]) }
  }
  if (args.length !== 3) throw new Error('Instruksjonen forventer tre operander.')
  const [first, second, third] = args
  if (format === 'SB') return { rd: 0, rs1: reg(first), rs2: reg(second), imm: imm(third) }
  if (format === 'R') return { rd: reg(first), rs1: reg(second), rs2: reg(third), imm: 0 }
  return { rd: reg(first), rs1: reg(second), rs2: 0, imm: imm(third) }
}

function asmText(instruction: Instruction, { rd, rs1, rs2, imm }: Operands, literal = String(imm)): string {
  const { mnemonic, format, opcode } = instruction
  switch (format) {
    case 'R': return `${mnemonic} x${rd}, x${rs1}, x${rs2}`
    case 'I': return opcode === loadOpcode
      ? `${mnemonic} x${rd}, ${literal}(x${rs1})`
      : `${mnemonic} x${rd}, x${rs1}, ${literal}`
    case 'S': return `${mnemonic} x${rs2}, ${literal}(x${rs1})`
    case 'SB': return `${mnemonic} x${rs1}, x${rs2}, ${literal}`
    case 'U':
    case 'UJ': return `${mnemonic} x${rd}, ${literal}`
  }
}

function pack(instruction: Instruction, { rd, rs1, rs2, imm }: Operands): number {
  const { format, opcode, funct3 = 0, funct7 = 0 } = instruction
  const base = opcode | (rd << 7) | (funct3 << 12) | (rs1 << 15)
  switch (format) {
    case 'R': return base | (rs2 << 20) | (funct7 << 25)
    case 'I': return base | (imm << 20) | (funct7 << 25)
    case 'S': return base | (rs2 << 20) | ((imm & 0xfe0) << 20) | ((imm & 0x1f) << 7)
    case 'SB': return base | (rs2 << 20) | ((imm & 0x1000) << 19) | ((imm & 0x7e0) << 20)
      | ((imm & 0x1e) << 7) | ((imm & 0x800) >>> 4)
    case 'U': return base | (imm << 12)
    case 'UJ': return base | ((imm & 0x100000) << 11) | ((imm & 0x7fe) << 20)
      | ((imm & 0x800) << 9) | (imm & 0xff000)
  }
}

function unpackImmediate(instruction: Instruction, word: number): number {
  switch (instruction.format) {
    case 'R': return 0
    case 'I': return isShift(instruction) ? (word >>> 20) & 31 : word >> 20
    case 'S': return signed(((word >>> 25) << 5) | ((word >>> 7) & 31), 12)
    case 'SB': return signed(((word >>> 31) << 12) | (((word >>> 7) & 1) << 11)
      | (((word >>> 25) & 63) << 5) | (((word >>> 8) & 15) << 1), 13)
    case 'U': return word >>> 12
    case 'UJ': return signed(((word >>> 31) << 20) | (word & 0xff000)
      | (((word >>> 20) & 1) << 11) | (((word >>> 21) & 1023) << 1), 21)
  }
}

function bits(value: number, width: number): string {
  return (value >>> 0).toString(2).padStart(width, '0').slice(-width)
}

function result(instruction: Instruction, operands: Operands, word: number, decoding = false): Encoded {
  const { format, mnemonic, opcode, funct3, funct7 } = instruction
  const { rd, rs1, rs2, imm } = operands
  const asm = asmText(instruction, operands)
  const hex = '0x' + word.toString(16).toUpperCase().padStart(8, '0')
  const fields: Field[] = []
  const addField = (name: string, value: number, width: number, label = name) => {
    fields.push({ name, label, bits: bits(value, width) })
  }

  addField('opcode', opcode, 7)
  if (format !== 'U' && format !== 'UJ') addField('rs1', rs1, 5)
  if (format === 'R' || format === 'S' || format === 'SB') addField('rs2', rs2, 5)
  if (format !== 'S' && format !== 'SB') addField('rd', rd, 5)
  if (format !== 'R') {
    const label = format === 'U' ? 'imm[31:12]' : `imm[${immWidth(format) - 1}:0]`
    addField('imm', isShift(instruction) ? imm | ((funct7 ?? 0) << 5) : imm, immWidth(format), label)
  }
  if (funct3 !== undefined) addField('funct3', funct3, 3)
  if (format === 'R' && funct7 !== undefined) addField('funct7', funct7, 7)

  const binary = '`' + bits(word, 32).match(/.{4}/g)?.join(' ') + '`'
  const steps = decoding
    ? [`Skriv \`${hex}\` i binær som ${binary}. Opcode ligger i bit 6–0.`]
    : []
  const operation = fields.filter(field => ['opcode', 'funct3', 'funct7'].includes(field.name))
  steps.push(`Bruk format ${format} for \`${mnemonic}\`. ${operation.map(field => `\`${field.name}\` er \`${field.bits}\``).join(', ')}.`)
  if (decoding) {
    const ranges = [funct3 !== undefined && '`funct3` i bit 14–12', format === 'R' && '`funct7` i bit 31–25'].filter(Boolean)
    if (ranges.length) steps.push(`Les ${ranges.join(' og ')} for å skille instruksjoner med samme opcode.`)
  }
  const registers = fields.filter(field => ['rd', 'rs1', 'rs2'].includes(field.name))
  steps.push(registers.map(field => `\`${field.name}\` er \`x${Number.parseInt(field.bits, 2)}\`, med feltverdi \`${field.bits}\``).join('. ') + '.')
  const immField = fields.find(field => field.name === 'imm')
  if (immField) {
    if (isShift(instruction)) {
      steps.push(`I \`imm[11:0]\` er de øverste sju bitene \`${bits(funct7 ?? 0, 7)}\` for skifttypen og de nederste fem \`${bits(imm, 5)}\` for skiftlengden ${imm}.`)
    } else if (imm < 0) {
      const width = immWidth(format)
      const raw = 2 ** width + imm
      steps.push(decoding
        ? `\`${immField.label}\` er \`${immField.bits}\`. Fortegnsbitet er 1, så verdien i toerkomplement er $${raw}-2^{${width}}=${imm}$.`
        : `Med ${width} bit er bitmønsteret for ${imm} i toerkomplement det samme som $2^{${width}}+(${imm})=${raw}$ uten fortegn. Det gir \`${immField.bits}\`.`)
    } else {
      steps.push(`\`${immField.label}\` er \`${immField.bits}\`, som gir ${imm}.`)
    }
    if (format === 'S') steps.push('Instruksjonsordet plasserer `imm[11:5]` i bit 31–25 og `imm[4:0]` i bit 11–7.')
    if (format === 'SB') steps.push('Sett sammen `imm[12]`, `imm[11]`, `imm[10:5]` og `imm[4:1]` fra bit 31, 7, 30–25 og 11–8. `imm[0]` er alltid 0.')
    if (format === 'UJ') steps.push('Sett sammen `imm[20]`, `imm[19:12]`, `imm[11]` og `imm[10:1]` fra bit 31, 19–12, 20 og 30–21. `imm[0]` er alltid 0.')
    if (format === 'U') steps.push('Assembly angir de øverste 20 bitene. Under kjøring forskyves de 12 plasser til venstre.')
  }
  steps.push(decoding ? `Instruksjonen er \`${asm}\`.` : `Instruksjonsordet er ${binary}, altså \`${hex}\`.`)
  return { asm, mnemonic, format, fields, word, hex, steps }
}

export function assemble(asm: string): Encoded | { error: string } {
  const match = /^(\S+)(?:\s+([\s\S]*))?$/.exec(asm.trim().toLowerCase())
  const instruction = match && byMnemonic.get(match[1])
  if (!instruction) return { error: 'Ukjent instruksjon.' }
  try {
    const operands = parseOperands(instruction, (match[2] ?? '').split(',').map(arg => arg.trim()))
    return result(instruction, operands, pack(instruction, operands) >>> 0)
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Ugyldige operander.' }
  }
}

export function disassemble(word: number): Encoded | null {
  if (!Number.isInteger(word) || word < -(2 ** 31) || word > 0xffffffff) return null
  word >>>= 0
  const opcode = word & 127
  const funct3 = (word >>> 12) & 7
  const funct7 = word >>> 25
  const instruction = instructions.find(candidate => candidate.opcode === opcode
    && (candidate.funct3 === undefined || candidate.funct3 === funct3)
    && (candidate.funct7 === undefined || candidate.funct7 === funct7))
  if (!instruction) return null
  const operands = { rd: (word >>> 7) & 31, rs1: (word >>> 15) & 31, rs2: (word >>> 20) & 31, imm: unpackImmediate(instruction, word) }
  return result(instruction, operands, word, true)
}

const common = ['add', 'sub', 'and', 'xor', 'slt', 'addi', 'andi', 'ori', 'lw', 'lw', 'sw', 'sw', 'beq']

export function randomInstruction(rand: Rand): string {
  const instruction = rand() < 0.8 ? byMnemonic.get(pick(rand, common))! : pick(rand, instructions)
  const { format, mnemonic } = instruction
  const rd = int(rand, 1, 31)
  const rs1 = int(rand, 0, 31)
  const rs2 = int(rand, 0, 31)
  let imm = 0
  if (isShift(instruction)) {
    imm = int(rand, 1, 31)
  } else if (format === 'SB' || format === 'UJ') {
    imm = 4 * int(rand, -64, 63)
  } else if (format === 'U') {
    imm = int(rand, 0, 0xfffff)
  } else if (mnemonic === 'lw' || mnemonic === 'sw') {
    imm = 4 * int(rand, -64, 63)
  } else if (mnemonic === 'lh' || mnemonic === 'lhu' || mnemonic === 'sh') {
    imm = 2 * int(rand, -128, 127)
  } else if (format !== 'R') {
    imm = int(rand, -2048, 2047)
  }
  const literal = rand() < 0.35 ? (imm < 0 ? '-' : '') + '0x' + Math.abs(imm).toString(16) : String(imm)
  return asmText(instruction, { rd, rs1, rs2, imm }, literal)
}

export function sameInstruction(a: string, b: string): boolean {
  const first = assemble(a)
  const second = assemble(b)
  return 'word' in first && 'word' in second && first.word === second.word
}

// RV32I + M instruction encodings. The assembler and simulator share this table.
export const registerNames = [
  'zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2',
  's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5',
  'a6', 'a7', 's2', 's3', 's4', 's5', 's6', 's7',
  's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6',
] as const

export const registers = new Map<string, number>([['fp', 8]])
registerNames.forEach((name, index) => {
  registers.set(name, index)
  registers.set(`x${index}`, index)
})

const formats = {
  R: (opcode: number, funct3: number, funct7: number) => [opcode | funct3 << 12 | funct7 << 25, 0xfe00707f] as const,
  I: (opcode: number, funct3: number) => [opcode | funct3 << 12, 0x707f] as const,
  U: (opcode: number) => [opcode, 0x7f] as const,
}

const encodings = {
  add: formats.R(0x33, 0, 0), sub: formats.R(0x33, 0, 0x20),
  sll: formats.R(0x33, 1, 0), slt: formats.R(0x33, 2, 0),
  sltu: formats.R(0x33, 3, 0), xor: formats.R(0x33, 4, 0),
  srl: formats.R(0x33, 5, 0), sra: formats.R(0x33, 5, 0x20),
  or: formats.R(0x33, 6, 0), and: formats.R(0x33, 7, 0),
  mul: formats.R(0x33, 0, 1), mulh: formats.R(0x33, 1, 1),
  mulhsu: formats.R(0x33, 2, 1), mulhu: formats.R(0x33, 3, 1),
  div: formats.R(0x33, 4, 1), divu: formats.R(0x33, 5, 1),
  rem: formats.R(0x33, 6, 1), remu: formats.R(0x33, 7, 1),
  addi: formats.I(0x13, 0), slti: formats.I(0x13, 2),
  sltiu: formats.I(0x13, 3), xori: formats.I(0x13, 4),
  ori: formats.I(0x13, 6), andi: formats.I(0x13, 7),
  slli: formats.R(0x13, 1, 0), srli: formats.R(0x13, 5, 0),
  srai: formats.R(0x13, 5, 0x20),
  lb: formats.I(0x03, 0), lh: formats.I(0x03, 1), lw: formats.I(0x03, 2),
  lbu: formats.I(0x03, 4), lhu: formats.I(0x03, 5),
  sb: formats.I(0x23, 0), sh: formats.I(0x23, 1), sw: formats.I(0x23, 2),
  beq: formats.I(0x63, 0), bne: formats.I(0x63, 1), blt: formats.I(0x63, 4),
  bge: formats.I(0x63, 5), bltu: formats.I(0x63, 6), bgeu: formats.I(0x63, 7),
  lui: formats.U(0x37), auipc: formats.U(0x17),
  jal: formats.U(0x6f), jalr: formats.I(0x67, 0),
  fence: formats.I(0x0f, 0), 'fence.i': formats.I(0x0f, 1),
  ecall: [0x00000073, 0xffffffff], ebreak: [0x00100073, 0xffffffff],
} as const

export type Operation = keyof typeof encodings
export const operations = new Map(Object.entries(encodings).map(([op, encoding]) => [op, encoding[0]]))
const byOpcode = new Map<number, [Operation, number, number][]>()
for (const [name, [pattern, mask]] of Object.entries(encodings)) {
  const opcode = pattern & 0x7f
  const group = byOpcode.get(opcode) ?? []
  group.push([name as Operation, pattern, mask])
  byOpcode.set(opcode, group)
}

export function signExtend(value: number, bits: number): number {
  return (value << (32 - bits)) >> (32 - bits)
}

export function decode(word: number) {
  const opcode = word & 0x7f
  const op = byOpcode.get(opcode)?.find(([, pattern, mask]) => (word & mask) === pattern)?.[0]
  if (!op) return
  return {
    op,
    rd: (word >>> 7) & 31,
    rs1: (word >>> 15) & 31,
    rs2: (word >>> 20) & 31,
    immediate: word >> 20,
    upper: word & 0xfffff000,
    storeOffset: signExtend(((word >>> 25) << 5) | ((word >>> 7) & 31), 12),
    branchOffset: signExtend(((word >>> 31) << 12) | ((word & 0x80) << 4) | ((word >>> 20) & 0x7e0) | ((word >>> 7) & 0x1e), 13),
    jumpOffset: signExtend(((word >>> 31) << 20) | (word & 0xff000) | ((word >>> 9) & 0x800) | ((word >>> 20) & 0x7fe), 21),
  }
}

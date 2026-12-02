import { expect, test } from 'bun:test'
import { seeded } from './rand'
import { assemble, disassemble, randomInstruction, sameInstruction } from './riscv'

function encode(asm: string) {
  const result = assemble(asm)
  if ('error' in result) throw new Error(`${asm}: ${result.error}`)
  return result
}

function fieldValues(asm: string) {
  return encode(asm).fields.map(({ name, bits }) => `${name} ${bits}`)
}

test('D25 1.1–1.3: feltverdier og rekkefølge', () => {
  expect(fieldValues('slt x10, x15, x20')).toEqual([
    'opcode 0110011', 'rs1 01111', 'rs2 10100', 'rd 01010', 'funct3 010', 'funct7 0000000',
  ])
  expect(fieldValues('andi x5, x4, 0x7fb')).toEqual([
    'opcode 0010011', 'rs1 00100', 'rd 00101', 'imm 011111111011', 'funct3 111',
  ])
  expect(fieldValues('sw x30, -16(x14)')).toEqual([
    'opcode 0100011', 'rs1 01110', 'rs2 11110', 'imm 111111110000', 'funct3 010',
  ])
  expect(encode('sw x30, -16(x14)').hex).toBe('0xFFE72823')
})

test('K26 1.1–1.3: sub og dekoding av addi', () => {
  // RISC-V-kodingen følger instruksjonstabellen. 0110000 i svarlisten er en trykkfeil.
  expect(fieldValues('sub x2, x29, x17')).toEqual([
    'opcode 0110011', 'rs1 11101', 'rs2 10001', 'rd 00010', 'funct3 000', 'funct7 0100000',
  ])
  const decoded = disassemble(0xff6a0293)
  expect(decoded?.asm).toBe('addi x5, x20, -10')
  expect(decoded?.fields.map(({ name, bits }) => `${name} ${bits}`)).toEqual([
    'opcode 0010011', 'rs1 10100', 'rd 00101', 'imm 111111110110', 'funct3 000',
  ])
  expect(encode('addi x5, x20, 0xFF6').word).toBe(0xff6a0293)
  expect(encode('addi x5, x20, 0b111111110110').word).toBe(0xff6a0293)
})

test('K25 1.1–1.3: xor, lw og begge delene av store-immediate', () => {
  expect(fieldValues('xor x7, x3, x2')).toEqual([
    'opcode 0110011', 'rs1 00011', 'rs2 00010', 'rd 00111', 'funct3 100', 'funct7 0000000',
  ])
  expect(fieldValues('lw x8, 12(x10)')).toEqual([
    'opcode 0000011', 'rs1 01010', 'rd 01000', 'imm 000000001100', 'funct3 010',
  ])
  const store = encode('sw x15, 32(x11)')
  expect(fieldValues(store.asm)).toEqual([
    'opcode 0100011', 'rs1 01011', 'rs2 01111', 'imm 000000100000', 'funct3 010',
  ])
  expect((store.word >>> 7) & 31).toBe(0b00000)
  expect(store.word >>> 25).toBe(0b0000001)
})

test('D24 1.2: registerfelt og immediate for add, addi og lw', () => {
  expect(fieldValues('add x1, x2, x3').slice(1, 4)).toEqual(['rs1 00010', 'rs2 00011', 'rd 00001'])
  expect(fieldValues('addi x5, x4, -5').slice(1, 4)).toEqual(['rs1 00100', 'rd 00101', 'imm 111111111011'])
  expect(fieldValues('lw x7, 8(x6)').slice(1, 4)).toEqual(['rs1 00110', 'rd 00111', 'imm 000000001000'])
})

test('Fortegn, forskjøvede immediate-felt og grenser', () => {
  const cases: [string, string][] = [
    ['addi x1, x0, -2048', '0x80000093'],
    ['addi x1, x0, 2047', '0x7FF00093'],
    ['beq x1, x2, -16', '0xFE2088E3'],
    ['beq x0, x0, -4096', '0x80000063'],
    ['beq x0, x0, 4094', '0x7E000FE3'],
    ['jal x1, -1048576', '0x800000EF'],
    ['jal x1, 1048574', '0x7FFFF0EF'],
    ['srai x1, x2, 31', '0x41F15093'],
    ['lui x3, 1048575', '0xFFFFF1B7'],
  ]
  for (const [asm, hex] of cases) {
    expect(encode(asm).hex).toBe(hex)
    expect(disassemble(Number(hex))?.asm).toBe(asm)
  }
  expect(encode('srai x1, x2, 31').word >>> 25).toBe(0b0100000)
  expect(fieldValues('srai x1, x2, 31')).toContain('imm 010000011111')
  expect(fieldValues('beq x1, x2, -16')).toContain('imm 1111111110000')
})

test('ABI-navn, mellomrom, store bokstaver og ugyldige operander', () => {
  expect(encode(' SW  T6 , -0X10  ( FP ) ').asm).toBe('sw x31, -16(x8)')
  expect(sameInstruction('addi a0, zero, 5', 'addi x10, x0, 5')).toBe(true)
  expect(sameInstruction('jalr ra, -4(sp)', 'jalr x1, x2, -4')).toBe(true)
  expect(sameInstruction('lui x4, -1', 'lui tp, 0xFFFFF')).toBe(true)
  expect(sameInstruction('add x1, x2, x3', 'sub x1, x2, x3')).toBe(false)
  for (const asm of [
    '', 'toString', 'mul x1, x2, x3', 'add x32, x1, x2', 'add x1, x2, a8', 'lw x1, 3(x2)rest',
    'addi x1, x2, 2048', 'addi x1, x2, -2049', 'addi x1, x2, 0x1000', 'addi x1, x2, 1.25',
    'addi x1, x2, 4,', 'beq x1, x2, -3', 'beq x0, x0, 4096', 'jal ra, 1', 'jal ra, 1048576',
    'jal ra, -1048578', 'lui x1, 1048576', 'srai x1, x2, 32', 'slli x1, x2, -1',
  ]) {
    expect(assemble(asm)).toHaveProperty('error')
  }
  expect(disassemble(0x60000033)).toBeNull()
  expect(disassemble(0x20005013)).toBeNull()
  expect(disassemble(0x00001067)).toBeNull()
  expect(disassemble(0xffffffff)).toBeNull()
  expect(disassemble(0x100000000)).toBeNull()
})

test('1000 deterministiske instruksjoner tåler rundtur gjennom maskinkode', () => {
  const rand = seeded(4160)
  const repeated = seeded(4160)
  const formats = new Set<string>()
  for (let i = 0; i < 1000; i++) {
    const asm = randomInstruction(rand)
    expect(asm).toBe(randomInstruction(repeated))
    const encoded = encode(asm)
    const decoded = disassemble(encoded.word)
    expect(decoded?.asm).toBe(encoded.asm)
    expect(decoded?.fields).toEqual(encoded.fields)
    expect(encode(decoded!.asm).word).toBe(encoded.word)
    formats.add(encoded.format)
  }
  expect([...formats].sort()).toEqual(['I', 'R', 'S', 'SB', 'U', 'UJ'])
})

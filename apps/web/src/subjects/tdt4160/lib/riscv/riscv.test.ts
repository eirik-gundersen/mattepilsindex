import { expect, test } from 'bun:test'
import { riscvExample } from '../../data/riscv-example'
import { instructionNames } from './assembler'
import { instructionDocs } from './docs'
import { assemble, AssemblyError, RuntimeError, simulate, type RunOptions } from './index'

const run = (source: string, options?: RunOptions) => simulate(assemble(source.trim()), options)

test('editor documentation covers exactly the instructions accepted by the assembler', () => {
  expect(Object.keys(instructionDocs).sort()).toEqual([...instructionNames].sort())
})

test('the editor example runs from address zero and prints the sum', () => {
  const result = run(riscvExample)
  expect(result).toMatchObject({ output: '15', exitCode: 0, steps: 21, error: null })
  expect(result.registers.slice(0, 5)).toEqual([0, 0, 0x7ffffff0, 0x10000000, 0])
})

test('packed data skips empty fields and supports linked words and symbolic loads/stores', () => {
  const program = assemble(`
    la t0, head
    li a0, 0
  next:
    lw t1, (t0)
    add a0, a0, t1
    lw t0, 4(t0)
    bnez t0, next
    sw a0, sum, t2
    lw a0, sum
    li a7, 1
    ecall
    li a7, 10
    ecall

    .data
    .string "!"
  head: .word 12, , tail
  tail: .word -5, 0
    .align 2, 0xab
  sum: .word 0
  `)
  expect(program.symbols.get('head')).toBe(0x10000002)
  expect(program.symbols.get('tail')).toBe(0x1000000a)
  expect(program.symbols.get('sum')).toBe(0x10000014)
  expect([...program.sections['.data'].slice(18, 20)]).toEqual([0xab, 0xab])
  expect(simulate(program)).toMatchObject({ output: '7', exitCode: 0, error: null })
  expect(simulate(program, { strictAlignment: true }).error).toMatchObject({ code: 'alignment', line: 5 })
  expect(new DataView(program.sections['.data'].buffer).getUint32(20, true)).toBe(0)
})

test('brk queries and updates the aligned break after bss and refuses invalid requests', () => {
  const result = run(`
    li a7, 214
    li a0, 0
    ecall
    mv s0, a0
    addi a0, a0, 12
    ecall
    mv s1, a0
    li t0, 58
    sw t0, 8(s0)
    lw s2, 8(s0)
    li a0, 1
    ecall
    mv s3, a0
    mv a0, sp
    ecall
    mv s4, a0
    mv a0, s0
    ecall
    mv s5, a0
    li a7, 10
    ecall

    .data
    .word 0
    .bss
  work: .zero 18
  end:
  `)
  expect(result.error).toBeNull()
  expect(result.registers.slice(8, 10)).toEqual([0x11000020, 0x1100002c])
  expect(result.registers.slice(18, 22)).toEqual([58, 0x1100002c, 0x1100002c, 0x11000020])
  expect(result.output).toContain('overlapping stack')
})

test('a zero-length bss section retains its label and leaves brk at the data end', () => {
  const program = assemble(`
    lw s0, start
    li a7, 214
    ecall
    .bss
  end: .zero 0
    .data
  start: .word end
  `)
  const result = simulate(program)
  expect(result.error).toBeNull()
  expect(result.registers[8]).toBe(0x11000000)
  expect(result.registers[10]).toBe(0x10000010)
})

test('call, ret, branches and stack loads/stores support recursion', () => {
  const result = run(`
    li a0, 6
    call factorial
    li a7, 1
    ecall
    j end
  factorial:
    li t0, 2
    blt a0, t0, base
    addi sp, sp, -16
    sw ra, 12(sp)
    sw a0, 8(sp)
    addi a0, a0, -1
    call factorial
    lw t0, 8(sp)
    mul a0, a0, t0
    lw ra, 12(sp)
    addi sp, sp, 16
  base:
    ret
  end:
  `)
  expect(result).toMatchObject({ output: '720', exitCode: null, error: null })
  expect(result.registers[2]).toBe(0x7ffffff0)
  expect(result.registers[1]).toBe(12)
})

test('strings keep UTF-8 bytes and hash characters, and Ripes expands newline escapes', () => {
  const program = assemble(`
    la a0, literal
    li a7, 4
    ecall
    la a0, bytes
    ecall
    li a0, '!'
    li a7, 11
    ecall
    .data
  literal: .asciz "æ#øå\\n\\t"
  bytes: .byte 0xc3, 0xa6, 0xc3, 0xb8, 0xc3, 0xa5, 0
  `)
  expect(simulate(program).output).toBe('æ#øå\n\\tæøå!')
  expect(simulate(program, { outputLimit: 1 })).toMatchObject({
    output: '', error: { code: 'output', line: 4 },
  })
})

test('the integer display ecalls use the Ripes width and exit code conventions', () => {
  expect(run(`
    li a0, 15
    li a7, 34
    ecall
    li a7, 35
    ecall
    li a0, -1
    li a7, 36
    ecall
    li a7, 93
    ecall
  `)).toMatchObject({
    output: '0x000f0b000000000000000000000000000011114294967295',
    exitCode: 0xffffffff,
    error: null,
  })
})

test('M handles exact high products, division by zero and signed overflow', () => {
  const result = run(`
    li t0, 0x80000000
    li t1, -1
    div a0, t0, t1
    rem a1, t0, t1
    div a2, t0, zero
    rem a3, t0, zero
    divu a4, t0, zero
    remu a5, t0, zero
    mulhu a6, t1, t1
    mulh a7, t0, t0
    mulhsu s0, t0, t1
    mul s1, t1, t1
  `)
  expect(result.error).toBeNull()
  expect(result.registers.slice(8, 18)).toEqual([
    -2147483648, 1, -2147483648, 0, -1, -2147483648, -1, -2147483648, -2, 0x40000000,
  ])
})

test('shift variants, sign-extending loads and unsigned comparisons use 32-bit registers', () => {
  const result = run(`
    la t0, bytes
    lb a0, 0(t0)
    lbu a1, (t0)
    lh a2, 0(t0)
    lhu a3, 0(t0)
    slli a4, a0, 24
    srai a5, a4, 24
    srli a6, a4, 24
    li t1, 33
    sll a7, a1, t1
    bgtu a0, a1, 1f
    ebreak
  1:
    sltiu s0, a1, -1
    addi zero, zero, 9
    andi s1, a0, 0xffffffff
    .data
  bytes: .half 0xff80
  `)
  expect(result.error).toBeNull()
  expect(result.registers[0]).toBe(0)
  expect(result.registers.slice(8, 18)).toEqual([1, -128, -128, 128, -128, 65408, -2147483648, -128, 128, 256])
})

test('absolute relocations, alignment and constants produce real little-endian machine code', () => {
  const program = assemble(`
    .globl start
    .equ SIZE, 2 * (3 + 4)
  start:
    addi a0, zero, 42
    lui t0, %hi(slot)
    addi t0, t0, %lo(slot)
    jal t1, 1f
    ebreak
  1: sh a0, 0(t0)
    lhu a1, 0(t0)
    .data
    .byte 0
    .align 2
  slot: .zero SIZE
  `)
  expect([...program.sections['.text'].slice(0, 4)]).toEqual([0x13, 0x05, 0xa0, 0x02])
  expect(program.sections['.data'].length).toBe(18)
  expect(simulate(program).registers.slice(5, 12)).toEqual([0x10000004, 16, 0, 0, 0, 42, 42])
})

test('assembler failures report 1-based source lines', () => {
  for (const source of ['\naddi a0, a1, 2048', '\njal missing', '\nli a32, 0', '\nwhat', '\n.byte 256', '\nret extra']) {
    expect(() => assemble(source)).toThrow(AssemblyError)
    try {
      assemble(source)
    } catch (error) {
      expect(error).toMatchObject({ line: 2 })
    }
  }
})

test('runtime failures preserve register state, output and source lines', () => {
  const unknown = run('nop\n.word 0')
  expect(unknown.error).toBeInstanceOf(RuntimeError)
  expect(unknown.error).toMatchObject({ code: 'instruction', line: 2, address: 4 })
  expect(run('nop\nj 2').error).toMatchObject({ code: 'alignment', line: 2, address: 6 })
  expect(run('li a7, 99\necall').error).toMatchObject({ code: 'syscall', line: 2 })
  expect(run('ebreak').error).toMatchObject({ code: 'breakpoint', line: 1 })
  expect(run('loop: j loop', { stepLimit: 10 })).toMatchObject({
    steps: 10, error: { code: 'steps', line: 1 },
  })
  expect(run('li a7, 1\nli a0, 123\necall\necall', { outputLimit: 4 })).toMatchObject({
    output: '1231', steps: 4, error: { code: 'output', line: 4 },
  })
})

test('minnet er glissent som i Ripes: ulastet minne leses som 0 og kan skrives til', () => {
  const result = run('li t0, 0x1000\nlw a1, 0(t0)\nli t1, 42\nsw t1, 0(t0)\nlw a0, 0(t0)\nadd a0, a0, a1\nli a7, 1\necall')
  expect(result.error).toBeNull()
  expect(result.output).toBe('42')
})

test('jalr rd, rs1 uten offset betyr offset 0, som i Ripes', () => {
  const result = run('la t0, f\njalr ra, t0\nli a7, 10\necall\nf: li a0, 7\nli a7, 1\necall\nret')
  expect(result.error).toBeNull()
  expect(result.output).toBe('7')
  expect(() => assemble('lw a0, t0')).toThrow(AssemblyError)
})

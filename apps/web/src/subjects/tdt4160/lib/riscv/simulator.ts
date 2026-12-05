import { decode, signExtend } from './isa'
import { ecallNumbers, hex, initialGp, initialSp, RuntimeError, sectionStarts, type Program, type RuntimeErrorCode } from './model'

export type RunOptions = {
  stepLimit?: number
  outputLimit?: number
  /** Ripes permits unaligned data access. Keep instruction fetches aligned in either mode. */
  strictAlignment?: boolean
}

export type RunResult = {
  output: string
  exitCode: number | null
  steps: number
  registers: number[]
  error: RuntimeError | null
}

const pageSize = 4096
const pageLimit = 64 * 1024 * 1024 / pageSize
const utf8 = new TextEncoder()

/** Run machine code from address zero with a fresh register file and memory each time. */
export function simulate(program: Program, options: RunOptions = {}): RunResult {
  const { stepLimit = 5_000_000, outputLimit = 64 * 1024, strictAlignment = false } = options
  const regs = new Int32Array(32)
  regs[2] = initialSp
  regs[3] = initialGp

  const sections = Object.entries(sectionStarts).map(([key, start]) => {
    const bytes = program.sections[key as keyof typeof sectionStarts]
    return { start, end: start + bytes.length, bytes }
  })
  const textEnd = program.sections['.text'].length
  const dataEnd = Math.max(0, ...sections.filter(({ bytes }) => bytes.length).map(({ end }) => end))
  const initialBreak = Math.ceil(dataEnd / 16) * 16
  let programBreak = initialBreak
  let pc = 0
  let sourcePc = 0
  let steps = 0
  let outputBytes = 0
  const output: string[] = []
  let exitCode: number | null = null
  let error: RuntimeError | null = null

  const pages = new Map<number, DataView>()
  const instructions = new Map<number, NonNullable<ReturnType<typeof decode>>>()
  const fail = (message: string, code: RuntimeErrorCode, address = sourcePc): never => {
    const source = program.sourceRanges.find(({ start, end }) => sourcePc >= start && sourcePc < end)
    throw new RuntimeError(message, code, source?.line ?? null, address)
  }
  const page = (address: number) => {
    const index = address >>> 12
    const existing = pages.get(index)
    if (existing) return existing
    if (pages.size >= pageLimit) return fail('Programmet brukte for mye minne.', 'memory', address)
    const created = new DataView(new ArrayBuffer(pageSize))
    pages.set(index, created)
    return created
  }

  for (const { start, bytes } of sections) {
    for (let offset = 0; offset < bytes.length; offset += pageSize) {
      const slice = bytes.subarray(offset, offset + pageSize)
      new Uint8Array(page(start + offset).buffer).set(slice)
    }
  }

  // Ripes har et glissent adresserom uten minnefeil: ulastede byte leses som 0, og skriving går overalt.
  // Vi gjør det samme, så kode som kjører i Ripes også kjører her. pageLimit hindrer at nettleseren går tom for minne.
  const checkMemory = (address: number, width: number) => {
    if (strictAlignment && address % width) {
      fail(`Ujustert minnetilgang på ${hex(address)} (${width} byte).`, 'alignment', address)
    }
  }

  const fetchWord = (address: number) => pages.get(address >>> 12)?.getUint32(address & (pageSize - 1), true) ?? 0
  const readByte = (address: number) => pages.get(address >>> 12)?.getUint8(address & (pageSize - 1)) ?? 0
  const read = (address: number, width: number) => {
    checkMemory(address, width)
    if (width === 4 && address % 4 === 0) return fetchWord(address)
    let value = 0
    for (let i = 0; i < width; i++) value |= readByte(address + i) << (8 * i)
    return value
  }
  const write = (address: number, width: number, value: number) => {
    checkMemory(address, width)
    for (let i = 0; i < width; i++) {
      const byteAddress = address + i
      page(byteAddress).setUint8(byteAddress & (pageSize - 1), value >>> (8 * i))
    }
  }

  const writeOutput = (text: string) => {
    const bytes = utf8.encode(text)
    const remaining = outputLimit - outputBytes
    if (bytes.length > remaining) {
      output.push(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes.subarray(0, remaining), { stream: true }))
      fail('Programmet skrev for mye til konsollen.', 'output')
    }
    output.push(text)
    outputBytes += bytes.length
  }

  // Decode the bytes together so multibyte characters also work in strings built at runtime.
  let stringBuffer: Uint8Array | undefined
  const printString = (address: number) => {
    const bytes = stringBuffer ??= new Uint8Array(outputLimit)
    const limit = outputLimit - outputBytes
    for (let length = 0; length <= limit; length++) {
      const byte = read(address + length, 1)
      if (byte === 0 || length === limit) {
        const truncated = byte !== 0
        output.push(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes.subarray(0, length), { stream: truncated }))
        outputBytes += length
        if (truncated) fail('Programmet skrev for mye til konsollen.', 'output')
        return
      }
      bytes[length] = byte
    }
  }

  const syscall = () => {
    const arg = regs[10]
    const unsigned = arg >>> 0
    switch (regs[17] >>> 0) {
      case ecallNumbers.printInt: writeOutput(String(arg)); break
      case ecallNumbers.printString: printString(unsigned); break
      case ecallNumbers.exit: exitCode = 0; break
      case ecallNumbers.printChar: writeOutput(String.fromCharCode(arg & 0xff)); break
      case ecallNumbers.printHex: writeOutput(`0x${unsigned.toString(16).padStart(4, '0')}`); break
      case ecallNumbers.printBinary: writeOutput(`0b${unsigned.toString(2).padStart(32, '0')}`); break
      case ecallNumbers.printUnsigned: writeOutput(String(unsigned)); break
      case ecallNumbers.exitWithCode: exitCode = unsigned; break
      case ecallNumbers.brk:
        if (unsigned >= initialBreak && unsigned !== 0) {
          if (unsigned < (regs[2] >>> 0)) programBreak = unsigned
          else writeOutput('Error: Attempted to allocate memory overlapping stack segment\n')
        }
        regs[10] = programBreak
        break
      default: fail(`Ukjent ecall ${regs[17] >>> 0} i a7.`, 'syscall')
    }
  }

  try {
    while (exitCode === null && pc !== textEnd) {
      if (pc >= textEnd || pc + 4 > textEnd) fail(`Ugyldig instruksjonsadresse ${hex(pc)}.`, 'memory', pc)
      sourcePc = pc
      if (steps >= stepLimit) fail(`Programmet nådde grensen på ${stepLimit} steg.`, 'steps')
      const word = fetchWord(pc)
      let instruction = instructions.get(word)
      if (!instruction) {
        instruction = decode(word) ?? fail(`Ukjent instruksjon ${hex(word)}.`, 'instruction')
        // Cache repeated instructions without retaining every word of self-modifying code.
        if (instructions.size < 16384) instructions.set(word, instruction)
      }
      const { op, rd, rs1, rs2, immediate, upper, storeOffset, branchOffset, jumpOffset } = instruction
      const left = regs[rs1]
      const right = regs[rs2]
      const leftUnsigned = left >>> 0
      const rightUnsigned = right >>> 0
      let nextPc = pc + 4
      let value: number | undefined
      steps++

      switch (op) {
        case 'lui': value = upper; break
        case 'auipc': value = pc + upper; break
        case 'jal': value = nextPc; nextPc = pc + jumpOffset; break
        case 'jalr': value = nextPc; nextPc = (left + immediate) & ~1; break
        case 'beq': if (left === right) nextPc = pc + branchOffset; break
        case 'bne': if (left !== right) nextPc = pc + branchOffset; break
        case 'blt': if (left < right) nextPc = pc + branchOffset; break
        case 'bge': if (left >= right) nextPc = pc + branchOffset; break
        case 'bltu': if (leftUnsigned < rightUnsigned) nextPc = pc + branchOffset; break
        case 'bgeu': if (leftUnsigned >= rightUnsigned) nextPc = pc + branchOffset; break
        case 'lb': value = signExtend(read((left + immediate) >>> 0, 1), 8); break
        case 'lh': value = signExtend(read((left + immediate) >>> 0, 2), 16); break
        case 'lw': value = read((left + immediate) >>> 0, 4); break
        case 'lbu': value = read((left + immediate) >>> 0, 1); break
        case 'lhu': value = read((left + immediate) >>> 0, 2); break
        case 'sb': write((left + storeOffset) >>> 0, 1, right); break
        case 'sh': write((left + storeOffset) >>> 0, 2, right); break
        case 'sw': write((left + storeOffset) >>> 0, 4, right); break
        case 'addi': value = left + immediate; break
        case 'slti': value = Number(left < immediate); break
        case 'sltiu': value = Number(leftUnsigned < (immediate >>> 0)); break
        case 'xori': value = left ^ immediate; break
        case 'ori': value = left | immediate; break
        case 'andi': value = left & immediate; break
        case 'slli': value = left << rs2; break
        case 'srli': value = left >>> rs2; break
        case 'srai': value = left >> rs2; break
        case 'add': value = left + right; break
        case 'sub': value = left - right; break
        case 'sll': value = left << right; break
        case 'slt': value = Number(left < right); break
        case 'sltu': value = Number(leftUnsigned < rightUnsigned); break
        case 'xor': value = left ^ right; break
        case 'srl': value = left >>> right; break
        case 'sra': value = left >> right; break
        case 'or': value = left | right; break
        case 'and': value = left & right; break
        case 'mul': value = Math.imul(left, right); break
        case 'mulh': value = Number(BigInt(left) * BigInt(right) >> 32n); break
        case 'mulhsu': value = Number(BigInt(left) * BigInt(rightUnsigned) >> 32n); break
        case 'mulhu': value = Number(BigInt(leftUnsigned) * BigInt(rightUnsigned) >> 32n); break
        case 'div': value = right ? Math.trunc(left / right) : -1; break
        case 'divu': value = right ? Math.trunc(leftUnsigned / rightUnsigned) : -1; break
        case 'rem': value = right ? left % right : left; break
        case 'remu': value = right ? leftUnsigned % rightUnsigned : left; break
        case 'fence':
        case 'fence.i':
          // Memory operations are synchronous and instruction fetches see writes immediately.
          break
        case 'ecall': syscall(); break
        case 'ebreak': fail('Programmet stoppet ved ebreak.', 'breakpoint')
      }

      if (nextPc % 4) fail(`Ujustert instruksjonsadresse ${hex(nextPc)}.`, 'alignment', nextPc >>> 0)
      if (rd !== 0 && value !== undefined) regs[rd] = value
      pc = nextPc >>> 0
    }
  } catch (cause) {
    if (!(cause instanceof RuntimeError)) throw cause
    error = cause
  }

  return { output: output.join(''), exitCode, steps, registers: Array.from(regs), error }
}

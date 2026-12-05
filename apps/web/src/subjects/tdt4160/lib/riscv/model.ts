// Ripes RV32 Single Cycle defaults, verified at mortbopet/Ripes@8df88a9:
// src/ripessettings.cpp and src/processorregistry.cpp give segment and register starts.
// src/assembler/{gnudirectives,parserutilities}.cpp write packed little-endian data,
// skip empty fields and encode NUL-terminated UTF-8 strings with \n escapes.
// src/isa/rv_i_ext.h expands li, la, call and symbolic loads/stores into real instructions.
// src/assembler/program.cpp and src/syscall/control.h derive brk from the highest
// nonempty section end, round it up to 16 and reject requests below it or at/above sp.
// src/syscall/{riscv_syscall,print,control}.h define a7 calls, UTF-8 output and exit status.
export const sectionStarts = { '.text': 0, '.data': 0x10000000, '.bss': 0x11000000 } as const
export const initialSp = 0x7ffffff0
export const initialGp = 0x10000000
export const ecallNumbers = {
  printInt: 1,
  printString: 4,
  exit: 10,
  printChar: 11,
  printHex: 34,
  printBinary: 35,
  printUnsigned: 36,
  exitWithCode: 93,
  brk: 214,
} as const
export type Section = keyof typeof sectionStarts

export type Program = {
  sections: Record<Section, Uint8Array>
  sourceRanges: ReadonlyArray<{ start: number; end: number; line: number }>
  symbols: ReadonlyMap<string, number>
}

export class AssemblyError extends Error {
  override name = 'AssemblyError'

  constructor(message: string, readonly line: number) {
    super(message)
  }
}

export type RuntimeErrorCode = 'alignment' | 'memory' | 'instruction' | 'syscall' | 'breakpoint' | 'steps' | 'output'

export class RuntimeError extends Error {
  override name = 'RuntimeError'

  constructor(message: string, readonly code: RuntimeErrorCode, readonly line: number | null, readonly address: number) {
    super(message)
  }
}

export function hex(value: number): string {
  return `0x${(value >>> 0).toString(16).padStart(8, '0')}`
}

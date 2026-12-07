// RISC-V Reference Card slik det ligger ved eksamen i TDT4160 (NTNU, versjon 1), skrevet av fra kortet.
// Teksten står som på kortet, på engelsk og med kortets egne skrivemåter (også «Fundementals» og «t2-t6»),
// så man kjenner det igjen på eksamen. Formelarket tegner kortet fra dette, og context.ts lager markdown av det.

export type RegisterRow = { hw: string; abi: string; preserved: '✓' | '×' | '-'; comment: string }
/** Én pseudoinstruksjon: venstre side og det den blir til (én eller flere linjer). */
export type Pseudo = { from: string; to: string[] }
export type PseudoGroup = { title: string; rows: Pseudo[] }
/** Én instruksjon: navn (kan ha `kode` og _senket_ tekst), mnemonikk, operander og format. */
export type Instr = { name: string; op: string; args: string; fmt: string }

export const refcardTitle = 'RISC-V Reference Card'
export const refcardSubtitle = 'NTNU / TDT4160 Computer Fundementals / Version 1'

export const registers: RegisterRow[] = [
  { hw: 'x0', abi: 'zero', preserved: '-', comment: 'Hard-wired zero' },
  { hw: 'x1', abi: 'ra', preserved: '×', comment: 'Return address' },
  { hw: 'x2', abi: 'sp', preserved: '✓', comment: 'Stack pointer' },
  { hw: 'x3', abi: 'gp', preserved: '-', comment: 'Global pointer' },
  { hw: 'x4', abi: 'tp', preserved: '-', comment: 'Thread pointer' },
  { hw: 'x5-7', abi: 't0-2', preserved: '×', comment: 'Temporaries' },
  { hw: 'x8', abi: 'fp', preserved: '✓', comment: 'Frame pointer' },
  { hw: 'x8-9', abi: 's0-1', preserved: '✓', comment: 'Saved registers' },
  { hw: 'x10-11', abi: 'a0-1', preserved: '×', comment: 'Return values' },
  { hw: 'x10-17', abi: 'a0-7', preserved: '×', comment: 'Function arguments' },
  { hw: 'x18-27', abi: 's2-11', preserved: '✓', comment: 'Saved registers' },
  { hw: 'x28-x31', abi: 't2-t6', preserved: '×', comment: 'Temporaries' },
]
export const registersNote = 'Note that some registers have multiple ABI roles.'
export const wordNote = ['In 32-bit RISC-V, all registers and addresses are 32 bits.', 'Immediate values are typically sign extended to 32 bits.']

export const pseudo: PseudoGroup[] = [
  { title: 'Copy register', rows: [{ from: 'mv rd, rs', to: ['addi  rd, rs, 0'] }] },
  {
    title: 'Load immediate value (small / large)',
    rows: [
      { from: 'li rd, imm', to: ['addi  rd, x0, imm'] },
      { from: 'li rd, imm', to: ['lui   rd, imm[31:12]', 'addi  rd, rd, imm[11:0]'] },
    ],
  },
  { title: 'Load address', rows: [{ from: 'la rd, label', to: ['auipc rd, offset[31:12]', 'addi  rd, rd, offset[11:0]'] }] },
  { title: 'Load from label', rows: [{ from: 'lw rd, label', to: ['auipc rd, offset[31:12]', 'lw    rd, offset[11:0](rd)'] }] },
  {
    title: 'Jumps and branch aliases',
    rows: [
      { from: 'j    label', to: ['jal  x0, offset'] },
      { from: 'jr   rs', to: ['jalr x0, rs, 0'] },
      { from: 'ble  rs1, rs2, dst', to: ['bge  rs2, rs1, dst'] },
      { from: 'bgt  rs1, rs2, dst', to: ['blt  rs2, rs1, dst'] },
      { from: 'beqz rs, dst', to: ['beq  rs, x0, dst'] },
      { from: 'bnez rs, dst', to: ['bne  rs, x0, dst'] },
    ],
  },
  {
    title: 'Function call and return',
    rows: [
      { from: 'call label', to: ['auipc ra, offset[31:12]', 'jalr  ra, ra, offset[11:0]'] },
      { from: 'ret', to: ['jalr  x0, ra, 0'] },
    ],
  },
]
/** `kode` er skrivemaskinskrift, som på kortet. */
export const pseudoNote = [
  'The assembler converts `label`s into pc-relative `offset`s.',
  'Branch instructions and `jal` take pc-relative offsets,',
  'and can jump ±4 KiB and ±1 MiB, respectively.',
  'If longer jumps are required, use `auipc` + `jalr` instead.',
]

/** Gruppene i RV32I-tabellen. Kortet har en tynn strek mellom hver gruppe. Navn: `kode`, _senket_ og $TeX$. */
export const rv32i: Instr[][] = [
  [
    { name: 'Add', op: 'add', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Add Immediate', op: 'addi', args: 'rd, rs1, imm', fmt: 'I' },
    { name: 'Subtract (`rs1` − `rs2`)', op: 'sub', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Load Upper Immediate', op: 'lui', args: 'rd, imm', fmt: 'U' },
    { name: 'Add Upper Immediate to `pc`', op: 'auipc', args: 'rd, imm', fmt: 'U' },
  ],
  [
    { name: 'Shift Left', op: 'sll', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Shift Left Immediate†', op: 'slli', args: 'rd, rs1, imm', fmt: 'I' },
    { name: 'Shift Right', op: 'srl', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Shift Right Immediate†', op: 'srli', args: 'rd, rs1, imm', fmt: 'I' },
    { name: 'Shift Right Arithmetic', op: 'sra', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Shift Right Arith. Imm.†', op: 'srai', args: 'rd, rs1, imm', fmt: 'I' },
  ],
  [
    { name: 'Bitwise And', op: 'and', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Bitwise And Immediate', op: 'andi', args: 'rd, rs1, imm', fmt: 'I' },
    { name: 'Bitwise Or', op: 'or', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Bitwise Or Immediate', op: 'ori', args: 'rd, rs1, imm', fmt: 'I' },
    { name: 'Bitwise XOr', op: 'xor', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Bitwise XOr Immediate', op: 'xori', args: 'rd, rs1, imm', fmt: 'I' },
  ],
  [
    { name: 'Load Byte', op: 'lb', args: 'rd, imm(rs1)', fmt: 'I' },
    { name: 'Load Byte Unsigned', op: 'lbu', args: 'rd, imm(rs1)', fmt: 'I' },
    { name: 'Load Halfword', op: 'lh', args: 'rd, imm(rs1)', fmt: 'I' },
    { name: 'Load Halfword Unsigned', op: 'lhu', args: 'rd, imm(rs1)', fmt: 'I' },
    { name: 'Load Word', op: 'lw', args: 'rd, imm(rs1)', fmt: 'I' },
  ],
  [
    { name: 'Store Byte', op: 'sb', args: 'rs2, imm(rs1)', fmt: 'S' },
    { name: 'Store Halfword', op: 'sh', args: 'rs2, imm(rs1)', fmt: 'S' },
    { name: 'Store Word', op: 'sw', args: 'rs2, imm(rs1)', fmt: 'S' },
  ],
  [
    { name: 'Set (`rs1` < `rs2`)', op: 'slt', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Set (`rs1` < `imm`)', op: 'slti', args: 'rd, rs1, imm', fmt: 'I' },
    { name: 'Set (`rs1` <_unsigned_ `rs2`)', op: 'sltu', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Set (`rs1` <_unsigned_ `imm`)', op: 'sltiu', args: 'rd, rs1, imm', fmt: 'I' },
  ],
  [
    { name: 'Branch if `rs1` = `rs2`', op: 'beq', args: 'rs1, rs2, imm', fmt: 'SB' },
    { name: 'Branch if `rs1` ≠ `rs2`', op: 'bne', args: 'rs1, rs2, imm', fmt: 'SB' },
    { name: 'Branch if `rs1` < `rs2`', op: 'blt', args: 'rs1, rs2, imm', fmt: 'SB' },
    { name: 'Branch if `rs1` ≥ `rs2`', op: 'bge', args: 'rs1, rs2, imm', fmt: 'SB' },
    { name: 'Branch if `rs1` <_unsigned_ `rs2`', op: 'bltu', args: 'rs1, rs2, imm', fmt: 'SB' },
    { name: 'Branch if `rs1` ≥_unsigned_ `rs2`', op: 'bgeu', args: 'rs1, rs2, imm', fmt: 'SB' },
  ],
  [
    { name: 'Jump and link', op: 'jal', args: 'rd, imm', fmt: 'UJ' },
    { name: 'Jump and link register', op: 'jalr', args: 'rd, rs1, imm', fmt: 'I' },
  ],
]
export const rv32iOmitted = 'Omitted instructions: `fence`, `scall`, `sbreak` and counters.'
export const rv32iShiftNote = '†Shifts use the 6 most significant bits of `imm` to encode the type of shift.'

export const rv32m: Instr[][] = [
  [
    { name: 'Multiply Lower Half', op: 'mul', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Multiply Upper Half', op: 'mulh', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: '↪ Signed/Unsigned', op: 'mulhsu', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: '↪ Unsigned/Unsigned', op: 'mulhu', args: 'rd, rs1, rs2', fmt: 'R' },
  ],
  [
    { name: 'Divide $(\\frac{\\texttt{rs1}}{\\texttt{rs2}})$', op: 'div', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Divide Unsigned', op: 'divu', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Remainder', op: 'rem', args: 'rd, rs1, rs2', fmt: 'R' },
    { name: 'Remainder Unsigned', op: 'remu', args: 'rd, rs1, rs2', fmt: 'R' },
  ],
]

/** Bitdiagrammet nederst. Hvert felt: [tekst, høyeste bit, laveste bit]. */
export const formats: { fmt: string; aka?: string; fields: [string, number, number][] }[] = [
  { fmt: 'R', fields: [['func7', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['func3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]] },
  { fmt: 'I', fields: [['imm[11:0]', 31, 20], ['rs1', 19, 15], ['func3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]] },
  { fmt: 'S', fields: [['imm[11:5]', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['func3', 14, 12], ['imm[4:0]', 11, 7], ['opcode', 6, 0]] },
  {
    fmt: 'SB',
    aka: 'B-type',
    fields: [['imm[12]', 31, 31], ['imm[10:5]', 30, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['func3', 14, 12], ['imm[4:1]', 11, 8], ['imm[11]', 7, 7], ['opcode', 6, 0]],
  },
  { fmt: 'U', fields: [['imm[31:12]', 31, 12], ['rd', 11, 7], ['opcode', 6, 0]] },
  { fmt: 'UJ', aka: 'J-type', fields: [['imm[20]', 31, 31], ['imm[10:1]', 30, 21], ['imm[11]', 20, 20], ['imm[19:12]', 19, 12], ['rd', 11, 7], ['opcode', 6, 0]] },
]
/** Bitnumrene over diagrammet, som på kortet. */
export const formatBits = [31, 30, 25, 24, 21, 20, 19, 15, 14, 12, 11, 8, 7, 6, 0]

const plain = (s: string) =>
  s.replace(/_([^_]+)_/g, '$1').replace(/\$\(\\frac\{\\texttt\{(\w+)\}\}\{\\texttt\{(\w+)\}\}\)\$/g, '($1 / $2)')

/** Kortet som markdown, til chatboter og llms.txt. */
export function refcardMarkdown(): string {
  const instrTable = (groups: Instr[][]) =>
    ['| Name | Mnemonic | Fmt |', '|---|---|---|', ...groups.flat().map((i) => `| ${plain(i.name)} | \`${i.op} ${i.args}\` | ${i.fmt} |`)].join('\n')
  return [
    `**${refcardTitle}**. ${refcardSubtitle}.`,
    '#### Integer Registers',
    ['| HW | ABI | Preserved | Comment |', '|---|---|---|---|', ...registers.map((r) => `| ${r.hw} | ${r.abi} | ${r.preserved} | ${r.comment} |`)].join('\n'),
    registersNote,
    wordNote.join(' '),
    '#### Common Pseudoinstructions',
    pseudo.map((g) => `${g.title}:\n\n${g.rows.map((r) => `- \`${r.from}\` → \`${r.to.join('; ')}\``).join('\n')}`).join('\n\n'),
    pseudoNote.join(' '),
    '#### Base Integer Instruction Set (RV32I) v2.1',
    instrTable(rv32i),
    `${rv32iOmitted} ${rv32iShiftNote}`,
    '#### Integer Multiplication and Division (M) v2.0',
    instrTable(rv32m),
    '#### Instruksjonsformatene (bit 31 til venstre)',
    formats.map((f) => `- ${f.fmt}${f.aka ? ` (aka. ${f.aka})` : ''}: ${f.fields.map(([n, hi, lo]) => `${n} [${hi === lo ? hi : `${hi}:${lo}`}]`).join(' | ')}`).join('\n'),
  ].join('\n\n')
}

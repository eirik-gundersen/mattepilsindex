// Oppslag til formelarket: RISC-V-formatene og tabellene man slår opp i hele tiden.
// Formlene per tema står i temaene (data/topics). På eksamen får man RISC-V Reference Card og ordlisten, ikke dette arket.
// `onCard` skiller det som også står på Reference Card (formater, opcode/funct, registre) fra det man må kunne selv.
export type SheetPart = { id: string; title: string; onCard: boolean; body: string }

/** Som String.raw, men \` blir `, så kode kan stå i teksten. */
const md = (s: TemplateStringsArray, ...v: unknown[]) => String.raw(s, ...v).replace(/\\`/g, '`')

export const sheet: SheetPart[] = [
  {
    id: 'formater',
    title: 'Instruksjonsformatene (RV32I)',
    onCard: true,
    body: md`
Bit 31 til venstre, bit 0 til høyre. \`rd\`, \`rs1\` og \`rs2\` er 5 bit, \`funct3\` 3 bit, \`opcode\` 7 bit.

\`\`\`
     31        25 24   20 19   15 14  12 11        7 6      0
R  : funct7      | rs2   | rs1   |funct3| rd        | opcode
I  : imm[11:0]           | rs1   |funct3| rd        | opcode
S  : imm[11:5]   | rs2   | rs1   |funct3| imm[4:0]  | opcode
SB : imm[12|10:5]| rs2   | rs1   |funct3| imm[4:1|11]| opcode
U  : imm[31:12]                         | rd        | opcode
UJ : imm[20|10:1|11|19:12]              | rd        | opcode
\`\`\`

- Immediate er på toerkomplement og fortegnsutvides. I og S har 12 bit: $-2048 \dots 2047$.
- S-format: samme 12 bit som I, men delt i to: \`imm[11:5]\` øverst og \`imm[4:0]\` der \`rd\` ellers står.
- SB og UJ lagrer offset i **byte** uten bit 0 (alltid 0). Offset regnes fra adressen til greninstruksjonen.
- \`srai\`: \`imm[11:5] = 0100000\`, skiftlengden står i \`imm[4:0]\`.
`,
  },
  {
    id: 'opcode',
    title: 'Opcode, funct3 og funct7',
    onCard: true,
    body: md`
| Type | Instruksjoner | opcode |
|---|---|---|
| R | add sub sll slt sltu xor srl sra or and | \`0110011\` |
| I (aritmetikk) | addi slti sltiu xori ori andi slli srli srai | \`0010011\` |
| I (last) | lb lh lw lbu lhu | \`0000011\` |
| S | sb sh sw | \`0100011\` |
| SB | beq bne blt bge bltu bgeu | \`1100011\` |
| I | jalr | \`1100111\` |
| UJ | jal | \`1101111\` |
| U | lui / auipc | \`0110111\` / \`0010111\` |

| funct3 | R / I-aritmetikk | Last | Lagre | Gren |
|---|---|---|---|---|
| \`000\` | add/sub, addi | lb | sb | beq |
| \`001\` | sll, slli | lh | sh | bne |
| \`010\` | slt, slti | lw | sw | – |
| \`011\` | sltu, sltiu | – | – | – |
| \`100\` | xor, xori | lbu | – | blt |
| \`101\` | srl/sra, srli/srai | lhu | – | bge |
| \`110\` | or, ori | – | – | bltu |
| \`111\` | and, andi | – | – | bgeu |

\`funct7 = 0100000\` for \`sub\` og \`sra\` (og øverste bit av immediate i \`srai\`), ellers \`0000000\`.
`,
  },
  {
    id: 'registre',
    title: 'Registrene',
    onCard: true,
    body: md`
| Register | Navn | Bruk |
|---|---|---|
| x0 | zero | alltid 0 |
| x1 | ra | returadresse |
| x2 | sp | stakkpeker |
| x3, x4 | gp, tp | global peker, trådpeker |
| x5–x7, x28–x31 | t0–t2, t3–t6 | midlertidige |
| x8, x9 | s0/fp, s1 | lagres av den som kalles |
| x10–x17 | a0–a7 | argumenter og returverdi (a0, a1) |
| x18–x27 | s2–s11 | lagres av den som kalles |
`,
  },
  {
    id: 'kontroll',
    title: 'Kontrollsignaler, enkeltsykel (P&H)',
    onCard: false,
    body: md`
Som i læreboka (fig. 4.22). Eksamen bruker ofte sin egen figur med andre navn og flere muxer: les signalene derfra, og bruk X (don't care) når verdien ikke betyr noe.

| | ALUSrc | MemtoReg | RegWrite | MemRead | MemWrite | Branch | ALUOp |
|---|---|---|---|---|---|---|---|
| R-type | 0 | 0 | 1 | 0 | 0 | 0 | 10 |
| ld/lw | 1 | 1 | 1 | 1 | 0 | 0 | 00 |
| sd/sw | 1 | X | 0 | 0 | 1 | 0 | 00 |
| beq | 0 | X | 0 | 0 | 0 | 1 | 01 |

ALU-kontroll: \`0000\` AND, \`0001\` OR, \`0010\` add, \`0110\` subtract. ALUOp \`00\` gir add (adresse), \`01\` gir subtract (sammenligning), \`10\` betyr «se på funct7/funct3».
`,
  },
  {
    id: 'tall',
    title: 'Tall og prefikser',
    onCard: false,
    body: md`
- Toerkomplement med $n$ bit: $-2^{n-1} \dots 2^{n-1}-1$. Negér: inverter alle bit og legg til 1.
- Fortegnsutvidelse: kopier øverste bit utover. Null-utvidelse: fyll med 0.
- Én hex-siffer er 4 bit: \`0x7FB\` = \`0111 1111 1011\`.
- $1\,\text{KiB} = 2^{10}$ B, $1\,\text{MiB} = 2^{20}$ B, $1\,\text{GiB} = 2^{30}$ B. Men $1\,\text{kB} = 10^3$ B og $1\,\text{GB} = 10^9$ B.
- IEEE 754 enkel presisjon: 1 fortegnsbit, 8 eksponentbit (bias 127), 23 brøkbit. Verdi $(-1)^S \cdot 1{,}M \cdot 2^{E-127}$.
`,
  },
]

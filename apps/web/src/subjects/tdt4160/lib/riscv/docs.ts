import { aliases } from './assembler'
import { registerNames } from './isa'
import { ecallNumbers } from './model'

type InstructionDoc = [operands: string, description: string, expansion?: string]

export const instructionDocs: Readonly<Record<string, InstructionDoc>> = {
  add: ['rd, rs1, rs2', 'Legg sammen to registre.'],
  sub: ['rd, rs1, rs2', 'Trekk rs2 fra rs1.'],
  sll: ['rd, rs1, rs2', 'Skift bitene mot venstre.'],
  slt: ['rd, rs1, rs2', 'Sett rd til 1 hvis rs1 < rs2 med fortegn, ellers 0.'],
  sltu: ['rd, rs1, rs2', 'Sett rd til 1 hvis rs1 < rs2 uten fortegn, ellers 0.'],
  xor: ['rd, rs1, rs2', 'Bruk bitvis XOR.'],
  srl: ['rd, rs1, rs2', 'Skift bitene mot høyre med nuller fra venstre.'],
  sra: ['rd, rs1, rs2', 'Skift bitene mot høyre med fortegnsbiten fra venstre.'],
  or: ['rd, rs1, rs2', 'Bruk bitvis ELLER.'],
  and: ['rd, rs1, rs2', 'Bruk bitvis OG.'],
  mul: ['rd, rs1, rs2', 'Hent de nederste 32 bitene av produktet.'],
  mulh: ['rd, rs1, rs2', 'Hent de øverste 32 bitene av produktet, begge med fortegn.'],
  mulhsu: ['rd, rs1, rs2', 'Hent de øverste 32 bitene av produktet, rs1 med fortegn.'],
  mulhu: ['rd, rs1, rs2', 'Hent de øverste 32 bitene av produktet, begge uten fortegn.'],
  div: ['rd, rs1, rs2', 'Del to heltall med fortegn.'],
  divu: ['rd, rs1, rs2', 'Del to heltall uten fortegn.'],
  rem: ['rd, rs1, rs2', 'Hent resten etter divisjon med fortegn.'],
  remu: ['rd, rs1, rs2', 'Hent resten etter divisjon uten fortegn.'],
  addi: ['rd, rs1, imm', 'Legg en konstant til rs1.'],
  slti: ['rd, rs1, imm', 'Sett rd til 1 hvis rs1 < imm med fortegn, ellers 0.'],
  sltiu: ['rd, rs1, imm', 'Sett rd til 1 hvis rs1 < imm uten fortegn, ellers 0.'],
  xori: ['rd, rs1, imm', 'Bruk bitvis XOR med en konstant.'],
  ori: ['rd, rs1, imm', 'Bruk bitvis ELLER med en konstant.'],
  andi: ['rd, rs1, imm', 'Bruk bitvis OG med en konstant.'],
  slli: ['rd, rs1, shamt', 'Skift bitene et fast antall plasser mot venstre.'],
  srli: ['rd, rs1, shamt', 'Skift et fast antall plasser mot høyre med nuller fra venstre.'],
  srai: ['rd, rs1, shamt', 'Skift et fast antall plasser mot høyre med fortegnsbiten fra venstre.'],
  lb: ['rd, offset(rs1)', 'Last én byte med fortegnsutvidelse.'],
  lh: ['rd, offset(rs1)', 'Last to byte med fortegnsutvidelse.'],
  lw: ['rd, offset(rs1)', 'Last fire byte.'],
  lbu: ['rd, offset(rs1)', 'Last én byte med nullutvidelse.'],
  lhu: ['rd, offset(rs1)', 'Last to byte med nullutvidelse.'],
  sb: ['rs2, offset(rs1)', 'Lagre den nederste byten av rs2.'],
  sh: ['rs2, offset(rs1)', 'Lagre de nederste to bytene av rs2.'],
  sw: ['rs2, offset(rs1)', 'Lagre fire byte fra rs2.'],
  beq: ['rs1, rs2, mål', 'Hopp hvis registrene er like.'],
  bne: ['rs1, rs2, mål', 'Hopp hvis registrene er ulike.'],
  blt: ['rs1, rs2, mål', 'Hopp hvis rs1 < rs2 med fortegn.'],
  bge: ['rs1, rs2, mål', 'Hopp hvis rs1 ≥ rs2 med fortegn.'],
  bltu: ['rs1, rs2, mål', 'Hopp hvis rs1 < rs2 uten fortegn.'],
  bgeu: ['rs1, rs2, mål', 'Hopp hvis rs1 ≥ rs2 uten fortegn.'],
  lui: ['rd, imm', 'Last en konstant i de øverste 20 bitene.'],
  auipc: ['rd, imm', 'Legg imm forskjøvet 12 bit til programtelleren.'],
  jal: ['rd, mål', 'Hopp til målet og lagre returadressen. Standardregisteret er ra.'],
  jalr: ['rd, offset(rs1)', 'Hopp til en adresse beregnet fra rs1 og lagre returadressen.'],
  fence: ['[før, etter]', 'Ordne minneoperasjoner på hver side av instruksjonen.'],
  'fence.i': ['', 'Synkroniser instruksjonshenting med tidligere skriving til minnet.'],
  ecall: ['', 'Systemkallet velges med a7.'],
  ebreak: ['', 'Stopp programmet ved et bruddpunkt.'],
  nop: ['', 'Gjør ingenting.'],
  mv: ['rd, rs', 'Kopier et register.'],
  neg: ['rd, rs', 'Bytt fortegn.'],
  not: ['rd, rs', 'Snu alle bitene.'],
  seqz: ['rd, rs', 'Sett rd til 1 hvis rs er null, ellers 0.'],
  snez: ['rd, rs', 'Sett rd til 1 hvis rs er ulik null, ellers 0.'],
  sltz: ['rd, rs', 'Sett rd til 1 hvis rs er negativ, ellers 0.'],
  sgtz: ['rd, rs', 'Sett rd til 1 hvis rs er positiv, ellers 0.'],
  j: ['mål', 'Hopp uten å lagre returadressen.'],
  jr: ['rs', 'Hopp til adressen i rs.'],
  ret: ['', 'Hopp til returadressen i ra.'],
  beqz: ['rs, mål', 'Hopp hvis rs er null.'],
  bnez: ['rs, mål', 'Hopp hvis rs er ulik null.'],
  bgez: ['rs, mål', 'Hopp hvis rs er større enn eller lik null.'],
  blez: ['rs, mål', 'Hopp hvis rs er mindre enn eller lik null.'],
  bltz: ['rs, mål', 'Hopp hvis rs er negativ.'],
  bgtz: ['rs, mål', 'Hopp hvis rs er positiv.'],
  bgt: ['rs1, rs2, mål', 'Hopp hvis rs1 > rs2 med fortegn.'],
  ble: ['rs1, rs2, mål', 'Hopp hvis rs1 ≤ rs2 med fortegn.'],
  bgtu: ['rs1, rs2, mål', 'Hopp hvis rs1 > rs2 uten fortegn.'],
  bleu: ['rs1, rs2, mål', 'Hopp hvis rs1 ≤ rs2 uten fortegn.'],
  li: ['rd, imm', 'Last en 32-bits konstant.', 'addi rd, zero, imm eller lui rd, øvre del med addi rd, rd, nedre del ved behov'],
  la: ['rd, symbol', 'Last adressen til et symbol.', 'auipc + addi'],
  call: ['mål', 'Kall en funksjon og lagre returadressen i ra.', 'auipc ra, … + jalr ra, …(ra)'],
  tail: ['mål', 'Hopp til en funksjon og behold returadressen.', 'auipc t1, … + jalr zero, …(t1)'],
}

export function instructionHelp(name: string) {
  const [operands, description, customExpansion] = instructionDocs[name]
  const alias = aliases.get(name)
  const parameters = operands.split(', ')
  const expansion = alias
    ? [alias[1], alias.slice(2).map((field) => typeof field === 'number' ? parameters[field] : field).join(', ')].join(' ')
    : customExpansion
  return { signature: operands ? `${name} ${operands}` : name, description, expansion }
}

export function registerRole(index: number) {
  switch (index) {
    case 0: return 'alltid null'
    case 1: return 'returadresse'
    case 2: return 'stakkpeker'
    case 3: return 'globalpeker'
    case 4: return 'trådpeker'
    case 8: return 'bevart register / rammepeker (fp)'
    case 10:
    case 11: return 'argument/returverdi'
    case 17: return 'argument / systemkallnummer'
    default: {
      const letter = registerNames[index][0]
      return letter === 'a' ? 'argument' : letter === 's' ? 'bevart register' : 'midlertidig register'
    }
  }
}

export const ecallDocs = {
  [ecallNumbers.printInt]: 'Skriv heltallet i a0',
  [ecallNumbers.printString]: 'Skriv strengen på adressen i a0',
  [ecallNumbers.exit]: 'Avslutt med kode 0',
  [ecallNumbers.printChar]: 'Skriv tegnet i a0',
  [ecallNumbers.printHex]: 'Skriv a0 i heksadesimal',
  [ecallNumbers.printBinary]: 'Skriv a0 i binær',
  [ecallNumbers.printUnsigned]: 'Skriv a0 uten fortegn',
  [ecallNumbers.exitWithCode]: 'Avslutt med koden i a0',
  [ecallNumbers.brk]: 'Les eller sett heapgrensen',
}

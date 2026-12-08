import type { Exam } from '../types'

const exam: Exam = {
  id: 'k26',
  title: 'Kontinuasjonseksamen 2026',
  date: '2026-08-06',
  relevance: 1,
  about: 'RISC-V, korte svar og forklaring.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1122850',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1122849',
  },
  sections: [
    {
      num: '1',
      title: 'Instruksjonssett',
      context: String.raw`I denne oppgaven benytter vi delmengden av RISC-V-instruksjoner som er angitt i tabellen.

| Instruksjon | Opcode | Funct3 | Funct7 |
|---|---|---|---|
| add | 0110011 | 000 | 0000000 |
| addi | 0010011 | 000 | — |
| and | 0110011 | 111 | 0000000 |
| beq | 1100011 | 000 | — |
| bne | 1100011 | 001 | — |
| jalr | 1100111 | 000 | — |
| lbu | 0000011 | 100 | — |
| lw | 0000011 | 010 | — |
| or | 0110011 | 110 | 0000000 |
| ori | 0010011 | 110 | — |
| sll | 0110011 | 001 | 0000000 |
| sra | 0110011 | 101 | 0100000 |
| srl | 0110011 | 101 | 0000000 |
| sub | 0110011 | 000 | 0110000 |
| xor | 0110011 | 100 | 0000000 |

Tabellen i oppgaven oppgir funct7 = 0110000 for sub. Standard RISC-V bruker 0100000. Bruk oppgavens tabell i 1.1.

| Format | 31–25 | 24–20 | 19–15 | 14–12 | 11–7 | 6–0 |
|---|---|---|---|---|---|---|
| R | funct7 | rs2 | rs1 | funct3 | rd | opcode |
| I | imm[11:5] | imm[4:0] | rs1 | funct3 | rd | opcode |`,
      problems: [
        {
          id: '1.1', points: 6, kind: 'svar', topic: '2',
          q: String.raw`Angi maskinkode for instruksjonen sub x2, x29, x17. Oppgi verdiene i binær med rett antall bit. Vi gir 1 poeng for hvert riktige svar. Feil svar/ubesvart gir 0 poeng.`,
          fields: [
            { label: 'opcode', answer: '0110011' },
            { label: 'rs1', answer: '11101' },
            { label: 'rs2', answer: '10001' },
            { label: 'rd', answer: '00010' },
            { label: 'func3', answer: '000' },
            { label: 'func7', answer: '0110000' },
          ],
          explain: String.raw`Slå opp sub i oppgavens tabell for opcode og funksjonsfeltene. Operandrekkefølgen er rd, rs1, rs2. Skriv registernumrene 2, 29 og 17 som fem bit hver.`,
        },
        {
          id: '1.2', points: 7, kind: 'svar', topic: '2',
          q: String.raw`Angi maskinkode for instruksjonen 0xFF6A0293. Oppgi verdiene i binær med rett antall bit. Hvis det er felt som ikke brukes, angir du strengen «IB». Vi gir 1 poeng for hvert riktige svar. Feil svar/ubesvart gir 0 poeng.`,
          fields: [
            { label: 'opcode', answer: '0010011' },
            { label: 'rs1', answer: '10100' },
            { label: 'rs2', answer: 'IB' },
            { label: 'rd', answer: '00101' },
            { label: 'imm', answer: '111111110110' },
            { label: 'func3', answer: '000' },
            { label: 'func7', answer: 'IB' },
          ],
          explain: String.raw`Gjør hvert heksadesimale siffer om til fire bit. Opcode og funct3 gir addi, som har I-format. Del ordet etter I-formatet i tabellen. Sensor krever binær for imm i denne oppgaven.`,
        },
        {
          id: '1.3', follows: '1.2', points: 8, kind: 'forklar', topic: '2',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 1.2. Angi instruksjonen i assembly.`,
          answer: String.raw`Vis konverteringen til binær, identifiser addi ved hjelp av opcode og funct3, les ut I-feltene og angi addi x5, x20, -10. Fasiten godtar også immediate-verdien 0xFF6 eller 0b111111110110.`,
          explain: String.raw`1. Del 0xFF6A0293 i firebitsgrupper: 1111 1111 0110 1010 0000 0010 1001 0011.
2. Bit 6–0 gir 0010011 (addi eller ori). Bit 14–12 er 000, som velger addi.
3. I-formatet gir rd = bit 11–7 = 00101 (x5), rs1 = bit 19–15 = 10100 (x20) og imm = bit 31–20 = 111111110110. rs2 og funct7 brukes ikke. Fortegnsextender 12-bitverdien eller regn ut $4086-4096=-10$.

Sensor vurderer metoden uavhengig av tallsvarene i 1.2. Dette gjelder også resten av settet der et tallsvar etterfølges av en forklaring. Hvilket tallsystem som brukes for immediate i assembly, har ingen betydning her. Utelatt assembly gir maksimalt 6 poeng.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Enkeltsykelprosessor',
      context: String.raw`PC adresserer instruksjonsminnet. Instruksjonsordet går til ImmGen, og bit 19–15 (rs1), 24–20 (rs2) og 11–7 (rd) går til registerfilas to leseporter og skriveadresse. Et ettbits RegWrite aktiverer registerskriving.

Read data 1 går til ALU-ens første inngang. ALUSrc (1 bit) velger andre ALU-operand: 0 = Read data 2, 1 = ImmGen. Read data 2 går også til dataminnets skriveinngang. ALU-resultatet adresserer dataminnet. MemRead og MemWrite (1 bit hver) styrer dataminnet. MemtoReg (1 bit) velger registerfilas skrivedata: 0 = ALU-resultat, 1 = data lest fra minnet.

To addere beregner PC + 4 og PC + immediate fra ImmGen. PCSrc (1 bit) velger neste PC: 0 = PC + 4, 1 = PC + immediate. ALU har en Zero-utgang. ALU control får ALUOp (2 bit) samt instruksjonsbit 30 og 14–12, og sender en firebits funksjonskode til ALU.

| Instruksjon | ALUOp | Operasjon | Funct7 | Funct3 | ALU-operasjon | ALU-kode |
|---|---|---|---|---|---|---|
| lw | 00 | Last ord | XXXXXXX | XXX | add | 0010 |
| sw | 00 | Lagre ord | XXXXXXX | XXX | add | 0010 |
| beq | 01 | Hopp ved likhet | XXXXXXX | XXX | subtract | 0110 |
| R-type | 10 | add | 0000000 | 000 | add | 0010 |
| R-type | 10 | sub | 0100000 | 000 | subtract | 0110 |
| R-type | 10 | and | 0000000 | 111 | AND | 0000 |
| R-type | 10 | or | 0000000 | 110 | OR | 0001 |`,
      problems: [
        {
          id: '2.1', points: 4, kind: 'svar', topic: '3',
          q: String.raw`Du skal utføre instruksjonen sw x4, 32(x7). Hva blir kontrollsignalene under?

ALUOp0 er det minst signifikante bitet i ALUOp-signalet, og ALUOp1 er det mest signifikante bitet i ALUOp-signalet. Du må bruke «don't care» (X) når du kan. Vi gir 0,5 poeng for riktige svar og -0,25 poeng for feil svar. Ubesvarte oppgaver gir 0 poeng.`,
          fields: [
            { label: 'RegWrite', answer: '0' },
            { label: 'ALUSrc', answer: '1' },
            { label: 'PCSrc', answer: '0' },
            { label: 'MemWrite', answer: '1' },
            { label: 'MemRead', answer: '0' },
            { label: 'MemtoReg', answer: 'X' },
            { label: 'ALUOp0', answer: '0' },
            { label: 'ALUOp1', answer: '0' },
          ],
          explain: String.raw`Velg immediate og addisjon for å beregne adressen. Aktiver bare skriving til minne og velg PC + 4. Tilbakeskrivingsmultiplekseren er uten betydning når RegWrite er 0. Sensor må sjekke eventuelle feilaktige trekk i Inspera for ubesvarte felt.`,
        },
        {
          id: '2.2', follows: '2.1', points: 4, kind: 'forklar', topic: '3',
          q: String.raw`Forklar hvordan kontrollsignalene du oppga i oppgave 2.1 fører til at sw-instruksjonen utføres korrekt.`,
          answer: String.raw`Read data 1 leverer x7. ALUSrc = 1 velger 32 fra ImmGen, og ALUOp = 00 gir addisjon. ALU-resultatet x7 + 32 går til minneadressen, mens Read data 2 leverer x4 til minnet. MemWrite = 1 og MemRead = 0 skriver ordet. RegWrite = 0 og MemtoReg = X lar registrene være uendret. PCSrc = 0 velger neste instruksjon ved PC + 4.`,
        },
        {
          id: '2.3', points: 4, kind: 'forklar', topic: '3',
          q: String.raw`Anta følgende kontrollsignaler:

- RegWrite: 1
- ALUSrc: 0
- PCSrc: 0
- MemWrite: 0
- MemRead: 0
- MemtoReg: 0
- ALUOp: 10

Forklar hva disse kontrollsignalene får prosessoren til å gjøre. Kan du identifisere instruksjonen?`,
          answer: String.raw`ALUOp = 10 angir R-type. ALUSrc = 0 gir to registeroperander, og MemtoReg = 0 og RegWrite = 1 skriver ALU-resultatet til rd. Minneporten brukes ikke, og PC går til PC + 4. Funct3 og relevante funct7-bit avgjør hvilken ALU-operasjon det er. rs1, rs2 og rd trengs for å identifisere instruksjonen fullt ut.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Flyttall',
      context: String.raw`Denne oppgaven omhandler IEEE 754 «single precision» flyttall. For normaliserte tall er verdien $(-1)^s(1+\mathrm{fraction})2^{\mathrm{exponent}-127}$.

| Felt | Bit | Bredde |
|---|---|---|
| Fortegn s | 31 | 1 |
| Eksponent | 30–23 | 8 |
| Brøkdel | 22–0 | 23 |`,
      problems: [
        {
          id: '3.1', points: 2, kind: 'svar', topic: '3',
          q: String.raw`Hvilket desimaltall representerer flyttallet 0x410c0000? Vi gir 2 poeng for rett svar og 0 poeng for feil/ubesvart.`,
          fields: [
            { label: 'Svar', answer: '8,75' },
          ],
          explain: String.raw`Del bitmønsteret i fortegn 0, eksponent 130 og brøkdel $2^{-4}+2^{-5}$. Da er verdien $(1+3/32)2^3=8{,}75$.`,
        },
        {
          id: '3.2', follows: '3.1', points: 6, kind: 'forklar', topic: '3',
          q: String.raw`Forklar hvordan du kom frem til tallet i oppgave 3.1.`,
          answer: String.raw`Konverter 0x410c0000 til 0100 0001 0000 1100 0000 0000 0000 0000. Les ut s = 0, eksponent 10000010 = 130 og brøkdel 00011000000000000000000. Enerne i fjerde og femte brøkbit gir $1/16+1/32=3/32$. Innsatt i formelen blir verdien $(1+3/32)\cdot 2^{130-127}=8{,}75$.`,
        },
        {
          id: '3.3', points: 2, kind: 'svar', topic: '3',
          q: String.raw`Representer desimaltallet 6,5 som et IEEE 754 «single precision» flyttall. Oppgi svaret som et heksadesimalt tall.`,
          fields: [
            { label: 'Svar', answer: '0x40D00000' },
          ],
          explain: String.raw`Normaliser $6{,}5=1{,}625\cdot2^2$. Bruk fortegn 0, lagret eksponent 129 og brøkdel 101 fulgt av nuller. Sensor sjekker manuelt riktig svar i formater Inspera ikke kjenner igjen.`,
        },
        {
          id: '3.4', follows: '3.3', points: 6, kind: 'forklar', topic: '3',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 3.3.`,
          answer: String.raw`1. Tallet er positivt, så s = 0. Normaliser med $2^2$: $6{,}5/4=1{,}625$. Eksponentfeltet blir $127+2=129$, altså 10000001.
2. Brøkdelen er $0{,}625=1/2+1/8$. Alternativt kan du doble brøkdelen gjentatte ganger og ta ut heltallsbiten: 1,25 gir 1, 0,50 gir 0 og 1,00 gir 1. Resten er null.
3. Sett sammen 0, 10000001 og 10100000000000000000000. Del i firebitsgrupper for å få 0x40d00000.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Flersykelprosessor',
      context: String.raw`Datastien har PC, felles instruksjons- og dataminne, instruksjonsregister (IR), Memory data register, registerfil, A- og B-register, ImmGen, ALU control og ALUOut. Resultatet fra ALU går direkte til PC og lagres også i ALUOut. ALU har en Zero-utgang. Instruksjon[19–15], [24–20] og [11–7] adresserer henholdsvis leseregister 1, leseregister 2 og skriveregister. Leseportene går til A og B. B leverer minnets skrivedata. Instruksjon[31–0] går til ImmGen. Figuren viser instruksjon[6–0] inn til ALU control sammen med ALUOp. For utføringen av srl forutsetter oppgaven at ALU control kan velge riktig funksjon.

| Signal | Bredde | Virkning eller mux-innganger |
|---|---|---|
| PCWrite | 1 bit | Skriv ALU-resultatet til PC ved 1 |
| IorD | 1 bit | Minneadresse: 0 = PC, 1 = ALUOut |
| MemRead | 1 bit | Les minnet ved 1. MemData går til IR og Memory data register |
| MemWrite | 1 bit | Skriv fra B til minnet ved 1 |
| IRWrite | 1 bit | Skriv MemData til IR ved 1 |
| MemToReg | 1 bit | Registerfilas skrivedata: 0 = ALUOut, 1 = Memory data register |
| RegWrite | 1 bit | Skriv registerfila ved 1 |
| ALUSrcA | 1 bit | ALU-inngang A: 0 = PC, 1 = A-register |
| ALUSrcB | 2 bit | ALU-inngang B: 00 = B-register, 01 = 4, 10 = ImmGen. Inngang 3 er ikke vist |
| ALUOp | 2 bit i standardmodellen | Velger operasjonsklasse til ALU control. Bitbredden er ikke angitt i figuren. Signalet skal ikke fylles ut i 4.1 |`,
      problems: [
        {
          id: '4.1', points: 9, kind: 'svar', topic: '4',
          q: String.raw`Flersykelprosessoren skal utføre instruksjonen srl x3, x1, x2. Hva må kontrollsignalene under være for at instruksjonen skal utføres korrekt?

Bruk «don't care» (X) der du kan, og oppgi kontrollsignalene i binær med rett antall bit. Vi gir 0,25 poeng for hvert riktige signal og 0 poeng for feil/ubesvart.`,
          fields: [
            { row: 'Sykel 1', label: 'PCWrite', answer: '1' },
            { row: 'Sykel 1', label: 'IorD', answer: '0' },
            { row: 'Sykel 1', label: 'MemRead', answer: '1' },
            { row: 'Sykel 1', label: 'MemWrite', answer: '0' },
            { row: 'Sykel 1', label: 'IRWrite', answer: '1' },
            { row: 'Sykel 1', label: 'MemToReg', answer: 'X' },
            { row: 'Sykel 1', label: 'RegWrite', answer: '0' },
            { row: 'Sykel 1', label: 'ALUSrcA', answer: '0' },
            { row: 'Sykel 1', label: 'ALUSrcB', answer: '01' },
            { row: 'Sykel 2', label: 'PCWrite', answer: '0' },
            { row: 'Sykel 2', label: 'IorD', answer: 'X' },
            { row: 'Sykel 2', label: 'MemRead', answer: '0' },
            { row: 'Sykel 2', label: 'MemWrite', answer: '0' },
            { row: 'Sykel 2', label: 'IRWrite', answer: '0' },
            { row: 'Sykel 2', label: 'MemToReg', answer: 'X' },
            { row: 'Sykel 2', label: 'RegWrite', answer: '0' },
            { row: 'Sykel 2', label: 'ALUSrcA', answer: 'X' },
            { row: 'Sykel 2', label: 'ALUSrcB', answer: 'XX' },
            { row: 'Sykel 3', label: 'PCWrite', answer: '0' },
            { row: 'Sykel 3', label: 'IorD', answer: 'X' },
            { row: 'Sykel 3', label: 'MemRead', answer: '0' },
            { row: 'Sykel 3', label: 'MemWrite', answer: '0' },
            { row: 'Sykel 3', label: 'IRWrite', answer: '0' },
            { row: 'Sykel 3', label: 'MemToReg', answer: 'X' },
            { row: 'Sykel 3', label: 'RegWrite', answer: '0' },
            { row: 'Sykel 3', label: 'ALUSrcA', answer: '1' },
            { row: 'Sykel 3', label: 'ALUSrcB', answer: '00' },
            { row: 'Sykel 4', label: 'PCWrite', answer: '0' },
            { row: 'Sykel 4', label: 'IorD', answer: 'X' },
            { row: 'Sykel 4', label: 'MemRead', answer: '0' },
            { row: 'Sykel 4', label: 'MemWrite', answer: '0' },
            { row: 'Sykel 4', label: 'IRWrite', answer: '0' },
            { row: 'Sykel 4', label: 'MemToReg', answer: '0' },
            { row: 'Sykel 4', label: 'RegWrite', answer: '1' },
            { row: 'Sykel 4', label: 'ALUSrcA', answer: 'X' },
            { row: 'Sykel 4', label: 'ALUSrcB', answer: 'XX' },
          ],
          explain: String.raw`Hent og øk PC, les registeroperandene, skift, og skriv tilbake. Bruk X på ubrukte mux-valg. Sensor godtar også X i stedet for XX for et 2-bits signal og sjekker gyldige alternativer manuelt mot forklaringen i 4.2.`,
        },
        {
          id: '4.2', follows: '4.1', points: 8, kind: 'forklar', topic: '4',
          q: String.raw`Forklar hvordan kontrollsignalene du oppga i oppgave 4.1 fører til at instruksjonen utføres korrekt.`,
          answer: String.raw`1. Hent instruksjonen fra PC-adressen med IorD = 0, MemRead = 1 og IRWrite = 1. Velg samtidig PC og 4 med ALUSrcA = 0 og ALUSrcB = 01. PCWrite = 1 lagrer PC + 4.
2. Dekod instruksjonen og les x1 og x2 til A og B.
3. Velg A og B med ALUSrcA = 1 og ALUSrcB = 00. ALU utfører logisk høyreskift, som fyller inn null fra venstre, og resultatet går til ALUOut.
4. Velg ALUOut med MemToReg = 0 og skriv til x3 med RegWrite = 1.

Hold minne- og skriveaktiveringer på 0 utenom syklene der de brukes. Ubrukte mux-valg kan settes til X.`,
          explain: String.raw`Sensor godtar også å oppdatere PC i sykel 2 eller 4, når ALU er ledig. En annen korrekt tidsplan gir full uttelling når forklaringen gjør utføringen tydelig. Samsvarende signaler gir også full uttelling i 4.1.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Samlebånd',
      context: String.raw`I denne oppgaven tar vi for oss assemblyprogrammet, startverdiene og samlebåndsarkitekturen under. På tallsvarsoppgavene gir vi 2 poeng for rett svar og 0 poeng for feil svar/ubesvart. Gjør alle nødvendige antagelser i tekstsvarsoppgavene.

${'```'}
L1  loop:
L2      lw x6, 0(x5)
L3      lw x7, 4(x5)
L4      add x8, x8, x7
L5      add x5, x5, x6
L6      bne x6, x0, loop
L7  andi x5, x5, 0x800
${'```'}

${'```'}
Startverdier i registre (hex)
x5 = 0x10000000
x8 = 0x00000000

Startverdier i minne (adresse i hex, ordverdi i desimal)
0x10000000   12
0x10000004   16
0x10000008   15
0x1000000c   16
0x10000010   14
0x10000014   24
0x10000018    5
0x1000001c   12
0x10000020    4
0x10000024  256
0x10000028    0
0x1000002c    8
${'```'}

| Register | Verdi (hex) |
|---|---|
| x5 | 0x10000000 |
| x8 | 0x0 |

| Minneadresse (hex) | Ordverdi (desimal) |
|---|---|
| 0x1000002c | 8 |
| 0x10000028 | 0 |
| 0x10000024 | 256 |
| 0x10000020 | 4 |
| 0x1000001c | 12 |
| 0x10000018 | 5 |
| 0x10000014 | 24 |
| 0x10000010 | 14 |
| 0x1000000c | 16 |
| 0x10000008 | 15 |
| 0x10000004 | 16 |
| 0x10000000 | 12 |

Datastien har instruksjonsminne i IF, registerfil og Control i ID, ALU i EX, dataminne i MEM og en mux for tilbakeskriving i WB. Mellom stegene står IF/ID, ID/EX, EX/MEM og MEM/WB. Instruksjonsordet i IF/ID leverer opcode [6–0] til kontrollen og rs1 [19–15], rs2 [24–20] og rd [11–7] til registerdatastien. Kontrollsignalene føres videre i gruppene EX, M og WB, som hører til hvert sitt steg. Gruppenes interne ledninger og bitbredder er ikke vist. WB-muxen velger mellom resultat fra ALU og lest minnedata, uten inngangsnummer i figuren.

- Fareenheten sammenligner ID/EX.RegisterRd og ID/EX.MemRead (1 bit) med IF/ID.RegisterRs1 og IF/ID.RegisterRs2 (5 bit hver). PCWrite og IF/IDWrite er ettbits signaler. Ved les-bruk-fare fryser de PC og IF/ID. Kontrollmuxen kan legge nuller inn i ID/EX for én boble. Inngangene i figuren er merket med Control og 0, uten valgnummer.
- Fremoversendingsenheten sammenligner ID/EX.RegisterRs1 og ID/EX.RegisterRs2 med EX/MEM.RegisterRd og MEM/WB.RegisterRd (5 bit hver) under kontroll av RegWrite (1 bit). ForwardA og ForwardB er tobits valg til hver sin treveis mux foran ALU. Kildene er operanden fra ID/EX, resultatet fra EX/MEM og WB-muxens verdi fra MEM/WB. Figuren nummererer ikke inngangene. Standardkodingen er henholdsvis 00, 10 og 01. B-muxens utgang går også til skrivedata for store-instruksjoner.
- I den vanlige datastien omfatter EX blant annet ALUSrc (1 bit, 0 = registeroperand etter videresending, 1 = immediate) og ALUOp (2 bit). M omfatter MemRead, MemWrite og Branch (1 bit hver). WB omfatter RegWrite og MemtoReg (1 bit hver, MemtoReg = 0 for ALU og 1 for minne). Figuren viser ikke hele forgrenings- og immediate-datastien.
- Hoppdetaljene er utelatt i figuren. Sensor regner med avgjørelse i EX og at IF og ID tømmes når et hopp tas. Legg til grunn én sykel for hvert steg ved treff i L1, eller begrunn antagelsene dine.

## Appendiks A. Kode til oppgave 5 med initialisering

Koden kan kjøres instruksjon for instruksjon i Ripes.

${'```'}
# Sette opp minnet
li x1, 0x10000000
li x2, 12
sw x2, 0(x1)
li x2, 16
sw x2, 4(x1)
li x2, 15
sw x2, 8(x1)
li x2, 16
sw x2, 12(x1)
li x2, 14
sw x2, 16(x1)
li x2, 24
sw x2, 20(x1)
li x2, 5
sw x2, 24(x1)
li x2, 12
sw x2, 28(x1)
li x2, 4
sw x2, 32(x1)
li x2, 256
sw x2, 36(x1)
li x2, 0
sw x2, 40(x1)
li x2, 8
sw x2, 44(x1)

# Sette opp registrene
add x5, x0, x0
lui x5, 0x10000
add x8, x0, x0

# Kode til oppgaven
loop:
    lw x6, 0(x5)
    lw x7, 4(x5)
    add x8, x8, x7
    add x5, x5, x6
    bne x6, x0, loop
andi x5, x5, 0x800
${'```'}`,
      problems: [
        {
          id: '5.1', points: 2, kind: 'svar', topic: '2',
          q: String.raw`Assemblyprogrammet er ferdig når instruksjonen på linje 7 (L7) er fullført. Hvilken verdi er da lagret i register x8?`,
          fields: [
            { label: 'x8', answer: '42' },
          ],
          explain: String.raw`Følg adressen i x5 til neste node ved hjelp av x6. Summer de fire dataordene som L3 laster i x7: 16 + 14 + 4 + 8.`,
        },
        {
          id: '5.2', follows: '5.1', points: 6, kind: 'forklar', topic: '2',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 5.1.`,
          answer: String.raw`x5 peker på en node. L2 leser den relative avstanden til neste node, L3 leser dataordet fire byte lenger ut, L4 summerer data i x8, og L5 flytter pekeren.

| Nodeadresse | Offset i x6 | Data i x7 | Sum i x8 |
|---|---|---|---|
| 0x10000000 | 12 | 16 | 16 |
| 0x1000000c | 16 | 14 | 30 |
| 0x1000001c | 12 | 4 | 34 |
| 0x10000028 | 0 | 8 | 42 |

Null i x6 avslutter løkka. L7 endrer bare x5. I første avsnitt av fasiten kalles x8 baseadressen ved en feil. Koden og startverdiene viser at x5 er pekeren.`,
        },
        {
          id: '5.3', points: 2, kind: 'svar', topic: '5',
          q: String.raw`Hvor mange klokkesykler tar det å kjøre programmet? Klokkesykel 1 er første gang lw-instruksjonen på L2 er i IF-steget, og alle data er tilgjengelig i nivå-1 hurtigbuffer.`,
          fields: [
            { label: 'Klokkesykler', answer: '35' },
          ],
          explain: String.raw`Regn 4 sykler for fylling, 4 iterasjoner med 5 instruksjoner og 1 les-bruk-stans hver, 3 tatt-hopp med 2 sykler straff hver og 1 siste sykel for L7. Sensor godtar også konsistente tallsvar under andre faglig godt begrunnede antagelser.`,
        },
        {
          id: '5.4', follows: '5.3', points: 6, kind: 'forklar', topic: '5',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 5.3.`,
          answer: String.raw`Med én klokkesykel per steg når L2 først WB i sykel 5 og L3 i sykel 6. L4 trenger x7 fra L3 og må vente én sykel, så WB blir sykel 8. L5 og L6 når WB i sykel 9 og 10. Fremoversending håndterer avhengigheten på x6 for L6. De første tre hoppene tas, avgjøres i EX og tømmer IF og ID. Siste hopp faller gjennom.

| Fase | Antall sykler | Sykler |
|---|---|---|
| Fyll samlebåndet | 4 | 1–4 |
| Iterasjon 1 | 6 | 5–10 |
| Hoppstraff | 2 | 11–12 |
| Iterasjon 2 | 6 | 13–18 |
| Hoppstraff | 2 | 19–20 |
| Iterasjon 3 | 6 | 21–26 |
| Hoppstraff | 2 | 27–28 |
| Iterasjon 4 | 6 | 29–34 |
| L7 når WB | 1 | 35 |`,
          explain: String.raw`Sensor godtar rimelige antagelser som er brukt konsekvent. Det kan gi full uttelling også når sykkeltallet i 5.3 avviker fra fasiten.`,
        },
        {
          id: '5.5', points: 6, kind: 'forklar', topic: '5',
          q: String.raw`Foreslå en optimalisering som reduserer kjøretiden. Begrunn hvorfor du mener ytelsen vil øke og estimer ytelsesforbedring i prosent.`,
          answer: String.raw`Bytt om L4 og L5. Den uavhengige add x5, x5, x6 kommer mellom lastingen av x7 og add x8, x8, x7. Det fjerner én les-bruk-stans per iterasjon. Med samme klokkeperiode får vi 31 sykler og $(35/31-1)\cdot100\%=12{,}9\%$ høyere ytelse.`,
          explain: String.raw`Et alternativ er en komparator i ID som reduserer hoppstraffen til én sykel. Med nødvendig fremoversending og uendret klokkeperiode sparer de tre tatte hoppene tre sykler. Det gir 32 sykler og 9,4 % høyere ytelse. Kombinasjonen gir 28 sykler og 25,0 % høyere ytelse. Sensor krever bare ett faglig begrunnet forslag. Beregn ytelsesforbedring med gammel tid delt på ny tid, minus én.`,
        },
      ],
    },
    {
      num: '6',
      title: 'Hurtigbuffer',
      context: String.raw`## Oppgave 6.1–6.2

| Enhet | Latens (klokkesykler) | Treffrate |
|---|---|---|
| Nivå 1 hurtigbuffer | 2 | 90 % |
| Nivå 2 hurtigbuffer | 15 | 50 % |
| Minnet | 50 | — |

## Oppgave 6.3–6.4

| Felt | Adressebit |
|---|---|
| Tag | 31–14 |
| Indeks | 13–5 |
| Offset | 4–0 |`,
      problems: [
        {
          id: '6.1', points: 2, kind: 'svar', topic: '6',
          q: String.raw`Hva blir gjennomsnittlig minneaksesstid for systemet beskrevet i tabellen over?`,
          fields: [
            { label: 'AMAT (klokkesykler)', answer: '6' },
          ],
          explain: String.raw`Alle aksesser betaler 2 sykler. 10 % betaler 15 ekstra, og halvparten av disse betaler ytterligere 50. Summen er $2+0{,}10\cdot15+0{,}05\cdot50=6$.`,
        },
        {
          id: '6.2', follows: '6.1', points: 4, kind: 'forklar', topic: '6',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 6.1.`,
          answer: String.raw`90 % av aksessene treffer i L1 og tar 2 sykler. Halvparten av L1-bommene, altså 5 % av alle aksessene, treffer i L2 og tar 17 sykler. De siste 5 % går til minnet og tar 67 sykler. Vektet gjennomsnitt er $0{,}90\cdot2+0{,}05\cdot17+0{,}05\cdot67=6$ klokkesykler.`,
        },
        {
          id: '6.3', points: 2, kind: 'svar', topic: '6',
          q: String.raw`Et toveis settassosiativt hurtigbuffer har adresseformatet over. Hvor stort er hurtigbufferet?`,
          fields: [
            { label: 'Størrelse', answer: '32 KiB' },
          ],
          explain: String.raw`Fem offsetbit gir 32 byte per blokk og ni indeksbit gir 512 sett. Gang med to blokker per sett.`,
        },
        {
          id: '6.4', follows: '6.3', points: 4, kind: 'forklar', topic: '6',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 6.3.`,
          answer: String.raw`Minnet er byteadressert. Offsetfeltet på fem bit gir $2^5=32$ byte per blokk, og indeksfeltet på ni bit gir $2^9=512$ sett. To veier gir to blokker per sett, altså $512\cdot2\cdot32=32\,768$ byte eller 32 KiB datakapasitet.`,
        },
      ],
    },
  ],
}

export default exam

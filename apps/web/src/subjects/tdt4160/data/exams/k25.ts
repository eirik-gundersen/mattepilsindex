import type { Exam } from '../types'

const exam: Exam = {
  id: 'k25',
  title: 'Kontinuasjonseksamen 2025',
  date: '2025-08-06',
  relevance: 1,
  about: '100 p: maskinkode, tallsvar og forklaring.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098876',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098877',
    attachment: 'https://ntnu.instructure.com/courses/24542/files/1245015',
  },
  sections: [
    {
      num: '1',
      title: 'Instruksjonssett',
      context: String.raw`I denne oppgaven må feltene vi spør om kodes i binær med rett antall bit for å få uttelling. Vi gir 1 poeng for hver riktig verdi og 0 poeng hvis verdien er feil eller spørsmålet er ubesvart.

| Instruksjon | Opcode | Funct3 | Funct7 |
|---|---|---|---|
| add | 0110011 | 000 | 0000000 |
| lw | 0000011 | 010 | — |
| sll | 0110011 | 001 | 0000000 |
| xor | 0110011 | 100 | 0000000 |
| andi | 0010011 | 111 | — |
| sw | 0100011 | 010 | — |
| slt | 0110011 | 010 | 0000000 |
| sra | 0110011 | 101 | 0100000 |
| sub | 0110011 | 000 | 0110000 |
| addi | 0010011 | 000 | — |

Tabellen oppgir funct7 = 0110000 for sub. Standard RISC-V (Reference Card) bruker 0100000. Bruk tabellen i oppgaven. Her er de relevante instruksjonsformatene fra kortet.

| Format | [31:25] | [24:20] | [19:15] | [14:12] | [11:7] | [6:0] |
|---|---|---|---|---|---|---|
| R | funct7 | rs2 | rs1 | funct3 | rd | opcode |
| I | imm[11:5] | imm[4:0] | rs1 | funct3 | rd | opcode |
| S | imm[11:5] | rs2 | rs1 | funct3 | imm[4:0] | opcode |

Registerfeltene er 5 bit. Immediate-feltene i I- og S-format er 12 bit i toerkomplement.`,
      problems: [
        {
          id: '1.1',
          points: 6,
          topic: '2',
          kind: 'svar',
          q: String.raw`Angi maskinkode for xor x7, x3, x2.`,
          fields: [
            { label: 'Opcode', answer: '0110011' },
            { label: 'Rs1', answer: '00011' },
            { label: 'Rs2', answer: '00010' },
            { label: 'Rd', answer: '00111' },
            { label: 'Funct3', answer: '100' },
            { label: 'Funct7', answer: '0000000' },
          ],
          explain: String.raw`Bruk R-formatet. Første operand x7 er rd, og x3 og x2 er rs1 og rs2. Kod registernumrene med fem bit og hent resten fra xor-raden i tabellen.

I oppgave 1 trekker sensor ikke poeng for ombyttet rs1 og rs2. Riktig tallverdi med én bit for mye eller for lite gir 0,5 poeng per register- eller immediate-felt.`,
        },
        {
          id: '1.2',
          points: 5,
          topic: '2',
          kind: 'svar',
          q: String.raw`Angi maskinkode for lw x8, 12(x10).`,
          fields: [
            { label: 'Opcode', answer: '0000011' },
            { label: 'Rs1', answer: '01010' },
            { label: 'Rd', answer: '01000' },
            { label: 'Imm', answer: '000000001100' },
            { label: 'Funct3', answer: '010' },
          ],
          explain: String.raw`Bruk I-formatet og slå opp opcode og funct3 for lw. x8 er destinasjonen rd og x10 er baseregisteret rs1. Avviket $12 = 8 + 4$ blir 1100 binært. Fyll med nuller til 12 bit.`,
        },
        {
          id: '1.3',
          points: 6,
          topic: '2',
          kind: 'svar',
          q: String.raw`Angi maskinkode for sw x15, 32(x11).`,
          fields: [
            { label: 'Opcode', answer: '0100011' },
            { label: 'Rs1', answer: '01011' },
            { label: 'Rs2', answer: '01111' },
            { label: 'Imm[4:0]', answer: '00000' },
            { label: 'Imm[11:5]', answer: '0000001' },
            { label: 'Funct3', answer: '010' },
          ],
          explain: String.raw`1. Bruk S-formatet og hent opcode og funct3 for sw.
2. x11 er baseregisteret rs1. Verdien som skal lagres, kommer fra x15, altså rs2.
3. Avviket 32 har bare bit 5 satt. Del 0000 0010 0000 i de nederste 5 og de øverste 7 bitene, i feltene oppgaven ber om.`,
        },
        {
          id: '1.4',
          points: 0,
          topic: '2',
          kind: 'forklar',
          q: String.raw`Oppgi eventuelle antagelser her:`,
          answer: String.raw`Dette feltet er til eventuelle antagelser og gir 0 poeng. Sensorveiledningen oppgir ingen fasit for feltet.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Enkeltsykelprosessor',
      context: String.raw`PC adresserer instruksjonsminnet og går til to addere. Den ene beregner PC + 4, den andre PC + avviket fra ImmGen. PCSrc-multiplekserens utgang går tilbake til PC.

Instruksjonsminnet leverer 32 bit. Instruksjonens [19:15] velger rs1, [24:20] velger rs2 og [11:7] velger rd i registerfila. Hele instruksjonen [31:0] går til ImmGen. ImmGen fortegnsutvider I-formatets immediate fra [31:20]. For B-format bruker den instruksjonsbitene 31, 7, [30:25] og [11:8] til henholdsvis imm[12], imm[11], imm[10:5] og imm[4:1], med imm[0] = 0. Bit 30 og [14:12] går sammen med ALUOp til ALU control.

Første leseutgang fra registerfila går direkte til ALU-en. Andre leseutgang går til ALUSrc-multiplekseren og dataminnets skriveinngang. ALU-resultatet går både til dataminnets adresseinngang og MemtoReg-multiplekseren. ALU-en gir Zero (1 bit) når resultatet er 0. Dataminnets leseutgang går også til MemtoReg-multiplekseren, som fører valgt verdi tilbake til registerfila.

| Kontrollsignal | Bredde | Virkning |
|---|---|---|
| PCSrc | 1 bit | 0 velger PC + 4, 1 velger hoppmålet |
| RegWrite | 1 bit | 1 skriver til rd |
| ALUSrc | 1 bit | 0 velger andre leseutgang, 1 velger ImmGen |
| MemWrite | 1 bit | 1 skriver til dataminnet |
| MemRead | 1 bit | 1 leser fra dataminnet |
| MemtoReg | 1 bit | 0 velger ALU-resultatet, 1 velger data lest fra minnet |
| ALUOp | 2 bit | Til ALU control, som velger operasjon med et 4-bits kontrollord i standardmodellen |

For betinget hopp kan man anta en AND-port som danner PCSrc fra Zero og det ettbits kontrollsignalet Branch. Verken Branch eller porten er tegnet i figuren.

Du må bruke «don’t care» (X) når du kan. Gjør alle nødvendige antagelser. I oppgavene som er automatisk rettet gir vi 0,5 poeng for riktige svar og -0,25 poeng for feil svar. Ubesvarte oppgaver gir 0 poeng.`,
      problems: [
        {
          id: '2.1',
          points: 3,
          topic: '3',
          kind: 'svar',
          q: String.raw`Prosessoren skal utføre instruksjonen sub x3, x1, x2. Hvilke verdier må kontrollsignalene ha?`,
          fields: [
            { label: 'RegWrite', answer: '1' },
            { label: 'ALUSrc', answer: '0' },
            { label: 'PCSrc', answer: '0' },
            { label: 'MemWrite', answer: '0' },
            { label: 'MemRead', answer: '0' },
            { label: 'MemtoReg', answer: '0' },
          ],
          explain: String.raw`Velg begge registerverdiene til ALU-en, send ALU-resultatet tilbake til registerfila, og aktiver skriving til x3. Dataminnet er inaktivt, og PC går videre til PC + 4.`,
        },
        {
          id: '2.2',
          points: 5,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan kontrollsignalene du har oppgitt fører til at sub x3, x1, x2 utføres korrekt.`,
          answer: String.raw`1. Hent instruksjonen fra adressen i PC og les x1 og x2 fra registerfila.
2. ALUSrc = 0 velger x2 som andre operand. ALU control velger subtraksjon, så ALU-en beregner verdien i x1 minus verdien i x2.
3. MemtoReg = 0 fører ALU-resultatet tilbake til registerfila. RegWrite = 1 skriver til x3.
4. MemWrite = 0 og MemRead = 0 deaktiverer dataminnet. PCSrc = 0 velger PC + 4.`,
          explain: String.raw`Sensorveiledningen omtaler ALU-operasjonen som addisjon. Instruksjonen sub utfører subtraksjon.`,
        },
        {
          id: '2.3',
          points: 3,
          topic: '3',
          kind: 'svar',
          q: String.raw`Prosessoren skal utføre instruksjonen lw x3, 16(x1). Hvilke verdier må kontrollsignalene ha?`,
          fields: [
            { label: 'RegWrite', answer: '1' },
            { label: 'ALUSrc', answer: '1' },
            { label: 'PCSrc', answer: '0' },
            { label: 'MemWrite', answer: '0' },
            { label: 'MemRead', answer: '1' },
            { label: 'MemtoReg', answer: '1' },
          ],
          explain: String.raw`Velg x1 og immediate til adresseberegningen. Les fra dataminnet, velg den leste verdien for tilbakeskriving til x3, og velg PC + 4.`,
        },
        {
          id: '2.4',
          points: 5,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan kontrollsignalene du har oppgitt fører til at lw x3, 16(x1) utføres korrekt.`,
          answer: String.raw`1. Hent instruksjonen ved PC, les x1 og fortegnsutvid avviket 16 i ImmGen.
2. ALUSrc = 1 velger avviket som andre operand. ALU-en beregner adressen x1 + 16.
3. MemRead = 1 leser ordet på adressen, mens MemWrite = 0 deaktiverer minneskriving. MemtoReg = 1 velger det leste ordet, og RegWrite = 1 skriver det til x3.
4. PCSrc = 0 velger PC + 4.`,
        },
        {
          id: '2.5',
          points: 2.5,
          topic: '3',
          kind: 'svar',
          q: String.raw`Prosessoren skal utføre instruksjonen beq x1, x2, 1024. Hvilke verdier må kontrollsignalene under ha?`,
          fields: [
            { label: 'RegWrite', answer: '0' },
            { label: 'ALUSrc', answer: '0' },
            { label: 'MemWrite', answer: '0' },
            { label: 'MemRead', answer: '0' },
            { label: 'MemtoReg', answer: 'X' },
          ],
          explain: String.raw`Velg x1 og x2 til sammenligning i ALU-en. Beq endrer bare PC, så registerskriving og dataminnet slås av. Når RegWrite er 0, spiller MemtoReg ingen rolle.`,
        },
        {
          id: '2.6',
          points: 5.5,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan kontrollsignalene du har oppgitt fører til at beq x1, x2, 1024 utføres korrekt.`,
          answer: String.raw`1. Hent instruksjonen ved PC. Les x1 og x2, og la ImmGen hente ut og fortegnsutvide avviket 1024.
2. ALUSrc = 0 velger registerverdien x2. ALU-en trekker x2 fra x1, så Zero er 1 akkurat når de er like.
3. Branch = 1 for beq. AND-porten gir da PCSrc = Zero. Ved likhet velger PCSrc = 1 målet PC + 1024. Ellers velger PCSrc = 0 den neste instruksjonen ved PC + 4.
4. MemRead = 0, MemWrite = 0 og RegWrite = 0. Når ingen registerverdi skrives, kan MemtoReg settes til X.`,
          explain: String.raw`Sensor gir inntil 3 poeng for kontrollsignalene utenom PCSrc, og inntil 2,5 poeng for forklaringen av betinget hopp, inkludert PCSrc.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Samlebåndsprosessor',
      context: String.raw`### Prosessor og program i 3.1–3.3

Prosessoren har fem steg (IF, ID, EX, MEM, WB) og fire samlebåndsregistre (IF/ID, ID/EX, EX/MEM, MEM/WB). Figuren viser en datasti uten stans eller videresending. Anta at WB skriver registerfila i første halvdel av klokkesykelen, og at ID leser den i andre halvdel.

1. **IF:** PC adresserer instruksjonsminnet og går til PC + 4-adderen. PC og instruksjonen går til IF/ID.
2. **ID:** Instruksjonens [19:15] og [24:20] velger rs1 og rs2 i registerfila. Hele instruksjonen [31:0] går til ImmGen, som blant annet fortegnsutvider immediate fra [31:20] for addi. Opcode [6:0] brukes til hovedkontroll. PC, de to registerverdiene, immediate, bit 30 og [14:12] til ALU control, samt [11:7] som rd, går til ID/EX.
3. **EX:** ALU-en får første registerverdi direkte og den andre operanden via ALUSrc-multiplekseren. ALU control bruker ALUOp og instruksjonsbitene. En egen adder beregner PC + avvik fra ImmGen. Hoppmålet, Zero, ALU-resultatet, andre registerverdi og rd går til EX/MEM.
4. **MEM:** ALU-resultatet adresserer dataminnet, og andre registerverdi er skrivedata. En AND-port kombinerer Branch og Zero til PCSrc. Minnets leseverdi, ALU-resultatet og rd går til MEM/WB.
5. **WB:** MemtoReg-multiplekseren velger tilbakeskrivingsverdien til registerfila. MEM/WB leverer rd og RegWrite.

| Kontrollsignal | Bredde | Bruk |
|---|---|---|
| ALUOp (EX) | 2 bit | Til ALU control, som gir et 4-bits operasjonsvalg i standardmodellen |
| ALUSrc (EX) | 1 bit | 0 velger andre registerverdi, 1 velger immediate |
| Branch (M) | 1 bit | Aktiverer betinget hopp sammen med 1-bits Zero |
| MemWrite (M) | 1 bit | 1 skriver til dataminnet |
| MemRead (M) | 1 bit | 1 leser fra dataminnet |
| PCSrc (fra MEM) | 1 bit | 0 velger PC + 4, 1 velger hoppmålet fra EX/MEM |
| RegWrite (WB) | 1 bit | 1 skriver til rd |
| MemtoReg (WB) | 1 bit | 0 velger ALU-resultatet, 1 velger data lest fra minnet |

${'```'}
addi x1, x0, 10
addi x2, x0, 11
addi x3, x0, 12
add  x3, x1, x1
add  x5, x2, x3
${'```'}

Startverdier i oppgave 3.2–3.3:

${'```'}
x0–x31 = 0
${'```'}

### Prosessor i 3.4–3.5

Den forenklede figuren viser PC, instruksjonsminne, registerfil, Control, ALU, dataminne og de samme fire samlebåndsregistrene. Den viser farekontroll og videresendingsbaner. PC + 4, hoppbanen, immediate-banen og den separate ALU-kontrollen er utelatt.

IF/ID gir rs1 [19:15] og rs2 [24:20] til registerfil, faredeteksjonsenhet og ID/EX, opcode [6:0] til Control, og rd [11:7] til ID/EX. De to leste registerverdiene går til ID/EX. rd føres videre gjennom EX/MEM og MEM/WB til skriveporten. EX/MEM fører ALU-resultatet til dataminnets adresseinngang og til videresendingsmultiplekserne. MEM/WB fører ALU-resultatet og leste minnedata til tilbakeskrivingsmultiplekseren med samme MemtoReg-valg som over (0 for ALU, 1 for minne). Den valgte verdien går til registerfila og tilbake til EX som en mulig operand. Den nederste videresendingsmultiplekserens utgang går både til ALU-en og videre til dataminnets skriveinngang.

| Kontrollsignal | Bredde | Bruk |
|---|---|---|
| EX | 3 bit | ALUOp og ALUSrc i ID/EX i den komplette datastien |
| M | 3 bit | Branch, MemRead og MemWrite i ID/EX og EX/MEM |
| WB | 2 bit | RegWrite og MemtoReg i ID/EX, EX/MEM og MEM/WB |
| ID/EX.MemRead | 1 bit | Til faredeteksjonsenheten sammen med ID/EX.rd og IF/ID.rs1 og rs2 |
| PCWrite og IF/IDWrite | 1 bit hver | 1 tillater oppdatering av henholdsvis PC og IF/ID |
| Valg for kontrollmultiplekser (uten navn i figuren) | 1 bit | Velger utgangen fra Control eller et kontrollord med bare nuller. Anta 0 for Control og 1 for nuller |
| ForwardA og ForwardB | 2 bit hver | Velger kilde til hver sin ALU-operand |

Videresendingsenheten får også ID/EX.rs1, ID/EX.rs2 og både rd og RegWrite fra EX/MEM og MEM/WB. Figuren nummererer ikke inngangene på de to 3-til-1-multiplekserne. Med standardkodingen betyr 00 (0) registerverdien fra ID/EX, 01 (1) tilbakeskrivingsverdien fra MEM/WB og 10 (2) ALU-resultatet fra EX/MEM.`,
      problems: [
        {
          id: '3.1',
          points: 2,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Hvor mange klokkesykler tar det å kjøre programmet? Begrunn svaret.`,
          answer: String.raw`9 klokkesykler. Første instruksjon er ferdig i sykel 5 etter IF, ID, EX, MEM og WB. Da blir én av de fire gjenværende instruksjonene ferdig per påfølgende sykel. Totalt $5 + 4 = 9$.`,
        },
        {
          id: '3.2',
          points: 4,
          topic: '5',
          kind: 'svar',
          q: String.raw`Alle registre er satt til 0 når programmet starter. Hva er verdiene i x3 og x5 når programmet har kjørt? Oppgi svaret i titallsystemet. Vi gir 2 poeng for riktige svar og 0 poeng for feil svar.`,
          fields: [
            { label: 'x3', answer: '20' },
            { label: 'x5', answer: '11' },
          ],
          explain: String.raw`Finn hva som er skrevet til registerfila på syklene der instruksjon 4 og 5 er i ID. Instruksjon 4 leser x1 = 10 to ganger. Instruksjon 5 leser x2 = 11 og den gamle x3-verdien 0.

Sensor retter 3.2 og 3.3 i sammenheng og gir uttelling for faglig godt begrunnede løsninger.`,
        },
        {
          id: '3.3',
          points: 4,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Forklar hvorfor x3 og x5 får disse verdiene.`,
          answer: String.raw`1. I sykel 5 skriver instruksjon 1 verdien 10 til x1 i WB før instruksjon 4 leser i ID. Instruksjon 4 leser derfor 10 som begge operander og skriver 20 til x3 i sykel 8, etter at instruksjon 3 skrev 12 i sykel 7.
2. I sykel 6 skriver instruksjon 2 verdien 11 til x2 før instruksjon 5 leser i ID. Instruksjon 3 er i MEM, og instruksjon 4 er i EX, så begge skriv til x3 ligger frem i tid. Instruksjon 5 leser x3 = 0 og x2 = 11 og skriver 11 til x5 i sykel 9.`,
        },
        {
          id: '3.4',
          points: 5,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Vi bytter nå til følgende arkitektur:

Forklar hvordan videresendingsenheten («Forwarding unit») virker.`,
          answer: String.raw`1. Enheten sammenligner kildeadressene til instruksjonen i EX med destinasjonsadressene i EX/MEM og MEM/WB. En kandidat må ha RegWrite = 1 og skrive et annet register enn x0.
2. Ved treff velger ForwardA eller ForwardB den oppdaterte verdien direkte: ALU-resultatet fra EX/MEM eller den valgte tilbakeskrivingsverdien fra MEM/WB. Hvis begge trinn skriver samme kilderegister, har den nyeste verdien i EX/MEM prioritet når den er tilgjengelig. Ved manglende treff velges den leste registerverdien i ID/EX.
3. Dette lar ALU-en bruke et resultat før det er tilgjengelig via vanlig registerlesing. Data fra en last er først klare etter MEM, så en instruksjon som bruker dem umiddelbart må vente én sykel.`,
          explain: String.raw`Sensor forventer en overordnet forklaring av prinsippene i lærebokas kapittel 4.8.`,
        },
        {
          id: '3.5',
          points: 5,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Forklar hvordan faredeteksjonsenheten («Hazard detection unit») virker.`,
          answer: String.raw`1. Faredeteksjonsenheten ser etter at en last i EX (ID/EX.MemRead = 1) skriver et register instruksjonen i ID skal lese. Den sammenligner ID/EX.rd med kilderegistrene som brukes i IF/ID.
2. Ved fare setter den PCWrite og IF/IDWrite til 0 slik at instruksjonen blir i ID og hentingen står stille. Kontrollmultiplekseren skriver nuller som kontrollord til ID/EX. Det setter inn en boble: den gjør ingen oppdateringer av minne eller registre.
3. Lasten fortsetter til MEM. Etter én sykel kan instruksjonen gå videre og få den lastede verdien videresendt fra MEM/WB til EX.`,
          explain: String.raw`Sensor forventer en overordnet forklaring av prinsippene i lærebokas kapittel 4.8.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Minnesystemet',
      context: String.raw`Kodesnutten i 4.1:

${'```'}
int acc = 0;
for (int i = 0; i < SIZE; i++) {
    for (int j = 0; j < SIZE; j++) {
        if (j % 2 == 0) {
            acc += a[i] + b[j];
        }
    }
}
${'```'}`,
      problems: [
        {
          id: '4.1',
          points: 8,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Hvilke former for lokalitet oppstår når tabellene a og b aksesseres i kodesnutten over?`,
          answer: String.raw`- **a, lokalitet i tid:** Med i fast leses a[i] for hver partallsverdi av j i den indre løkka. Den samme adressen brukes igjen etter kort tid.
- **a, lokalitet i rom:** Når i øker med én, aksesseres a[i + 1], som ofte ligger i samme hurtigbufferblokk.
- **b, lokalitet i tid:** Hver ytre iterasjon går gjennom de samme elementene b[0], b[2], b[4] og så videre. Dette kan gi gjenbruk i hurtigbufferet hvis blokkene får plass og ikke fortrenges før neste gjennomløp.
- **b, lokalitet i rom:** De leste elementene ligger med en avstand på to int-verdier. Flere av dem kan ligge i samme blokk, for eksempel når int er 4 byte og en blokk er 64 byte.`,
          explain: String.raw`Sensor gir inntil 2 poeng for hver av de fire kombinasjonene. Bare å nevne lokalitet i tid og rom gir 1 poeng. Kommentarer om acc eller kodens ineffektivitet gir ingen ekstra poeng.

Sensorveiledningen oppgir SIZE aksesser til a[i] per ytre iterasjon. I den viste koden er det taket av SIZE/2, siden begge tabellene leses bare for partallsverdier av j.`,
        },
        {
          id: '4.2',
          points: 3,
          topic: '6',
          kind: 'svar',
          q: String.raw`Anta et direktetilordnet 256 KiB hurtigbuffer med 64 byte blokker, 32 bit minneadresser, og at minnet er byte-adresserbart. Hvilke bit i adressen brukes til offset, indeks, og tag? Indeksen til den minst signifikante biten er 0. Vi gir 0,5 poeng for rett svar og 0 poeng for feil svar/ubesvart.`,
          fields: [
            { row: 'Offset', label: 'Minst signifikante bit', answer: '0' },
            { row: 'Offset', label: 'Mest signifikante bit', answer: '5' },
            { row: 'Indeks', label: 'Minst signifikante bit', answer: '6' },
            { row: 'Indeks', label: 'Mest signifikante bit', answer: '17' },
            { row: 'Tag', label: 'Minst signifikante bit', answer: '18' },
            { row: 'Tag', label: 'Mest signifikante bit', answer: '31' },
          ],
          explain: String.raw`Forskyvningen i 64-byteblokker tar 6 bit. 4096 direkte tilordnede blokker tar 12 indeksbit. De resterende 14 bitene er tag.`,
        },
        {
          id: '4.3',
          points: 6,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Forklar hvordan du kom frem til adresseformatet i forrige oppgave.`,
          answer: String.raw`1. $64 = 2^6$, så offset bruker 6 bit til å velge en byte i blokka. Bruk de minst signifikante bitene, 0–5.
2. Antall blokker er $(256 \cdot 2^{10})/64 = 2^{12} = 4096$. Direkte tilordning gir én blokk per indeks. Bruk de neste 12 bitene, 6–17, slik at påfølgende blokker tilordnes ulike plasser.
3. Tag identifiserer hvilken minneblokk som ligger på den valgte plassen. Bruk de resterende $32 - 6 - 12 = 14$ bitene, 18–31.`,
          explain: String.raw`Sensor vurderer fremgangsmåten og gir inntil 2 poeng hver for offset, indeks og tag. Adresseverdiene vurderes i 4.2.`,
        },
        {
          id: '4.4',
          points: 2,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Hvor mye kapasitet trenger dette hurtigbufferet til å lagre tags? Begrunn svaret.`,
          answer: String.raw`Det trengs én tag på 14 bit for hver av de 4096 blokkene. Det blir $14 \cdot 4096 = 57\,344$ bit, altså **56 Kibit eller 7 KiB**.`,
          explain: String.raw`Sensor gir 2 poeng for riktig utregning basert på antallet tagbit kandidaten kom frem til i 4.3, også ved følgefeil.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Parallelle datamaskiner',
      problems: [
        {
          id: '5.1',
          points: 5,
          topic: '7',
          kind: 'forklar',
          q: String.raw`Forklar prinsippene bak Flynns taksonomi. Hvordan vil du klassifisere en grafikkprosessor i denne taksonomien? Begrunn svaret.`,
          answer: String.raw`Flynns taksonomi klassifiserer datamaskiner etter om de har én eller flere instruksjonsstrømmer, og én eller flere datastrømmer.

| | Én datastrøm | Flere datastrømmer |
|---|---|---|
| Én instruksjonsstrøm | SISD | SIMD |
| Flere instruksjonsstrømmer | MISD | MIMD |

En grafikkprosessor klassifiseres ofte som SIMD fordi én instruksjonsstrøm utfører samme operasjon på flere datastrømmer parallelt.`,
          explain: String.raw`Sensor gir også uttelling for andre faglig godt begrunnede klassifiseringer.`,
        },
        {
          id: '5.2',
          points: 5,
          topic: '7',
          kind: 'forklar',
          q: String.raw`Nevn en sentral utfordring som oppstår i flerkjerneprosessorer og forklar kort hvordan den løses.`,
          answer: String.raw`Et fullgodt svar forklarer én utfordring og hvordan den løses. Eksempler fra sensorveiledningen:

- **Synkronisering:** Samtidige oppdateringer av delt tilstand kan kollidere. Atomiske primitiver som test-and-set kan brukes til å implementere låser som beskytter kritiske seksjoner.
- **Hurtigbufferkoherens:** Flere kjerner kan ha lokale kopier av samme minneblokk. En koherensprotokoll koordinerer kopiene, for eksempel ved å ugyldiggjøre andre kopier når én kjerne får skriverett til blokka.
- **Minnekonsistens:** Kjernene kan observere lese- og skriveoperasjoner i ulike rekkefølger. En minnekonsistensmodell angir lovlige rekkefølger. Synkronisering og minnebarrierer kan sikre en rekkefølge der programmet trenger det.`,
          explain: String.raw`Sensor godtar alle faglig velbegrunnede forslag.`,
        },
        {
          id: '5.3',
          points: 5,
          topic: '7',
          kind: 'forklar',
          q: String.raw`Hva er en heterogen datamaskin? Hvorfor er dagens datamaskiner heterogene?`,
          answer: String.raw`En heterogen datamaskin kombinerer prosesseringselementer med ulike egenskaper, for eksempel generelle CPU-er, GPU-er og domenespesifikke akseleratorer. Etter hvert som produksjonsteknologidrevne ytelsesforbedringer for CPU-er har bremset, kan spesialisert maskinvare gi bedre ytelse og effektivitet for vanlige oppgaver. CPU-en håndterer den generelle delen, mens akseleratorene gjør arbeidet de er bygd for, som grafikk på GPU-en.`,
          explain: String.raw`Sensor gir uttelling for alle faglig godt begrunnede svar.`,
        },
        {
          id: '5.4',
          points: 5,
          topic: '7',
          kind: 'forklar',
          q: String.raw`Forklar to strategier som brukes til å oppnå høy effektivitet i domenespesifikke akseleratorer (DSA-er).`,
          answer: String.raw`Forklar to strategier. Sensorveiledningen gir disse eksemplene:

- Tilpass minnesystemet til datatilgangen i domenet, for eksempel med lokale buffere som gjenbruker data og sparer eksterne minneaksesser.
- Forenkle instruksjonsbehandlingen og bruk de frigjorte ressursene på flere ALU-er eller mer lokalt minne.
- Tilpass arkitekturen til parallelliteten i domenet, slik at flere uavhengige operasjoner kan utføres samtidig.
- Bruk den bitbredden domenet krever. Smalere datatyper sparer lagringsplass, båndbredde og regnelogikk.
- Bruk domenespesifikke språk eller programmeringsmodeller som uttrykker operasjoner og parallellitet slik at kompilatoren kan utnytte akseleratoren.`,
          explain: String.raw`Andre faglig godt begrunnede strategier gir også uttelling.`,
        },
      ],
    },
  ],
}

export default exam

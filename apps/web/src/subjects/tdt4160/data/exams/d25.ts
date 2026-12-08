import type { Exam } from '../types'

const exam: Exam = {
  id: 'd25',
  title: 'Ordinær eksamen 2025',
  date: '2025-12-11',
  relevance: 1,
  about: '100 p: maskinkode, tallsvar og forklaring.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098874',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098875',
    attachment: 'https://ntnu.instructure.com/courses/24542/files/1245015',
  },
  sections: [
    {
      num: '1',
      title: 'Instruksjonssett',
      context: String.raw`I denne oppgaven gir vi 1 poeng for hvert riktige svar. Feil svar/ubesvart gir 0 poeng.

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

Tabellen oppgir funct7 = 0110000 for sub. Standard RISC-V (Reference Card) bruker 0100000. Bruk tabellen i oppgaven.

| Format | [31:25] | [24:20] | [19:15] | [14:12] | [11:7] | [6:0] |
|---|---|---|---|---|---|---|
| R | funct7 | rs2 | rs1 | funct3 | rd | opcode |
| I | imm[11:5] | imm[4:0] | rs1 | funct3 | rd | opcode |
| S | imm[11:5] | rs2 | rs1 | funct3 | imm[4:0] | opcode |

Registerfeltene er 5 bit. Et immediate-felt på 12 bit kodes i toerkomplement. Hvert heksadesimale siffer svarer til 4 bit.`,
      problems: [
        {
          id: '1.1',
          points: 6,
          topic: '2',
          kind: 'svar',
          q: String.raw`Angi maskinkode for instruksjonen slt x10, x15, x20:`,
          fields: [
            { label: 'opcode', answer: '0110011' },
            { label: 'rs1', answer: '01111' },
            { label: 'rs2', answer: '10100' },
            { label: 'rd', answer: '01010' },
            { label: 'func3', answer: '010' },
            { label: 'func7', answer: '0000000' },
          ],
          explain: String.raw`Bruk R-formatet. x10 er destinasjonen rd. x15 og x20 er henholdsvis rs1 og rs2. Kod registernumrene med fem bit hver og slå opp opcode, func3 og func7 for slt.

Sensor kontrollerer manuelt hvis Inspera avviser en riktig verdi på grunn av skrivemåten. Dette gjelder 1.1–1.3.`,
        },
        {
          id: '1.2',
          points: 5,
          topic: '2',
          kind: 'svar',
          q: String.raw`Angi maskinkode for instruksjonen andi x5, x4, 0x7fb:`,
          fields: [
            { label: 'opcode', answer: '0010011' },
            { label: 'rs1', answer: '00100' },
            { label: 'rd', answer: '00101' },
            { label: 'imm', answer: '011111111011' },
            { label: 'func3', answer: '111' },
          ],
          explain: String.raw`Bruk I-formatet. Kod x5 som rd og x4 som rs1. Slå opp opcode og func3 for andi. Oversett sifrene i rekkefølge: 7 gir 0111, f gir 1111 og b gir 1011. Det gir 12 bit til imm.`,
        },
        {
          id: '1.3',
          points: 5,
          topic: '2',
          kind: 'svar',
          q: String.raw`Angi maskinkode for instruksjonen sw x30, -16(x14):`,
          fields: [
            { label: 'opcode', answer: '0100011' },
            { label: 'rs1', answer: '01110' },
            { label: 'rs2', answer: '11110' },
            { label: 'imm', answer: '111111110000' },
            { label: 'func3', answer: '010' },
          ],
          explain: String.raw`1. Bruk S-formatet og slå opp opcode og func3 for sw. x14 er baseregisteret rs1, mens x30 er rs2, som inneholder verdien som skal lagres.
2. Skriv 16 som 0000 0001 0000 med 12 bit. Inverter bitene og legg til 1: 1111 1110 1111 + 1 = 1111 1111 0000.
3. I instruksjonsordet går imm[11:5] til [31:25] og imm[4:0] til [11:7]. Oppgaven ber om hele immediate-verdien samlet.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Enkeltsykelprosessor',
      context: String.raw`PC adresserer instruksjonsminnet og går til to addere. Den ene beregner PC + 4, den andre PC + det fortegnsutvidede, bytebaserte avviket fra ImmGen. PC-multiplekserens utgang går tilbake til PC.

Instruksjonsminnet leverer instruksjonen på 32 bit. Bit [19:15] velger rs1, [24:20] velger rs2 og [11:7] velger rd i registerfila. Hele instruksjonen [31:0] går til ImmGen, som plukker ut og fortegnsutvider immediate-feltet. For S-format settes det sammen av [31:25] og [11:7]. Bit 30 og [14:12] går sammen med ALUOp til ALU control.

Registerfilas første leseutgang går direkte til øverste ALU-inngang. Den andre går både til ALUSrc-multiplekseren og til dataminnets skriveinngang. ALU-resultatet går til dataminnets adresseinngang og til MemtoReg-multiplekseren. ALU-en har også en 1-bits Zero-utgang. MemtoReg-multiplekseren fører den valgte verdien tilbake til registerfilas skriveinngang.

| Kontrollsignal | Bredde | Virkning |
|---|---|---|
| PCSrc | 1 bit | 0 velger PC + 4, 1 velger hoppmålet |
| RegWrite | 1 bit | 1 skriver til rd |
| ALUSrc | 1 bit | 0 velger andre leseutgang, 1 velger ImmGen |
| MemWrite | 1 bit | 1 skriver til dataminnet |
| MemRead | 1 bit | 1 leser fra dataminnet |
| MemtoReg | 1 bit | 0 velger ALU-resultatet, 1 velger data lest fra minnet |
| ALUOp | 2 bit | Inngang til ALU control, som velger operasjon med et 4-bits ALU-kontrollord i standardmodellen |

Du må bruke «don’t care» (X) når du kan. I oppgavene som er automatisk rettet, gir vi 0,5 poeng for riktige svar og -0,25 poeng for feil svar. Ubesvarte oppgaver gir 0 poeng.`,
      problems: [
        {
          id: '2.1',
          points: 3,
          topic: '3',
          kind: 'svar',
          q: String.raw`Prosessoren skal utføre instruksjonen slt. Hvilke verdier skal kontrollsignalene under ha?`,
          fields: [
            { label: 'RegWrite', answer: '1' },
            { label: 'ALUSrc', answer: '0' },
            { label: 'PCSrc', answer: '0' },
            { label: 'MemWrite', answer: '0' },
            { label: 'MemRead', answer: '0' },
            { label: 'MemtoReg', answer: '0' },
          ],
          explain: String.raw`Velg begge registeroperandene, skriv ALU-resultatet til rd, deaktiver dataminnet og velg PC + 4.

Sensor korrigerer eventuelle minuspoeng Inspera har gitt for ubesvarte felt. Dette gjelder også senere oppgaver med minuspoeng.`,
        },
        {
          id: '2.2',
          follows: '2.1',
          points: 5,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan kontrollsignalene du oppga i oppgave 2.1 gjør at slt-instruksjonen utføres korrekt.`,
          answer: String.raw`1. slt er en R-type instruksjon. ALUSrc = 0 velger rs2 som andre operand, mens første operand kommer fra rs1. ALU-en gir 1 når rs1-verdien er mindre enn rs2-verdien ved sammenligning med fortegn, ellers 0.
2. MemRead = 0 og MemWrite = 0 deaktiverer dataminnet. MemtoReg = 0 velger ALU-resultatet, og RegWrite = 1 skriver det i rd.
3. PCSrc = 0 velger PC + 4.`,
          explain: String.raw`Sensor vurderer kontrollsignalene og forklaringen hver for seg. En riktig fremgangsmåte kan gi full uttelling her selv om verdiene i 2.1 er feil. Dette gjelder også senere svar- og forklaringspar.`,
        },
        {
          id: '2.3',
          points: 3,
          topic: '3',
          kind: 'svar',
          q: String.raw`Prosessoren skal utføre instruksjonen sb. Hvilke verdier skal kontrollsignalene under ha?`,
          fields: [
            { label: 'RegWrite', answer: '0' },
            { label: 'ALUSrc', answer: '1' },
            { label: 'PCSrc', answer: '0' },
            { label: 'MemWrite', answer: '1' },
            { label: 'MemRead', answer: '0' },
            { label: 'MemtoReg', answer: 'X' },
          ],
          explain: String.raw`ALU-en trenger rs1 og immediate for å beregne adressen. Dataminnet skrives med data fra rs2. Registerskriving er slått av, så valget av tilbakeskrivingsverdi er X. Neste PC er PC + 4.`,
        },
        {
          id: '2.4',
          follows: '2.3',
          points: 5,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan kontrollsignalene du oppga i oppgave 2.3 gjør at sb-instruksjonen utføres korrekt.`,
          answer: String.raw`1. sb er en S-type instruksjon. Med ALUSrc = 1 adderer ALU-en verdien i rs1 og det fortegnsutvidede immediate-feltet for å finne adressen.
2. MemWrite = 1 aktiverer skriving av den laveste byten i rs2 til adressen. MemRead = 0 deaktiverer lesing.
3. RegWrite = 0 deaktiverer registerskriving, så MemtoReg = X.
4. PCSrc = 0 velger PC + 4.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Aritmetisk-logisk enhet',
      context: String.raw`Den 32-bits ALU-en består av 32 ettbits ALU-er, ALU0 til ALU31. ALU i får bit i fra a og b. CarryOut går til CarryIn på neste trinn. Bnegate (1 bit) går både til Binvert på alle trinnene og til CarryIn på ALU0. Ainvert (1 bit) og Operation (2 bit) sendes til alle trinnene.

I hver ettbits ALU velger Ainvert og Binvert (1 bit hver) hver sin multiplekser: 0 slipper operandbiten gjennom, 1 velger den inverterte biten. De valgte bitene går til en AND-port, en OR-port og en fulladder med den innkommende mente-biten. Operation velger resultatet.

| Operation | Inngang | Resultatbit |
|---|---|---|
| 00 | 0 | AND |
| 01 | 1 | OR |
| 10 | 2 | Summen fra fulladderen |
| 11 | 3 | Less |

Less er 0 på alle trinn unntatt ALU0, som får Set fra ALU31. ALU31 har også logikk for Overflow (overflyt). En NOR av alle Result-bitene gir Zero.`,
      problems: [
        {
          id: '3.1',
          points: 3,
          topic: '3',
          kind: 'svar',
          q: String.raw`ALUen skal utføre operasjonen a - b. Angi korrekte kontrollsignaler.

Angi signalverdier i binær med rett antall bit. Vi gir 1 poeng for riktige svar og -0,25 poeng for feil svar. Ubesvarte oppgaver gir 0 poeng.`,
          fields: [
            { label: 'Bnegate', answer: '1' },
            { label: 'Ainvert', answer: '0' },
            { label: 'Operation', answer: '10' },
          ],
          explain: String.raw`Velg a uendret og b invertert, sett første mente-bit til 1 og velg summen fra fulladderen.`,
        },
        {
          id: '3.2',
          follows: '3.1',
          points: 4,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan kontrollsignalene du har oppgitt i oppgave 3.1 fører til at operasjonen a - b utføres.`,
          answer: String.raw`1. Ainvert = 0 beholder a uendret.
2. Bnegate = 1 inverterer alle bitene i b og setter CarryIn på ALU0 til 1. Det gir toerkomplementet $-b = \overline b + 1$.
3. Operation = 10 velger summen fra fulladderne. Resultatet er $a + \overline b + 1 = a - b$.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Multiplikator',
      context: String.raw`Multiplikatoren har et 8-bits Multiplicand-register som kan skiftes til venstre, et 4-bits Multiplier-register som kan skiftes til høyre, et 8-bits Product-register og en 8-bits ALU. ALU-en leser Multiplicand og Product og kan skrive resultatet til Product. Kontrollenheten tester den minst signifikante biten i Multiplier, styrer ALU-operasjonen og har ettbitssignalene Shift left, Shift right og Write. Hver iterasjon tester biten før skift: ved 1 skriver den summen til Product, deretter skifter den Multiplicand én plass til venstre og Multiplier én plass til høyre.

Startverdier for 4.1:

${'```'}
Multiplicand = 0000 1010
Multiplier   =      1001
Product      = 0000 0000
${'```'}`,
      problems: [
        {
          id: '4.1',
          points: 4,
          topic: '3',
          kind: 'svar',
          q: String.raw`Multiplikatoren skal gange de binære tallene 1010 og 1001 med hverandre, altså utføre operasjonen 1010 × 1001. Angi verdien som Product-registeret inneholder etter hver iterasjon.

Angi registerverdiene i binær med rett antall bit. Vi gir 1 poeng for hvert riktige svar. Feil svar/ubesvart gir 0 poeng.`,
          fields: [
            { row: 'Iterasjon 1', label: 'Product', answer: '00001010' },
            { row: 'Iterasjon 2', label: 'Product', answer: '00001010' },
            { row: 'Iterasjon 3', label: 'Product', answer: '00001010' },
            { row: 'Iterasjon 4', label: 'Product', answer: '01011010' },
          ],
          explain: String.raw`Test Multiplier fra minst til mest signifikante bit. Bare første og fjerde bit er 1, så bare iterasjon 1 og 4 legger til et delprodukt. Sensor godtar at faktorene er byttet om hvis det er den eneste feilen.`,
        },
        {
          id: '4.2',
          follows: '4.1',
          points: 4,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 4.1.`,
          answer: String.raw`1. Product starter på 0000 0000. Første testbit er 1, så vi legger til 0000 1010.
2. Neste to testbit er 0, så summen blir stående på 0000 1010 gjennom iterasjon 2 og 3.
3. Fjerde testbit er 1. Multiplikanden er nå skiftet tre plasser til venstre, til 0101 0000. Legg dette til 0000 1010 for å få 0101 1010, altså $64 + 16 + 8 + 2 = 90$.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Flyttall',
      context: String.raw`Flyttallet har 32 bit i dette formatet:

| Felt | Posisjoner | Bredde |
|---|---|---|
| s (fortegn) | [31] | 1 bit |
| exponent | [30:23] | 8 bit |
| fraction | [22:0] | 23 bit |

$$(-1)^s \cdot (1 + \mathrm{fraction}) \cdot 2^{\mathrm{exponent}-127}$$

Exponent leses som et heltall uten fortegn. Fraction er et binært brøktall der bit 22 har vekt $2^{-1}$, bit 21 har vekt $2^{-2}$, og så videre.`,
      problems: [
        {
          id: '5.1',
          points: 2,
          topic: '3',
          kind: 'svar',
          q: String.raw`Hvilket desimaltall representerer flyttallet 0x40980000? Feil svar/ubesvart gir 0 poeng.`,
          fields: [
            { label: 'Svar', answer: '4,75' },
          ],
          explain: String.raw`Fortegnet er positivt, eksponentfeltet er 129 og brøkdelen er 0,1875. Sett inn i formelen: $1 \cdot 1{,}1875 \cdot 2^{129-127}=4{,}75$.

Sensor sjekker skrivemåten og gir 2 poeng hvis riktig tall ble oppgitt i 5.2, siden Inspera kunne miste den registrerte verdien.`,
        },
        {
          id: '5.2',
          follows: '5.1',
          points: 6,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 5.1.`,
          answer: String.raw`1. Konverter hvert heksadesimale siffer til fire bit: 0100 0000 1001 1000 0000 0000 0000 0000.
2. Fortegnsbiten er 0, så fortegnsfaktoren er 1.
3. Eksponentfeltet er 10000001, altså $2^7 + 1 = 129$. Eksponentfaktoren er $2^{129-127} = 4$.
4. Brøkfeltet er 00110000000000000000000. De to ettallene gir $2^{-3} + 2^{-4} = 0{,}1875$. Den ledende implisitte eneren gir $1 + 0{,}1875$.
5. Produktet er $1 \cdot 1{,}1875 \cdot 4 = 4{,}75$.`,
          explain: String.raw`Sensor gir inntil 1 poeng for konverteringen, 1 for fortegnet, 2 for eksponenten og 2 for brøkdelen. Selve multiplikasjonen gir uttelling via tallsvar i 5.1.`,
        },
      ],
    },
    {
      num: '6',
      title: 'Samlebåndsprosessor',
      context: String.raw`### Prosessor og klokkesykel i 6.1–6.2

${'```'}
merkelapp:
    sw   x1, 0(x2)              # I1 i WB
    lw   x1, 4(x2)              # I2 i MEM
    addi x3, x2, 4              # I3 i EX
    beq  x4, x5, merkelapp      # I4 i ID
${'```'}

1. **IF:** PC adresserer instruksjonsminnet og går til PC + 4-adderen. PC og instruksjonen lagres i IF/ID.
2. **ID:** Instruksjonens [19:15] og [24:20] adresserer de to leseportene i registerfila, [31:0] går til ImmGen, og opcode [6:0] dekodes i Control. ID/EX får PC, registerverdiene, immediate, instruksjonens bit 30 og [14:12] til ALU control, og [11:7] som mulig rd.
3. **EX:** En adder beregner hoppmålet PC + det fortegnsutvidede, bytebaserte avviket. ALU-en får første registerverdi direkte og andre operand via ALUSrc-multiplekseren. ALU control dekoder ALUOp og instruksjonsbitene. EX/MEM får hoppmålet, Zero, ALU-resultatet, andre registerverdi og rd.
4. **MEM:** ALU-resultatet adresserer dataminnet, som får andre registerverdi som skrivedata. En AND-port kombinerer Branch og Zero til PCSrc. MEM/WB får leste data, ALU-resultatet og rd.
5. **WB:** MemtoReg-multiplekseren velger data til registerfila. MEM/WB leverer rd og RegWrite.

| Kontrollsignal | Bredde | Bruk |
|---|---|---|
| ALUOp (EX) | 2 bit | Til ALU control, som gir et 4-bits operasjonsvalg i standardmodellen |
| ALUSrc (EX) | 1 bit | 0 velger andre registerverdi, 1 velger immediate |
| Branch (M) | 1 bit | Aktiverer betinget hopp sammen med 1-bits Zero |
| MemRead (M) | 1 bit | 1 leser fra dataminnet |
| MemWrite (M) | 1 bit | 1 skriver til dataminnet |
| PCSrc (fra MEM) | 1 bit | 0 velger PC + 4, 1 velger hoppmålet fra EX/MEM |
| RegWrite (WB) | 1 bit | 1 skriver til rd |
| MemtoReg (WB) | 1 bit | 0 velger ALU-resultatet, 1 velger data lest fra minnet |

Control legger EX (3 bit), M (3 bit) og WB (2 bit) i ID/EX. EX/MEM fører M og WB videre, og MEM/WB fører WB videre.

### Prosessor og klokkesykel i 6.3

${'```'}
add x5, x1, x2    # I1 i WB
add x6, x5, x2    # I2 i MEM
add x7, x5, x6    # I3 i EX
add x8, x7, x2    # I4 i ID
${'```'}

Den forenklede figuren viser PC, instruksjonsminne, registerfil, kontrollenhet, ALU, dataminne og de samme fire samlebåndsregistrene. IF/ID gir rs1 [19:15] og rs2 [24:20] til lesing og farekontroll, opcode [6:0] til Control, og rd [11:7] føres via ID/EX, EX/MEM og MEM/WB til registerfila. ID/EX beholder også kildeadressene. EX/MEM leverer ALU-resultatet til dataminnets adresseinngang og til videresending. Leste data og ALU-resultatet lagres i MEM/WB. Tilbakeskrivingsmultiplekseren bruker WB-gruppens MemtoReg, med 0 for ALU-resultatet og 1 for minnedata. RegWrite (1 bit) i WB-gruppen styrer registerskriving.

Videresendingsenheten får ID/EX.rs1, ID/EX.rs2, EX/MEM.rd, MEM/WB.rd og RegWrite fra både EX/MEM og MEM/WB. ForwardA og ForwardB (2 bit hver) styrer hver sin 3-til-1-multiplekser foran ALU-en. Figuren nummererer ikke inngangene. Med standardkodingen betyr 00 (0) registerverdien fra ID/EX, 01 (1) tilbakeskrivingsverdien fra MEM/WB og 10 (2) ALU-resultatet fra EX/MEM. Utgangen fra den nederste multiplekseren kan også føres videre som skrivedata for dataminnet.

Faredeteksjonsenheten i ID får IF/ID.rs1, IF/ID.rs2, ID/EX.rd og ID/EX.MemRead (1 bit). Den styrer PCWrite og IF/IDWrite (1 bit hver, 1 tillater oppdatering). Den styrer også et 1-bits valg til multiplekseren foran ID/EX, der inngangene er kontrollordet fra Control og et kontrollord med bare nuller. Med 0 for normal drift og 1 for stans velger 0 kontrollordet og 1 nullene. EX-, M- og WB-gruppene går videre som beskrevet over. ALUOp-, ALUSrc- og hoppbanen er utelatt fra denne figuren.`,
      problems: [
        {
          id: '6.1',
          points: 5,
          topic: '5',
          kind: 'svar',
          q: String.raw`Figuren over viser en spesifikk klokkesykel i utføringen av et program på en samlebåndsprosessor. Hva er verdiene til følgende kontrollsignaler i denne klokkesykelen?

Du må bruke «don’t care» (X) når du kan. Vi gir 0,5 poeng for riktige svar og -0,25 poeng for feil svar. Ubesvarte oppgaver gir 0 poeng.`,
          fields: [
            { row: 'ID/EX', label: 'ALUSrc', answer: '1' },
            { row: 'ID/EX', label: 'MemWrite', answer: '0' },
            { row: 'ID/EX', label: 'MemRead', answer: '0' },
            { row: 'ID/EX', label: 'RegWrite', answer: '1' },
            { row: 'EX/MEM', label: 'MemWrite', answer: '0' },
            { row: 'EX/MEM', label: 'MemRead', answer: '1' },
            { row: 'EX/MEM', label: 'RegWrite', answer: '1' },
            { row: 'EX/MEM', label: 'MemtoReg', answer: '1' },
            { row: 'MEM/WB', label: 'RegWrite', answer: '0' },
            { row: 'MEM/WB', label: 'MemtoReg', answer: 'X' },
          ],
          explain: String.raw`Les signalene fra instruksjonen som står rett etter hvert samlebåndsregister: addi etter ID/EX, lw etter EX/MEM og sw etter MEM/WB. Signaler for senere steg følger instruksjonen.

Sensor kan gi inntil 3 poeng hvis kandidaten bommer med én klokkesykel, så lenge forklaringen i 6.2 klart viser riktig forståelse.`,
        },
        {
          id: '6.2',
          points: 6,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Hvordan sørger kontrollsignalene for at programmet i oppgave 6.1 utføres korrekt? Forklaringen skal dekke alle kontrollsignaler unntatt ALUOp for instruksjonene I1, I2, og I3.`,
          answer: String.raw`1. I1 (sw) er i WB. RegWrite = 0, så MemtoReg = X.
2. I2 (lw) er i MEM. MemRead = 1 leser ordet på ALU-adressen. MemWrite = 0 og Branch = 0. RegWrite = 1 og MemtoReg = 1 følger instruksjonen inn i WB, der ordet skrives til x1.
3. I3 (addi) er i EX. ALUSrc = 1 gir immediate 4 som andre operand, så ALU-en regner ut x2 + 4. Branch = 0, MemRead = 0 og MemWrite = 0 følger instruksjonen til MEM. RegWrite = 1 og MemtoReg = 0 følger den til WB, der ALU-resultatet skrives til x3.`,
          explain: String.raw`Hvis kandidaten beskriver alle klokkesyklene, vurderer sensor signalene som gjelder klokkesykelen i figuren.`,
        },
        {
          id: '6.3',
          points: 5,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Figuren over viser en ny klokkesykel for et annet program på en annen prosessor. Hvordan sørger prosessoren for at instruksjon I3 utføres korrekt?`,
          answer: String.raw`1. I3 er i EX og har foreldede verdier for begge kildeoperandene, x5 og x6, fra registerfila.
2. Videresendingsenheten sammenligner I3s kilderegistre med destinasjonsregistrene til instruksjonene i MEM og WB.
3. I1 i WB skriver x5. ForwardA velger I1s tilbakeskrivingsverdi fra MEM/WB til øverste ALU-inngang.
4. I2 i MEM skriver x6. ForwardB velger I2s ALU-resultat fra EX/MEM til nederste ALU-inngang. Dermed summerer I3 de to oppdaterte verdiene i EX.`,
        },
      ],
    },
    {
      num: '7',
      title: 'Hurtigbuffer og virtuelt minne',
      context: String.raw`Latens og bomrate for systemet i oppgave 7.3 og 7.4:

| Enhet | Latens (klokkesykler) | Bomrate |
|---|---|---|
| Nivå 1 hurtigbuffer | 3 | 15 % |
| Nivå 2 hurtigbuffer | 10 | 30 % |
| Minnet | 75 | — |`,
      problems: [
        {
          id: '7.1',
          points: 3,
          topic: '6',
          kind: 'svar',
          q: String.raw`Anta et 2-veis settassosiativt hurtigbuffer med en kapasitet på 256 KiB og en blokkstørrelse på 128 byte. Minneadressene er 32 bit lange, og minnet er byte-adresserbart. Hvilke bit i adressen brukes til offset, indeks, og tag?

Bitposisjonen til den minst signifikante biten er 0. Vi gir 0,5 poeng for rett svar og 0 poeng for feil svar/ubesvart.`,
          fields: [
            { row: 'Offset', label: 'Minst signifikante bit', answer: '0' },
            { row: 'Offset', label: 'Mest signifikante bit', answer: '6' },
            { row: 'Indeks', label: 'Minst signifikante bit', answer: '7' },
            { row: 'Indeks', label: 'Mest signifikante bit', answer: '16' },
            { row: 'Tag', label: 'Minst signifikante bit', answer: '17' },
            { row: 'Tag', label: 'Mest signifikante bit', answer: '31' },
          ],
          explain: String.raw`En blokk på 128 byte trenger 7 offsetbit. De 2048 blokkene fordeles på 1024 sett, som krever 10 indeksbit. De 15 øverste bitene blir tag.

Sensor ga 2 poeng ved ombyttet MSB og LSB i svarfeltene dersom adresseformatet var riktig beskrevet i 7.2.`,
        },
        {
          id: '7.2',
          follows: '7.1',
          points: 6,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Forklar hvordan du kom frem til adresseformatet i oppgave 7.1.`,
          answer: String.raw`1. $128 = 2^7$, så offset trenger 7 bit for å velge en byte i blokka. Det er bit 0–6.
2. $256 \cdot 2^{10}/128 = 2048$ blokker. Med to blokker per sett blir det $2048/2 = 1024 = 2^{10}$ sett. Bruk de 10 neste bitene, 7–16, som indeks. Da går påfølgende blokker til påfølgende sett.
3. Tag skiller mellom minneblokker som har samme indeks. Bruk de resterende 15 bitene, 17–31.`,
        },
        {
          id: '7.3',
          points: 2,
          topic: '6',
          kind: 'svar',
          q: String.raw`Hva blir gjennomsnittlig minneaksesstid for systemet beskrevet i tabellen over?`,
          fields: [
            { label: 'AMAT (klokkesykler)', answer: '7,875' },
          ],
          explain: String.raw`Alle aksesser betaler 3 sykler. Andelen 0,15 betaler i tillegg 10 sykler, og andelen $0{,}15 \cdot 0{,}30$ betaler også 75 sykler. Summen er $3 + 0{,}15(10 + 0{,}30 \cdot 75) = 7{,}875$.

Sensor gir full uttelling hvis tallet er rett i 7.4, også når Inspera avviser skrivemåten i 7.3.`,
        },
        {
          id: '7.4',
          follows: '7.3',
          points: 4,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Forklar hvordan du kom frem til svaret i oppgave 7.3.`,
          answer: String.raw`1. 85 % treffer i nivå 1 og bruker 3 klokkesykler.
2. $0{,}15 \cdot 0{,}70 = 0{,}105$ av alle forespørsler treffer i nivå 2 og bruker $3 + 10 = 13$ sykler.
3. $0{,}15 \cdot 0{,}30 = 0{,}045$ må helt til minnet og bruker $3 + 10 + 75 = 88$ sykler.
4. Det vektede snittet er $0{,}85 \cdot 3 + 0{,}105 \cdot 13 + 0{,}045 \cdot 88 = 7{,}875$ klokkesykler.`,
        },
        {
          id: '7.5',
          points: 4,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Hva gjør en «Translation Lookaside Buffer (TLB)», og hvorfor er den viktig i datamaskiner som støtter virtuelt minne?`,
          answer: String.raw`En TLB er en liten hurtigbuffer nær prosessoren som lagrer oversettelser fra virtuelle til fysiske sidenumre. Programmet bruker virtuelle adresser, mens minnet adresseres fysisk. Ved treff i TLB kan prosessoren bruke den bufrede oversettelsen og unngå et dyrt oppslag i sidetabellen ved hver minneaksess.`,
        },
      ],
    },
    {
      num: '8',
      title: 'Prosessorer med høyere ytelse og parallelle datamaskiner',
      problems: [
        {
          id: '8.1',
          points: 4,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Hva gjør «register renaming» og hvorfor brukes denne teknikken i prosessorer med høy ytelse?`,
          answer: String.raw`1. Registeromdøping tilordner et nytt fysisk destinasjonsregister til hver instruksjon som skriver et arkitekturregister. Prosessoren trenger flere fysiske registre enn arkitekturregistre.
2. En tidligere leser beholder sin tilordning, og to skriv til samme arkitekturregister får hver sin fysiske destinasjon. Dette fjerner WAR- og WAW-farer.
3. RAW-avhengigheter består. En instruksjon som bruker resultatet fra en annen, må fortsatt få den produserte verdien. De senere stegene kan konsentrere seg om disse ekte dataavhengighetene.`,
          explain: String.raw`Sensor gir inntil 2 poeng for hvordan teknikken virker og inntil 2 for en faglig begrunnelse for hvorfor den brukes.`,
        },
        {
          id: '8.2',
          points: 6,
          topic: '7',
          kind: 'forklar',
          q: String.raw`Hva er den viktigste forskjellen på en SISD- og en SIMD-maskin? Nevn en fordel og en utfordring med SIMD-maskiner.`,
          answer: String.raw`- **Forskjell:** SISD (Single Instruction Single Data) utfører én operasjon på ett dataelement. SIMD (Single Instruction Multiple Data) utfører samme operasjon på flere dataelementer.
- **Fordel:** Kostnaden ved instruksjonshenting og dekoding fordeles på flere dataelementer.
- **Utfordring:** Ved en betinget forgreining kan ulike elementer trenge ulike operasjoner. Hvis de to første av fire elementer skal økes med 1 og de to siste skal minskes med 1, må SIMD-maskinen typisk kjøre én operasjon om gangen og maskere elementene som ikke skal endres.`,
          explain: String.raw`Sensor godtar alle faglig begrunnede svar. Hvert av de tre momentene gir inntil 2 poeng.`,
        },
      ],
    },
  ],
}

export default exam

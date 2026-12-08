import type { Exam } from '../types'

const exam: Exam = {
  id: 'd24',
  title: 'Ordinær eksamen 2024',
  date: '2024-12-11',
  relevance: 1,
  about: '100 p, fem oppgaver.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098879',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098880',
    attachment: 'https://ntnu.instructure.com/courses/24542/files/1098883',
  },
  sections: [
    {
      num: '1',
      title: 'Instruksjonssett',
      context: String.raw`Bitfeltene i de to RISC-V-formatene er vist fra mest til minst signifikant bit.

| Format | Bit 31–25 | Bit 24–20 | Bit 19–15 | Bit 14–12 | Bit 11–7 | Bit 6–0 |
|---|---|---|---|---|---|---|
| R | funct7 (7 bit) | rs2 (5 bit) | rs1 (5 bit) | funct3 (3 bit) | rd (5 bit) | opcode (7 bit) |
| I | immediate[11:5] | immediate[4:0] | rs1 (5 bit) | funct3 (3 bit) | rd (5 bit) | opcode (7 bit) |

I-formatets immediate er ett sammenhengende felt på 12 bit (31–20).`,
      problems: [
        {
          id: '1.1',
          points: 6,
          topic: '2',
          kind: 'forklar',
          q: String.raw`Figuren over angir strukturen til instruksjonsformatene R og I i RISC-V.

Hvilken informasjon gir hvert av de ulike feltene til datamaskinen?`,
          answer: String.raw`
- **opcode** gir operasjonskoden.
- **funct3 og funct7** angir sammen med opcode hvilken operasjon som skal utføres.
- **rs1** angir registeret med første kildeoperand.
- **rs2** angir registeret med andre kildeoperand.
- **rd** angir destinasjonsregisteret.
- **immediate** er en konstant som er kodet i instruksjonen, for eksempel tallet addi legger til registerverdien.`,
          explain: String.raw`Sensor gir ett poeng per riktig feltforklaring, med funct3 og funct7 som ett punkt.`,
        },
        {
          id: '1.2',
          points: 9,
          topic: '2',
          kind: 'svar',
          q: String.raw`Hva blir feltverdiene under i binær for instruksjonene add x1, x2, x3, addi x5, x4, -5 og lw x7, 8(x6)? (3p per instruksjon)`,
          fields: [
            { row: 'add x1, x2, x3', label: 'rs1', answer: '00010' },
            { row: 'add x1, x2, x3', label: 'rs2', answer: '00011' },
            { row: 'add x1, x2, x3', label: 'rd', answer: '00001' },
            { row: 'addi x5, x4, -5', label: 'rs1', answer: '00100' },
            { row: 'addi x5, x4, -5', label: 'rd', answer: '00101' },
            { row: 'addi x5, x4, -5', label: 'immediate', answer: '111111111011' },
            { row: 'lw x7, 8(x6)', label: 'rs1', answer: '00110' },
            { row: 'lw x7, 8(x6)', label: 'rd', answer: '00111' },
            { row: 'lw x7, 8(x6)', label: 'immediate', answer: '000000001000' },
          ],
          explain: String.raw`
1. Bruk registernumrene som 5-bits binærtall. I add er x2 og x3 kilder og x1 mål. I addi er x4 kilde og x5 mål. I lw er x6 kilden til grunnadressen og x7 mål.
2. For −5 skriver du først 5 med 12 bit (0000 0000 0101), inverterer bitene (1111 1111 1010) og legger til én. For +8 fyller du på nuller foran 1000 til feltet er 12 bit.

Sensor gir ett poeng per riktig felt med riktig bitbredde og sjekker mellomrom manuelt. Korrekte symbolske svar kan gi 4 av 9 poeng. En ellers konsekvent koding basert på den feilaktige antakelsen x1 = 00000 kan gi 7 av 9 poeng.`,
        },
        {
          id: '1.3',
          points: 2,
          topic: '2',
          kind: 'svar',
          q: String.raw`Hvordan regner lw x7, 8(x6) ut adressen som skal lastes fra minnet?`,
          answer: String.raw`Den tar verdien i x6 og legger til 8.`,
          explain: String.raw`Les grunnadressen fra x6, fortegnsutvid den kodede konstanten 8 og summer dem. Avstanden er 8 byte. Oppgavesettet ga her også plass til en valgfri forklaring av svarene i 1.2.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Enkeltsykelprosessor',
      context: String.raw`PC adresserer instruksjonsminnet og går til to adderere. Den ene regner ut PC + 4, den andre PC + konstanten fra Imm Gen. Resultatene går til henholdsvis inngang 0 og 1 på PC-muksen, som skriver neste adresse tilbake til PC.

Instruksjonsminnets 32-bits utgang går til registerfila med bit [19:15] som første leseregister (rs1), [24:20] som andre leseregister (rs2) og [11:7] som skriveregister (rd). Imm Gen mottar [31:0] og setter sammen og fortegnsutvider konstanten etter instruksjonsformatet. I-formatet bruker [31:20], S-formatet bruker [31:25] og [11:7], og B-formatet setter sammen imm[12, 11, 10:5, 4:1, 0] fra instruksjonsbit [31, 7, 30:25, 11:8] med en implisitt null som bit 0. Kontrollsignalene avhenger av opcode i [6:0]. ALU control mottar bit [30] (fra funct7) og [14:12] (funct3) i tillegg til ALUOp.

Første lesedata fra registerfila går rett til ALU. Andre lesedata går både til ALU-muksen og til skrivdata på dataminnet. ALU-resultatet går til adresseinngangen på dataminnet og til tilbakeføringsmuksen. ALU gir også Zero (1 bit), som er 1 ved et resultat lik null. Oppgaven viser PCSrc som en egen styreinngang og lar logikken som setter den ved hopp inngå i deloppgaven.

| Kontrollsignal | Bit | Funksjon |
|---|---|---|
| PCSrc | 1 | PC-muks. 0 velger PC + 4, 1 velger hoppmålet |
| RegWrite | 1 | Aktiverer skriving til rd i registerfila |
| ALUSrc | 1 | ALUs andre operand. 0 velger rs2-verdien, 1 velger Imm Gen |
| ALUOp | 2 | Går til ALU control |
| MemWrite | 1 | Aktiverer skriving til dataminnet |
| MemRead | 1 | Aktiverer lesing fra dataminnet |
| MemtoReg | 1 | Tilbakeføringsmuks. 0 velger ALU-resultatet, 1 velger lesedata fra dataminnet |
| Utgang fra ALU control | 4 | Velger ALUs operasjon |

Utdrag fra sannhetstabellen til ALU control. X betyr at biten er uten betydning.

| Instruksjonstype | ALUOp | Operasjon | funct7 | funct3 | ALU-operasjon | ALU-kontroll |
|---|---|---|---|---|---|---|
| lw | 00 | load word | XXXXXXX | XXX | add | 0010 |
| sw | 00 | store word | XXXXXXX | XXX | add | 0010 |
| beq | 01 | branch if equal | XXXXXXX | XXX | subtract | 0110 |
| R-type | 10 | add | 0000000 | 000 | add | 0010 |
| R-type | 10 | sub | 0100000 | 000 | subtract | 0110 |
| R-type | 10 | and | 0000000 | 111 | AND | 0000 |
| R-type | 10 | or | 0000000 | 110 | OR | 0001 |`,
      problems: [
        {
          id: '2.1',
          points: 6,
          topic: '3',
          kind: 'svar',
          q: String.raw`Denne oppgaven omhandler enkeltsykelprosessoren vist i figuren over. Et utdrag fra sannhetstabellen til enheten «ALU control» er også oppgitt.

Enkeltsykelprosessoren utfører instruksjonen add x1, x2, x3. Hvilke verdier har kontrollsignalene? (3p)

Enkeltsykelprosessoren utfører instruksjonen sw x7, 8(x6). Hvilke verdier har kontrollsignalene? (3p)`,
          fields: [
            { row: 'add x1, x2, x3', label: 'RegWrite', answer: '1' },
            { row: 'add x1, x2, x3', label: 'ALUSrc', answer: '0' },
            { row: 'add x1, x2, x3', label: 'ALUOp', answer: '10' },
            { row: 'add x1, x2, x3', label: 'PCSrc', answer: '0' },
            { row: 'add x1, x2, x3', label: 'MemWrite', answer: '0' },
            { row: 'add x1, x2, x3', label: 'MemRead', answer: '0' },
            { row: 'add x1, x2, x3', label: 'MemtoReg', answer: '0' },
            { row: 'sw x7, 8(x6)', label: 'RegWrite', answer: '0' },
            { row: 'sw x7, 8(x6)', label: 'ALUSrc', answer: '1' },
            { row: 'sw x7, 8(x6)', label: 'ALUOp', answer: '00' },
            { row: 'sw x7, 8(x6)', label: 'PCSrc', answer: '0' },
            { row: 'sw x7, 8(x6)', label: 'MemWrite', answer: '1' },
            { row: 'sw x7, 8(x6)', label: 'MemRead', answer: '0' },
            { row: 'sw x7, 8(x6)', label: 'MemtoReg', answer: 'X' },
          ],
          explain: String.raw`
1. Add bruker to registerverdier og skriver ALU-resultatet tilbake. R-type og funksjonsbitene gir ALU-kontroll 0010. Dataminnet er inaktivt.
2. Sw legger konstanten til grunnadressen med samme ALU-operasjon (0010). Aktiver bare minneskriving. Med RegWrite = 0 er valget i tilbakeføringsmuksen uten betydning.
3. Begge fortsetter til PC + 4.

Sensor trekker ett poeng per feil i hver del, ned til null. Feil bruk av «don’t care» teller som feil. Andre symboler enn X godtas når betydningen er riktig. Signaler for sw vurderes i sammenheng med 2.2.`,
        },
        {
          id: '2.2',
          points: 6,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar rollen til registerfila («Registers»), ALU, og «Data Memory» når enkeltsykelprosessoren utfører instruksjonen sw x7, 8(x6). Gjør alle nødvendige antagelser.`,
          answer: String.raw`
1. **Registerfila** leser grunnadressen fra x6 på Read data 1 og ordet som skal lagres fra x7 på Read data 2.
2. **ALU** adderer verdien i x6 og 8. ALUSrc = 1 velger den fortegnsutvidede konstanten fra Imm Gen.
3. **Dataminnet** får ALU-resultatet som adresse og verdien fra x7 som skrivdata. MemWrite = 1 og MemRead = 0. Registerfila har RegWrite = 0.`,
          explain: String.raw`Sensor gir inntil to poeng per enhet og vurderer kontrollsignalene sammen med svarene på 2.1.`,
        },
        {
          id: '2.3',
          points: 8,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Forklar rollen til programtelleren («PC»), ALU, begge addererne, og «PCSrc» når enkeltsykelprosessoren utfører instruksjonen beq x4, x5, -16. Gjør alle nødvendige antagelser.`,
          answer: String.raw`
1. **PC** inneholder adressen til beq ved sykelstart. Ved sykelslutt oppdateres den med valgt adresse.
2. **ALU** sammenlikner verdiene ved subtraksjon. ALUSrc = 0 velger det andre registeret og ALUOp = 01 gir subtraksjon. Zero blir 1 akkurat når x4 og x5 har samme verdi.
3. **Addererne** regner ut PC + 4 og PC − 16 parallelt. Her er −16 den ferdig dekodede byteforskyvningen fra adressen til beq.
4. **PCSrc** kan settes med en AND-port mellom det 1-bits kontrollsignalet Branch og det 1-bits ALU-signalet Zero. PC-muksen velger da PC − 16 ved likhet og PC + 4 ellers.`,
          explain: String.raw`Sensor gir inntil to poeng for hver av de fire delene. De to addererne vurderes samlet.`,
        },
        {
          id: '2.4',
          points: 7,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Vi ønsker å utvide enkeltsykelprosessoren med maskinvarestøtte for multiplikasjon. Beskriv kort hvordan du ville endret ALUen. Må du endre andre ting i arkitekturen? Begrunn svaret.`,
          answer: String.raw`Legg til en multiplikator i ALU. For hvert bit i multiplikatoren dannes et delprodukt ved å AND-e bitet med multiplikanden. Forskyv delproduktet etter bitposisjonen og summer delproduktene. En kombinatorisk implementasjon kan gjøre dette innen én klokkesykel. ALUens resultatmuks må kunne velge multiplikasjonsresultatet, og dekodingen og ALU-kontrollen må gjenkjenne den nye operasjonen.

To 32-bits operander kan gi et 64-bits produkt. Med 32-bits tilbakeføring kan separate instruksjoner som mul og mulh velge henholdsvis nedre og øvre halvdel av produktet. En iterativ multiplikator som forskyver og adderer over flere sykler krever at prosessoren holder igjen instruksjonen til resultatet er klart, for eksempel med flersykelstyring eller stans i et samlebånd.`,
          explain: String.raw`Forklar først hvordan maskinvaren danner og summerer delproduktene. Knytt deretter en nødvendig endring til for eksempel resultatbredden eller tidsbruken. Sensor gir inntil fire poeng for multiplikatoren og tre poeng for en godt begrunnet arkitekturendring. En kombinatorisk multiplikator må få plass i sykelperioden, som kan måtte forlenges.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Flersykelprosessor',
      context: String.raw`Prosessoren har ett felles instruksjons- og dataminne (Memory). MemData går både til instruksjonsregisteret og til Memory data register. Instruksjonsregisteret holdes av IRWrite. Memory data register har ingen skriveaktivering i figuren og latcher MemData hver sykel.

Fra instruksjonsregisteret går bit [19:15] og [24:20] til de to leseportene i registerfila, og [11:7] til skriveportens registeradresse. Leseportene går via A og B til ALUens operandmukser. B går også til Memory sin Write data. Hele instruksjonen [31:0] går til Imm Gen. Figuren viser [6:0] (opcode) og ALUOp til ALU control. ALU har Zero (1 bit) og et resultat som går både til PC og til ALUOut. Figuren tegner ikke en separat styreinngang til PC. For add forutsettes at PC oppdateres ved instruksjonshenting og holder verdien etterpå.

| Kontrollsignal | Bit | Funksjon |
|---|---|---|
| IorD | 1 | Minneadressemuks. 0 velger PC, 1 velger ALUOut |
| MemRead | 1 | Aktiverer lesing av fellesminnet |
| MemWrite | 1 | Aktiverer skriving til fellesminnet |
| IRWrite | 1 | Aktiverer skriving til instruksjonsregisteret |
| MemtoReg | 1 | Tilbakeføringsmuks. 0 velger ALUOut, 1 velger Memory data register |
| RegWrite | 1 | Aktiverer skriving til registerfila |
| ALUSrcA | 1 | Første ALU-operand. 0 velger PC, 1 velger A |
| ALUSrcB | 2 | Andre ALU-operand. 00 velger B, 01 velger konstanten 4, 10 velger Imm Gen |
| ALUOp | 2 | Går til ALU control. Oppgaven ber om å se bort fra verdien |

Det er ikke gitt numeriske startverdier for PC, x2, x4 eller MemData.`,
      problems: [
        {
          id: '3',
          points: 13,
          topic: '4',
          kind: 'forklar',
          q: String.raw`Denne oppgaven tar utgangspunkt i flersykelprosessoren vist over.

Nevn en fordel med en flersykelprosessor sammenliknet med en enkeltsykelprosessor. (3p)

Utføringen av en addisjonsinstruksjon vil ta 4 klokkesykler på denne arkitekturen, og vi er nå i den tredje klokkesykelen av instruksjonen add x1, x2, x4 sin utføring.

Oppgi verdiene til alle kontrollsignalene. (Du kan se bort fra signalet «ALUOp».) (5p)

Hvilke verdier er lagret i prosessorens interne registre ved slutten av klokkesykelen (altså i PC, «Instruction register», «Memory data register», A, B, og ALUOut)? (5p)`,
          answer: String.raw`**Fordel:** Lavere areal ved å bruke samme ALU i flere sykler, for eksempel først til PC + 4 og senere til addisjonen.

| Signal | Verdi i sykel 3 |
|---|---|
| IorD | X |
| MemRead | 0 |
| MemWrite | 0 |
| IRWrite | 0 |
| MemtoReg | X |
| RegWrite | 0 |
| ALUSrcA | 1 |
| ALUSrcB | 00 |

| Register | Verdi ved slutten av sykel 3 |
|---|---|
| PC | Adressen til add-instruksjonen + 4 |
| Instruction register | Den kodede instruksjonen add x1, x2, x4 |
| Memory data register | Det som ligger på MemData når minnet er inaktivt, for eksempel den sist leste verdien (instruksjonen) eller 0, avhengig av implementasjonen |
| A | Verdien i x2 |
| B | Verdien i x4 |
| ALUOut | Summen av verdiene i x2 og x4 |`,
          explain: String.raw`
1. Sykel 1 henter instruksjonen inn i instruksjonsregisteret og bruker ALU til PC + 4. Sykel 2 henter kildeoperandene til A og B.
2. I sykel 3 velger muxene A og B, og summen lagres i ALUOut. Hold minnet, instruksjonsregisteret og skriving i registerfila inaktive. IorD og MemtoReg kan ha vilkårlig verdi. MemRead må være 0, siden vi ikke skal gjøre en minneaksess. Resultatet skrives til x1 i sykel 4.
3. Memory data register oppdateres også når minnet er inaktivt. Verdien kan derfor ikke bestemmes uten en antakelse om MemData.

Sensor godtar velbegrunnede fordeler. Ved et ytelsesargument må både kortere sykelperiode og flere sykler per instruksjon tas med. For signaler og registerverdier trekker sensor ett poeng per feil i hver del, ned til null, og gir uttelling for konsistente svar for sykel 2 eller 4. Desimal 0 for ALUSrcB kan godtas. Et plausibelt svar for Memory data register kan få poeng uten en fullstendig antakelse.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Samlebåndsprosessor',
      context: String.raw`## Program med linjenumre

${'```'}
 1      addi x1, x0, 0
 2      addi x2, x0, 5
 3      addi x3, x0, 0
 4      lui x3, 0x10000
 5      addi x4, x0, 0
 6
 7  merkelapp:
 8      lw x7, 0(x3)
 9      add x4, x4, x7
10      addi x3, x3, 4
11      addi x1, x1, 1
12      ble x1, x2, merkelapp
${'```'}

x0 har den faste verdien 0. Pseudoinstruksjonen ble betyr «branch less than or equal». Den hopper til merkelappen hvis verdien i første register er mindre enn eller lik verdien i andre register.

## Samlebåndet i 4.2

- **IF:** PC adresserer instruksjonsminnet. En adderer beregner PC + 4. PCSrc styrer PC-muksen, der 0 velger PC + 4 og 1 velger hoppmålet fra EX/MEM. PC og instruksjonen går til IF/ID.
- **ID:** Instruksjonsbit [19:15] og [24:20] velger de to leseportene i registerfila. Bit [31:0] går til Imm Gen, [30, 14:12] videresendes til ALU control, og [11:7] er destinasjonsregisternummeret som går gjennom ID/EX, EX/MEM og MEM/WB. Registerfila får skriveadresse og skrivdata fra WB.
- **EX:** Første registerverdi går til ALU. ALUSrc velger andre operand med 0 for andre registerverdi og 1 for konstanten fra Imm Gen. Andre registerverdi går også videre som skrivdata til dataminnet. ALU control dekoder ALUOp og funksjonsbitene og gir et 4-bits operasjonsvalg. ALU gir resultat og Zero. En adderer beregner hoppmålet fra instruksjonens PC og konstanten.
- **MEM:** Dataminnet får ALU-resultatet som adresse. For beq gir en AND-port mellom Branch og Zero PCSrc. Både ALU-resultatet og lesedataene går videre til MEM/WB.
- **WB:** MemtoReg styrer tilbakeføringsmuksen, der 0 velger ALU-resultatet og 1 velger lesedata fra dataminnet. RegWrite aktiverer skriving til destinasjonsregisteret.

| Signal | Bit | Bruk |
|---|---|---|
| PCSrc | 1 | Valg av neste PC |
| ALUSrc | 1 | Valg av andre ALU-operand |
| ALUOp | 2 | Operasjonsklasse inn til ALU control |
| Branch | 1 | Mulig betinget hopp |
| Zero | 1 | ALU-resultatet er null |
| MemRead | 1 | Les dataminnet |
| MemWrite | 1 | Skriv dataminnet |
| MemtoReg | 1 | Valg av verdien som skrives tilbake |
| RegWrite | 1 | Skriv registerfila |

Figuren for 4.2 har ingen videresendings- eller faredeteksjonsenhet. Den viser en forenklet hoppdatasti. Oppgaven handler om datafarer i programmet.

## Utvidelsen i 4.3

Skissen viser fortsatt PC, instruksjonsminne, registerfil, ALU, dataminne og de fire samlebåndsregistrene. Kontrollenheten dekoder opcode [6:0] i ID. Kontrollordet går gjennom en muks til ID/EX. Ved å tolke det unavngitte 1-bits styresignalet som stans, velger 0 det vanlige kontrollordet på øverste inngang og 1 velger nullene på nederste inngang. EX-feltene (ALUSrc og ALUOp i grunnfiguren) brukes i EX. M-feltene (Branch, MemRead og MemWrite) går videre til EX/MEM. WB-feltene (RegWrite og MemtoReg) går via EX/MEM til MEM/WB. Skissen utelater detaljer for blant annet PC-oppdatering, konstantgenerator og ALU-kontroll fra grunnfiguren.

Faredeteksjonsenheten ser på IF/ID.RegisterRs1 [19:15], IF/ID.RegisterRs2 [24:20], destinasjonsregisteret [11:7] i ID/EX og ID/EX.MemRead (1 bit). Den styrer PCWrite og IF/IDWrite (1 bit hver) og valget mellom vanlig kontrollord og nuller. Nullene gir en boble når instruksjonen går inn i EX.

Videresendingsenheten sammenlikner kildefeltene rs1 og rs2 i ID/EX med rd-feltet i EX/MEM og MEM/WB (alle 5 bit) og sjekker disse stegenes RegWrite (1 bit hver). ForwardA og ForwardB (2 bit hver) styrer hver sin 3-veis operandmuks. Figuren merker ikke inngangene med tall. Tabellen bruker vanlig koding og angir hvor hver inngang er tegnet.

| Valg | Operandkilde | Muks A | Muks B |
|---|---|---|---|
| 00 | Verdi lest fra registerfila, via ID/EX | Øverst | Øverst |
| 01 | Tilbakeføringsverdi fra MEM/WB | I midten | Nederst |
| 10 | ALU-resultat fra EX/MEM | Nederst | I midten |

WB-muksen beholder valgene fra grunnfiguren. Den nederste operandmuksen leverer også verdien som kan gå videre som skrivdata til dataminnet.`,
      problems: [
        {
          id: '4.1',
          points: 9,
          topic: '5',
          kind: 'svar',
          q: String.raw`Denne oppgaven tar utgangspunkt i programmet over. Hvilke dataavhengigheter er det i programmet? Oppgi avhengighetene ved å referere til linjenumrene til instruksjonene.`,
          answer: String.raw`
| Register | Innad i det viste instruksjonsforløpet | Fra én iterasjon til den neste |
|---|---|---|
| x1 | 1 → 11, 11 → 12 | 11 → 11 |
| x2 | 2 → 12 | – |
| x3 | 4 → 8, 4 → 10 | 10 → 8, 10 → 10 |
| x4 | 5 → 9 | 9 → 9 |
| x7 | 8 → 9 | – |`,
          explain: String.raw`Finn siste skriver for hvert register instruksjonen leser. Gå gjennom første pass og deretter en runde til gjennom løkka. Da kommer x1, x3 og x4 fra den foregående iterasjonens oppdateringer. Linje 2 skriver x2 før løkka, og verdien brukes ved hvert hopp på linje 12.

Sensor gir inntil 6 poeng for avhengighetene uten å følge løkka tilbake og inntil 3 poeng for de fire avhengighetene mellom iterasjoner. Hver uriktige avhengighet kan gi ett poeng trekk. Sensorveiledningen godtok også 3 → 8 og 3 → 10 uten ekstra poeng. I RISC-V skriver lui hele x3, så det er linje 4 som leverer x3 i første iterasjon. Dataavhengighet er en egenskap ved programmet. Sensor trakk likevel ikke for bruk av forkortelsene RAW, WAW og WAR.`,
        },
        {
          id: '4.2',
          points: 3,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Programmet over kjøres nå uendret på arkitekturen over, men det gir feil svar. Gi ett konkret eksempel på en datafare i programmet som bidrar til dette.`,
          answer: String.raw`Instruksjonen lw på linje 8 trenger x3 fra lui på linje 4. Når lw er i EX, er lui i WB. Lw har allerede lest den gamle verdien av x3 i ID og kan dermed regne ut feil minneadresse.`,
          explain: String.raw`Sett IF for linje 4 til sykel 1. Da er linje 5 i IF i sykel 2 og linje 8 i IF i sykel 3. Linje 6 er tom og linje 7 er en merkelapp. Dermed leser lw x3 i ID i sykel 4, mens lui først skriver x3 i sykel 5. I EX i sykel 5 bruker lw registerverdien som ble lest inn i forrige sykel.

Sensor godtar alle velbegrunnede datafarer. Et annet eksempel er 8 → 9 over x7, der add leser x7 i ID før lw har skrevet den lastede verdien i WB.`,
        },
        {
          id: '4.3',
          points: 8,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Det er upraktisk at prosessoren regner feil, og vi forbedrer dermed arkitekturen gjennom å legge til videresendingsenheten («Forwarding unit») og faredeteksjonsenheten («Hazard detection unit») som vist i figuren over.

Finn én konkret datafare i eksempelprogrammet og forklar hvordan videresendingsenheten håndterer den. (4p)

Finn én konkret datafare i eksempelprogrammet som videresendingsenheten ikke kan håndtere alene, og forklar hvordan faredeteksjonsenheten håndterer den. (4p)`,
          answer: String.raw`
1. **Videresending alene, 11 → 12 (x1).** Når linje 12 er i EX, ligger resultatet fra addi på linje 11 i EX/MEM. Videresendingsenheten velger det resultatet til ALU-inngangen som trenger x1, og sammenlikningen kan utføres uten stans.
2. **Les-bruk-fare, 8 → 9 (x7).** Verdien fra lw er først klar ved slutten av MEM. Hold PC og IF/ID i ro og send kontrollnuller til ID/EX. Da får EX en boble mens linje 8 er i MEM. I neste sykel går linje 9 til EX og får x7 videresendt fra MEM/WB.`,
          explain: String.raw`For 11 → 12 viser fasiten til øvre ALU-muks når man leser ble med x1 som første operand. Ved ekspansjon til bge x2, x1, merkelapp er x1 andre operand og videresendes via den andre muksen. For 8 → 9 ser faredeteksjonen MemRead i ID/EX og treff mellom lw sitt rd og add sitt kildefelt. Den deaktiverer PCWrite og IF/IDWrite og styrer kontrollordmuksen til nuller i én sykel.

Sensor gir inntil to poeng for å identifisere hver fare og inntil to poeng for å forklare hvordan den håndteres. Andre velbegrunnede eksempler godtas.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Minnesystem',
      context: String.raw`Minnesystemet i 5.3 og 5.4 bruker hurtigbufferet fra 5.2 som nivå 1. For Program A gjelder følgende verdier.

| Nivå | Treffrate | Latens |
|---|---|---|
| L1 | 80 % | 1 klokkesykel |
| Foreslått L2 | 60 % | 10 klokkesykler |
| Hovedminne | – | 100 klokkesykler |`,
      problems: [
        {
          id: '5.1',
          points: 4,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Forklar de to typene lokalitet og gi et eksempel på hvorfor hver av dem oppstår.`,
          answer: String.raw`**Lokalitet i rom:** Når et program har brukt én adresse, bruker det ofte nærliggende adresser snart. For eksempel hentes instruksjonene i en løkkekropp ofte sekvensielt.

**Lokalitet i tid:** Når et program har brukt én adresse, bruker det ofte samme adresse igjen snart. For eksempel hentes mange av de samme instruksjonene i hver iterasjon av en løkke.`,
          explain: String.raw`Sensor gir ett poeng per riktig definisjon og inntil to poeng for eksemplene.`,
        },
        {
          id: '5.2',
          points: 6,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Du skal lage et direktetilordnet hurtigbuffer som kan lagre 32 KiB med data til en datamaskin der minneadressene er 32 bit. Blokkstørrelsen skal være på 32 bit, og vi henter ut en blokk av gangen. Hvordan vil du dele inn adressen? Begrunn svaret.`,
          answer: String.raw`
| Adressebit | Felt | Bredde |
|---|---|---|
| 31–15 | Tag | 17 bit |
| 14–2 | Indeks | 13 bit |
| 1–0 | Byteforskyvning (offset) | 2 bit |`,
          explain: String.raw`
1. En blokk på 32 bit har 4 byte. Med byteadressering velger de to laveste bitene byte i blokka. Blokka har bare ett ord, så det trengs ingen ekstra ordselektor.
2. Datakapasiteten delt på blokkstørrelsen er $32\,\text{KiB}/4\,\text{B} = 8192 = 2^{13}$ blokker. Direktetilordning gir én blokk per indeks, altså 13 indeksbit. De plasseres rett over offset slik at fortløpende blokker får fortløpende indekser.
3. De resterende $32 - 13 - 2 = 17$ bitene er tag.

Sensor gir to poeng hver for riktig feltrekkefølge, riktig antall blokker og riktig beregning av tagbredden. En konsistent beregning av tag kan gi poeng også med feil indeksbredde.`,
        },
        {
          id: '5.3',
          points: 4,
          topic: '6',
          kind: 'svar',
          q: String.raw`Hurtigbufferet i forrige oppgave integreres som nivå-1 hurtigbuffer i datamaskinen. Det gir en treffrate på 80% for Program A og en trefflatens på 1 klokkesykel. Det tar imidlertid 100 klokkesykler å aksessere minnet, så du foreslår å legge til et nivå-2 hurtigbuffer med 60% treffrate for Program A og 10 klokkesykler trefflatens. Estimer den gjennomsnittlige minneaksesstiden til din løsning.`,
          fields: [
            { label: 'AMAT (klokkesykler)', answer: '11' },
          ],
          explain: String.raw`
1. L1 treffes ved 80 % av aksessene. De tar én sykel og bidrar med $0{,}80 \cdot 1 = 0{,}80$.
2. De 20 % som bommer i L1 går til L2. Av disse treffer 60 % og bruker $1 + 10 = 11$ sykler. Bidraget er $0{,}20 \cdot 0{,}60 \cdot 11 = 1{,}32$.
3. De siste 8 % går til minnet og bruker $1 + 10 + 100 = 111$ sykler. Bidraget er $0{,}08 \cdot 111 = 8{,}88$. Summen er $0{,}80 + 1{,}32 + 8{,}88 = 11$ sykler.

Sensor gir null hvis latensene for nivåene som er prøvd ikke summeres. Ellers trekker sensor ett poeng per regnefeil ned til null.`,
        },
        {
          id: '5.4',
          points: 4,
          topic: '1',
          kind: 'svar',
          q: String.raw`Sjefen din er fortsatt ikke overbevist om at det er lurt å legge til et nivå-2 hurtigbuffer i arkitekturen. Du finner ut at Program A bruker 30% av kjøretiden sin til å vente på minnet. Hvilken ytelsesforbedring ("speed-up") forventer du Program A vil få med din løsning (to nivåer med hurtigbuffer) sammenliknet med sjefens løsning (ett nivå med hurtigbuffer)?`,
          fields: [
            { label: 'Speed-up', answer: '1,17' },
          ],
          explain: String.raw`
1. Med bare L1 tar treff én sykel og bom $1 + 100 = 101$. Gjennomsnittet er $0{,}80 \cdot 1 + 0{,}20 \cdot 101 = 21$ sykler. Med L2 er gjennomsnittet 11, så ventetiden skaleres med $11/21$.
2. Antar at de 30 prosentene beskriver løsningen med bare L1. Med Amdahls lov er forholdet mellom ny og gammel kjøretid $0{,}70 + 0{,}30 \cdot 11/21$. Den inverse er ytelsesforbedringen, omtrent $1{,}17$.

Sensor gir inntil to poeng for forholdet mellom minneaksesstidene og to poeng for total ytelsesforbedring.`,
        },
        {
          id: '5.5',
          points: 5,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Hva er virtuelt minne? Nevn en fordel med virtuelt minne og forklar kort hvordan datamaskiner får adresseoversettelse til å gå fort.`,
          answer: String.raw`Virtuelt minne lar hvert program bruke virtuelle adresser som oversettes til fysiske adresser. En fordel er beskyttelse. Oversettingen og tilgangsrettighetene kan hindre programmer i å lese eller skrive i hverandres minneområder.

En Translation Lookaside Buffer (TLB) er et lite hurtigbuffer nær prosessorkjernen som lagrer adresseoversettelser. Ved treff kan prosessoren hente oversettelsen og sjekke tilgangsrettighetene raskt før minneoperasjonen.`,
          explain: String.raw`Sensor gir inntil to poeng for hva virtuelt minne er og en fordel, og inntil tre poeng for rask oversettelse. Det holder å forklare hva hurtigbufferet gjør og hvorfor det trengs, selv om navnet TLB mangler.`,
        },
      ],
    },
  ],
}

export default exam

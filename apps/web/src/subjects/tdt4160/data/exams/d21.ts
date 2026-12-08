import type { Exam } from '../types'

const knotScope = 'Bygger på instruksjonssettet og datastien til Knot-60 fra tidligere pensum.'
const busScope = 'Detaljert busstiming fra tidligere pensum.'

const knotFormats = String.raw`Alle instruksjoner er én byte. Bitposisjonene i tabellen teller fra mest signifikante bit (0).

| Format | Bit 0–3 | Bit 4–7 |
|---|---|---|
| A | Opcode | Rd i bit 4–5, Ri i bit 6–7 |
| C | Opcode | Firebits konstant i toerkomplement |
| D | Opcode | Registerfelt Ri |

Format B mangler i det opprinnelige vedlegget.`

const knotDatapath = String.raw`**Datastien til Knot-60.** Reg_0–Reg_3, ADDR_LO, ADDR_HI, PC_LO og PC_HI er åttebits registre. Reg_0–Reg_2 driver B-bussen ved lesing. Reg_3, PC_LO og innleste minnedata via I/O-bufferen kan drive A-bussen. Instruksjonsregisteret kan legge bit 4–7 (immediate) på B. ALU-resultatet går på C-bussen og til flaggene Z, O, N og E. Alle de nevnte registrene kan skrives fra C. Signaler med endelsen _oe legger et register ut på bussen. Endelsen _we åpner for skriving.

- pc_mux = 0 legger ADDR_HI:ADDR_LO på den 16-bits adressebussen. pc_mux = 1 legger PC_HI:PC_LO på adressebussen.
- Adressebussen går også inn i en 16-bits +1-enhet. For hver halvdel av PC velger pc_hi_inc_mux eller pc_lo_inc_mux mellom C (0) og tilsvarende byte fra +1-enheten (1).
- mem_rd og mem_wr styrer lesing og skriving via I/O-bufferen mot den åttebits databussen. Instruksjoner hentes fra samme minne som data.

| alu_func | Funksjon |
|---|---|
| 001 | A + B |
| 010 | A − B |
| 011 | A |
| 100 | B |
| 101 | B + 1 |
| 110 | A + 1 |
| 111 | A − 1 |
| 000 | B − 1 |`

const knotIsa = String.raw`| Opcode | Instruksjon | Format | Virkning | Klokkesykler med henting |
|---|---|---|---|---|
| 0x0 | FLD Rd, [Ri] | A | Oppdater ADDR_LO fra Ri. Last fra ADDR_HI:ADDR_LO til Rd. | 3 |
| 0x5 | FST Rd, [Ri] | A | Oppdater ADDR_LO fra Ri. Skriv Rd til ADDR_HI:ADDR_LO. | 3 |
| 0x2 | LDR Rd, [Ri] | A | Sett ADDR_LO fra Reg_3 og ADDR_HI fra Ri. Last fra adressen til Rd. | 4 |
| 0x4 | STR Rd, [Ri] | A | Sett ADDR_LO fra Reg_3 og ADDR_HI fra Ri. Skriv Rd til adressen. | 4 |
| 0x6 | ADD Rd, Ri | A | Legg sammen Reg_3 og Ri og skriv summen til Rd. | 2 |
| 0x8 | JMP Ri | D | Hopp til Ri:Reg_3. | 2 |
| 0x9 | CMP Ri | D | Sammenlign Reg_3 med Ri. | 2 |
| 0xA | DEC Ri | D | Trekk 1 fra Ri. | 2 |
| 0xB | MOV #Imm | C | Sett Reg_3 til konstanten. | 2 |
| 0xC | CMP #Imm | C | Sammenlign Reg_3 med konstanten. | 2 |
| 0xD | BZ #Imm | C | Hopp PC_LO-relativt med konstanten hvis Z = 0, ifølge vedlegget. | 2 |
| 0xE | BZ Ri | C | Hopp PC_LO-relativt med Ri hvis Z = 0, ifølge vedlegget. Behold PC_HI. | 3 |
| 0xF | INC Ri | D | Legg 1 til Ri. | 2 |
| 0x1 | INC [Ri] | D | Øk verdien i minnet ved Ri:Reg_3. | |
| | MOV Rd, Ri | | Kopier Ri til Rd. Denne instruksjonen ble presisert under eksamen. | |

Immediate-verdier i format C ligger i området −8 til 7.`

const knotLoop = String.raw`${'```'}
//loop:
10: STR Reg_2, [Reg_0]   //write R val.
11: DEC Reg_3
12: FST Reg_1, [Reg_3]   //write G val
13: DEC Reg_3
14: DEC Reg_3
15: DEC Reg_3
//compare
16: CMP #0x0
17: BZ #-0x7
${'```'}`

const exam: Exam = {
  id: 'd21',
  title: 'Ordinær eksamen 2021',
  date: '2021-11-30',
  relevance: 3,
  about: 'Hjemmeeksamen: flervalg, utfylling, ARM og Knot-60.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098894',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098895',
  },
  sections: [
    {
      num: '1',
      title: 'Diverse oppvarming',
      context: String.raw`Seksjonen gir til sammen 20 poeng.

**Arkitekturskissen til 1.4.** Fetch leder til Decode. Decode fordeler instruksjoner til Execute Engine 0, 1 og 2. Enhet 0 og 1 går direkte til Writeback etter utførelse, mens enhet 2 har tre utføringsbokser i serie før samme Writeback.`,
      problems: [
        {
          id: '1.1',
          topic: '2',
          kind: 'svar',
          q: String.raw`Uttrykk den binære strengen 0100111100111100 i heksadesimal notasjon, f.eks. 0x1234.`,
          fields: [
            { label: 'Svar', answer: '0x4F3C' },
          ],
          explain: String.raw`Del fra høyre i grupper på fire bit: 0100, 1111, 0011 og 1100 gir 4, F, 3 og C.`,
        },
        {
          id: '1.2',
          topic: '4',
          kind: 'flervalg',
          q: String.raw`Hva er de vanlige tilstandene en datamaskin befinner seg i når den kjører instruksjoner?`,
          choices: [
            { text: 'Decode - Fetch - Restate', correct: false },
            { text: 'Fetch - Analyze - Compare', correct: false },
            { text: 'Fetch - Decode - Execute', correct: true },
            { text: 'Fetch - Compare - Decode', correct: false },
          ],
          answer: String.raw`Fetch - Decode - Execute.`,
          explain: String.raw`Prosessoren henter instruksjonen, dekoder den og utfører operasjonen.`,
        },
        {
          id: '1.3',
          topic: '6',
          kind: 'flervalg',
          q: String.raw`Hva sier lokalitetsprinsippet?`,
          choices: [
            { text: 'RAM er ofte lokalisert nærme CPU.', correct: false },
            { text: 'Det vil ofte være effektivt å hente instruksjonen og naboinstruksjoner.', correct: true },
            { text: 'Minneadresser som ble nylig brukt, vil sannsynligvis bli brukt igjen ganske snart.', correct: true },
          ],
          answer: String.raw`Det vil ofte være effektivt å hente instruksjonen og naboinstruksjoner. Minneadresser som ble nylig brukt, vil sannsynligvis bli brukt igjen ganske snart.`,
          explain: String.raw`Naboinstruksjoner utnytter lokalitet i rom. Gjenbruk av samme adresse utnytter lokalitet i tid.`,
        },
        {
          id: '1.4',
          topic: '5',
          kind: 'flervalg',
          q: String.raw`Figuren over er en arkitektskisse av en CPU. Hvilke prinsipper er brukt?`,
          choices: [
            { text: 'Samlebånd ("Pipelining")', correct: true },
            { text: 'Flerkjerner', correct: false },
            { text: 'Superskalaritet', correct: true },
            { text: 'SIMD', correct: false },
          ],
          answer: String.raw`Samlebånd og superskalaritet.`,
          explain: String.raw`Henting, dekoding, utføring og tilbakeskriving er adskilte steg. Flere utføringsenheter gjør at flere instruksjoner kan utføres samtidig.`,
        },
        {
          id: '1.5',
          topic: '5',
          kind: 'flervalg',
          q: String.raw`Assemblersnutten

${'```'}
mov r0, r3
add r3, r0, r2
${'```'}

inneholder følgende avhengigheter ("hazards"):`,
          choices: [
            { text: 'RAW', correct: true },
            { text: 'WAR', correct: true },
            { text: 'WAW', correct: false },
            { text: 'RAR', correct: false },
          ],
          answer: String.raw`RAW og WAR.`,
          explain: String.raw`mov skriver r0, som add leser (RAW). mov leser r3, som add skriver (WAR).`,
        },
        {
          id: '1.6',
          topic: '5',
          kind: 'flervalg',
          q: String.raw`I en samlebåndsarkitektur ("pipeline") må det være støtte for å tømme samlebåndet ("pipeline flush") for at et program skal utføres korrekt.`,
          choices: [
            { text: 'Usant', correct: true },
            { text: 'Sant', correct: false },
          ],
          answer: String.raw`Usant.`,
          explain: String.raw`Et samlebånd kan for eksempel vente med å hente flere instruksjoner til hoppet er avklart. På arkitekturer med forsinkelsesspor kan programmereren eller assembleren legge trygge instruksjoner i sporene.`,
        },
        {
          id: '1.7',
          topic: '6',
          kind: 'flervalg',
          q: String.raw`Hva betyr det at en hurtigbuffer ("cache") er "Write Through"?`,
          choices: [
            { text: 'En STORE-instruksjon vil umiddelbart bli utført ned hele kjeden i minnehierarkiet.', correct: false },
            { text: 'En cachelinje blir kun skrevet til underliggende nivå når den skal byttes ut.', correct: false },
            { text: 'En STORE-instruksjon vil bli umiddelbart skrevet til det underliggende nivået i minnehierarkiet.', correct: true },
            { text: 'Dersom cachen er delt mellom kjerne 1 og kjerne 2 vil kjerne 2 bli informert om skriveoperasjoner fra kjerne 1.', correct: false },
          ],
          answer: String.raw`En STORE-instruksjon vil bli umiddelbart skrevet til det underliggende nivået i minnehierarkiet.`,
          explain: String.raw`Både hurtigbufferen og neste nivå oppdateres ved skriving. Det neste nivået kan ha sin egen skrivepolicy.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Minnehierarki',
      context: String.raw`Trekanten har tre bokser: kostnad (pris per byte eller brikkeareal) øverst, kapasitet (totalt antall byte) nederst til venstre og aksesstid (tid per byte lest) nederst til høyre. Brikkene som skal plasseres er Platelager, DRAM og L2-cache.`,
      problems: [
        {
          id: '2.1',
          points: 3,
          topic: '6',
          kind: 'svar',
          q: String.raw`Trekanten viser prioriteringer. Dra de ulike minnetypene inn i riktig boks i trekanten, basert på hvilke faktorer som er prioritert for de ulike mediene.`,
          answer: String.raw`Kostnad: DRAM. Kapasitet: platelager. Aksesstid: L2-cache.`,
          explain: String.raw`Platelager gir høy kapasitet, L2-cache gir kort aksesstid, og DRAM balanserer kapasitet og aksesstid som hovedminne.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Minnehierarki 2',
      context: String.raw`De fem brikkene i figuren er L2-cache, SSD [disk], hovedminne, mikroarkitekturregister og L3-cache.`,
      problems: [
        {
          id: '3.1',
          points: 3,
          topic: '6',
          kind: 'svar',
          q: String.raw`Dra og slipp for å sortere minnetypene etter aksesstid. Kortest aksesstid på toppen og lengst aksesstid på bunnen.`,
          answer: String.raw`Mikroarkitekturregister → L2-cache → L3-cache → hovedminne → SSD [disk].`,
          explain: String.raw`Registeret er nærmest den utførende enheten. De to hurtigbuffernivåene kommer før hovedminnet. SSD har lengst aksesstid.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Virtuelt minne',
      context: String.raw`De følgende oppgavene handler om virtuelt minne.

Anta 16-bits virtuelle adresser. Anta 2 KiB store sider ("pages"). Anta at et 8 KiB fysisk minne er delt inn i 2 KiB store rammer ("frames").

| Virtuell side | Fysisk minneramme ("frame") |
|---|---|
| 0 | 0 |
| 1 | 3 |
| 2 | 0 |
| 3 | 2 |
| 4 | 0 |
| 5 | 1 |
| 6 | 0 |
| 7 | 2 |

Finn de fysiske adressene til de tre virtuelle adressene ved hjelp av sidetabellen. Svar med en 13-bits binærstreng uten mellomrom. Seksjonen gir til sammen 5 poeng.`,
      problems: [
        {
          id: '4.1',
          topic: '6',
          kind: 'svar',
          q: String.raw`1: 00010 00101110001`,
          fields: [
            { label: 'Fysisk adresse', answer: '0000101110001' },
          ],
          explain: String.raw`Virtuell side 2 går til ramme 0. Sett 00 foran de 11 uendrede sideforskyvningsbitene.

Sensor godtok også 0000000101110001.`,
        },
        {
          id: '4.2',
          topic: '6',
          kind: 'svar',
          q: String.raw`2: 00111 01101000011`,
          fields: [
            { label: 'Fysisk adresse', answer: '1001101000011' },
          ],
          explain: String.raw`Virtuell side 7 går til ramme 2. Sett 10 foran de 11 uendrede sideforskyvningsbitene.

Sensor godtok også 0001001101000011.`,
        },
        {
          id: '4.3',
          topic: '6',
          kind: 'svar',
          q: String.raw`3: 00011 00111000001`,
          fields: [
            { label: 'Fysisk adresse', answer: '1000111000001' },
          ],
          explain: String.raw`Virtuell side 3 går til ramme 2. Sett 10 foran de 11 uendrede sideforskyvningsbitene.

Sensor godtok også 0001000111000001.`,
        },
        {
          id: '4.4',
          topic: '6',
          kind: 'flervalg',
          q: String.raw`Anta at de tre oppslagene til minne skjer i den gitte rekkefølgen. Når vil det oppstå en "page fault"?`,
          choices: [
            { text: 'Etter den tredje aksessen', correct: false },
            { text: 'Det er ikke nok informasjon til å svare på spørsmålet ut fra gitt tabell.', correct: true },
            { text: 'Etter den andre aksessen', correct: false },
            { text: 'Etter den første aksessen', correct: false },
          ],
          answer: String.raw`Det er ikke nok informasjon til å svare på spørsmålet ut fra gitt tabell.`,
          explain: String.raw`Løsningsforslaget hopper over dette spørsmålet. Tabellen oppgir rammenummer, men ingen gyldighets- eller tilstedeværelsesbiter som viser hvilke sider som kan utløse sidefeil.`,
        },
        {
          id: '4.5',
          topic: '6',
          kind: 'flervalg',
          q: String.raw`Hvor ligger sidetabellen ("page table") lagret i et moderne datamaskinsystem?`,
          choices: [
            { text: 'Disk', correct: false },
            { text: 'En egen enhet i CPU', correct: false },
            { text: 'Cache', correct: false },
            { text: 'RAM', correct: true },
          ],
          answer: String.raw`RAM.`,
          explain: String.raw`Løsningsforslaget hopper over dette spørsmålet. Sidetabellen ligger i hovedminnet. TLB-en i prosessoren hurtigbufrer adresseoversettelser.`,
        },
      ],
    },
    {
      num: '5',
      title: 'ARM Assembler',
      context: String.raw`En stor del av faget har vært å programmere i ARM-assembly. Din oppgave blir å fylle inn verdiene til de forespurte registrene etter beste evne. Registerverdiene er alle 0, bortsett fra r0 = 0x0000FFFF og r1 = 0xFFFF0000.

| Minneadresse | Verdi |
|---|---|
| 0x00000001 | 0x00000042 |
| 0xABABABAB | 0x00000041 |
| 0xDEADBEEF | 0xDEADBEEF |
| 0xFFFFFFBD | 0xABABABAB |

Skriv svarene med heksadesimal notasjon, og fyll ut ordene fullstendig. Vi bruker 32-bits ord (8 heksadesimale sifre), f.eks. 0xBADF000D. Seksjonen gir til sammen 8 poeng.

${'```'}
and r2, r1, r0
movs r0, #1
add r3, r0, r2
ldr r3, [r3]
cmp r3, #41
ble .foo
add r0, r3, #1
.foo:
${'```'}

AND gjør bitvis OG, MOVS flytter en verdi og oppdaterer statusflaggene, ADD summerer, og LDR leser ordet på adressen i hakeparentes. CMP setter flagg fra en sammenligning. BLE hopper ved mindre enn eller lik (med fortegn). Tallet etter # er desimalt med mindre det har prefikset 0x.`,
      problems: [
        {
          id: '5.1',
          topic: '2',
          kind: 'svar',
          q: String.raw`and r2, r1, r0`,
          fields: [
            { label: 'r2', answer: '0x00000000' },
          ],
          explain: String.raw`De to operandene har ingen felles 1-biter.`,
          outOfScope: 'ARM-assembly.',
        },
        {
          id: '5.2',
          topic: '2',
          kind: 'svar',
          q: String.raw`movs r0, #1

add r3, r0, r2`,
          fields: [
            { label: 'r3', answer: '0x00000001' },
          ],
          explain: String.raw`MOVS setter r0 til 1. ADD legger sammen r0 = 1 og r2 = 0. Sensorveiledningen åpnet for følgefeil fordi MOVS kunne mangle i referansen studentene brukte.`,
          outOfScope: 'ARM-assembly.',
        },
        {
          id: '5.3',
          topic: '2',
          kind: 'svar',
          q: String.raw`ldr r3, [r3]`,
          fields: [
            { label: 'r3', answer: '0x00000042' },
          ],
          explain: String.raw`LDR bruker den gamle verdien i r3 som adresse og overskriver r3 med ordet på adresse 0x00000001.`,
          outOfScope: 'ARM-assembly.',
        },
        {
          id: '5.4',
          topic: '2',
          kind: 'svar',
          q: String.raw`${'```'}
cmp r3, #41
ble .foo
add r0, r3, #1
.foo:
${'```'}`,
          fields: [
            { label: 'r0', answer: '0x00000043' },
          ],
          explain: String.raw`0x42 er 66, som er større enn desimalt 41. BLE hopper derfor ikke. ADD lagrer 0x42 + 1 i r0.`,
          outOfScope: 'ARM-assembly.',
        },
      ],
    },
    {
      num: '6',
      title: 'Cacheytelse',
      context: String.raw`Et spesielt slemt program har en L2-cache-hit-ratio på 0,4 (dvs. at det treffer L2-cache ved 40 % av minneaksessene). Programmet består av 80 % LOADs fra minnet og resten aritmetikk. Seksjonen gir til sammen 2 poeng.`,
      problems: [
        {
          id: '6.1',
          topic: '6',
          kind: 'svar',
          q: String.raw`Hvor stor del av minneaksessene går til neste nivå i minnehierarkiet? Svar i hele prosent. Rund ned.`,
          fields: [
            { label: 'Svar (%)', answer: '60' },
          ],
          explain: String.raw`L2 bommer ved 100 % − 40 % = 60 % av aksessene. Bare bommene går videre.`,
        },
        {
          id: '6.2',
          topic: '6',
          kind: 'svar',
          q: String.raw`Anta at en L2-cache-aksess tar 10 ns. Nivået under L2-cachen bruker 200 ns på å slå opp ordet på den forespurte adressa.

Anta at maskinen kjører 100 instruksjoner av programmet og at det oppfører seg som beskrevet over. Hvor lang tid bruker maskinen totalt på LOADs?`,
          fields: [
            { label: 'Svar (ns)', answer: '10 400' },
          ],
          explain: String.raw`Alle 80 lastene bruker 10 ns i L2. De 48 som bommer, bruker ytterligere 200 ns hver. Totalt 80 × 10 + 48 × 200 = 10 400 ns.`,
        },
      ],
    },
    {
      num: '7',
      title: 'Assembler-lesing Knot-60',
      context: String.raw`Knot-60 er en hjemmesnekret mikroarkitektur. Din oppgave er å utføre følgende assemblerprogram. Der det er en tom boks skal du fylle inn registerverdiene som du forventer å finne. Bruk heksadesimal notasjon og fyll ut hele bitbredden, f.eks. 0x00.

Anta at alle registre starter med verdien 0. Det er koblet et minne til CPU-en. Minnet er satt til 0, med unntak av følgende adresser:

| Adresse | Verdi | Kommentar |
|---|---|---|
| 0x0002 | 0xFF | |
| 0x0003 | 0x00 | r |
| 0x0004 | 0x50 | g |
| 0x0005 | 0x9E | b |
| 0x0006 | 0x70 | |
| 0x0007 | 0x7F | |

Programmet starter på adresse 0x0100. Tallet foran kolon er instruksjonsnummer, og viser relativ adresse (offset) inn i koden der instruksjonen befinner seg. F.eks. er instruksjonen merket 1: på adresse 0x0101. Seksjonen gir til sammen 17 poeng.

${'```'}
0: MOV #0x04
1: MOV R0, R3
2: FLD Reg_1, [Reg_0]
3: INC Reg_0
4: FLD Reg_2, [Reg_0]
5: MOV #0x6
6: MOV Reg_0, Reg_3
7: FLD Reg_0, [Reg_0]
8: MOV #0x2
9: FLD Reg_3, [Reg_3]
${'```'}

${knotLoop}

${knotIsa}`,
      problems: [
        {
          id: '7.1',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 1.`,
          fields: [
            { label: 'Reg_0', answer: '0x04' },
            { label: 'Reg_3', answer: '0x04' },
            { label: 'ADDR_LO', answer: '0x00' },
          ],
          explain: String.raw`Den første MOV setter Reg_3 til 0x04. Den andre kopierer Reg_3 til Reg_0. Ingen av dem endrer adresseregisteret.`,
          outOfScope: knotScope,
        },
        {
          id: '7.2',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 2.`,
          fields: [
            { label: 'Reg_1', answer: '0x50' },
            { label: 'ADDR_LO', answer: '0x04' },
            { label: 'ADDR_HI', answer: '0x00' },
          ],
          explain: String.raw`FLD oppdaterer ADDR_LO fra Reg_0 og beholder ADDR_HI. Ordet på 0x0004 lastes inn i Reg_1.`,
          outOfScope: knotScope,
        },
        {
          id: '7.3',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 3.`,
          fields: [
            { label: 'Reg_0', answer: '0x05' },
          ],
          explain: String.raw`INC øker Reg_0 fra 0x04 til 0x05.`,
          outOfScope: knotScope,
        },
        {
          id: '7.4',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 4.`,
          fields: [
            { label: 'Reg_2', answer: '0x9E' },
          ],
          explain: String.raw`FLD bruker den nye lave adressebyten 0x05 og leser fra 0x0005.`,
          outOfScope: knotScope,
        },
        {
          id: '7.5',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 7.`,
          fields: [
            { label: 'Reg_0', answer: '0x70' },
          ],
          explain: String.raw`0x06 flyttes først til Reg_3 og så til Reg_0. FLD bruker Reg_0 som lav adressebyte og overskriver Reg_0 med verdien ved 0x0006.`,
          outOfScope: knotScope,
        },
        {
          id: '7.6',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 9.`,
          fields: [
            { label: 'Reg_3', answer: '0xFF' },
          ],
          explain: String.raw`MOV setter Reg_3 til 0x02. FLD bruker den som lav adressebyte og skriver verdien ved 0x0002 tilbake til Reg_3.`,
          outOfScope: knotScope,
        },
        {
          id: '7.7',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 10.`,
          fields: [
            { label: 'ADDR_LO', answer: '0xFF' },
            { label: 'ADDR_HI', answer: '0x70' },
          ],
          explain: String.raw`STR tar lav adressebyte fra Reg_3 og høy adressebyte fra Reg_0. Reg_2 skrives dermed til 0x70FF.`,
          outOfScope: knotScope,
        },
        {
          id: '7.8',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 11.`,
          fields: [
            { label: 'Reg_3', answer: '0xFE' },
          ],
          explain: String.raw`DEC reduserer 0xFF med 1.`,
          outOfScope: knotScope,
        },
        {
          id: '7.9',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 12.`,
          fields: [
            { label: 'ADDR_HI', answer: '0x70' },
          ],
          explain: String.raw`FST oppdaterer bare ADDR_LO, til 0xFE. Den skriver til 0x70FE med samme ADDR_HI som ved STR.`,
          outOfScope: knotScope,
        },
        {
          id: '7.10',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 15.`,
          fields: [
            { label: 'Reg_3', answer: '0xFB' },
          ],
          explain: String.raw`Tre DEC reduserer 0xFE til 0xFD, 0xFC og 0xFB.`,
          outOfScope: knotScope,
        },
        {
          id: '7.11',
          topic: '2',
          kind: 'svar',
          q: String.raw`Etter linje 17.`,
          fields: [
            { label: 'PC_HI', answer: '0x01' },
            { label: 'PC_LO', answer: '0x0A' },
          ],
          explain: String.raw`CMP var ment å sammenligne Reg_3 = 0xFB med 0, noe som gir Z = 0. Med hoppreglene i vedlegget tas hoppet fra 0x0111 til 0x010A. Sensor godtok også svar der hoppet ikke ble tatt på grunn av underspesifisert CMP.

Sensor godtok også PC_LO = 0x11.`,
          outOfScope: knotScope,
        },
      ],
    },
    {
      num: '8',
      title: 'Assemblykoding',
      context: String.raw`De følgende oppgavene omhandler instruksjonssettet til Knot-60. Seksjonen gir til sammen 8 poeng.

${knotFormats}

MOV #Imm har format C. ADD Rd, Ri lagrer summen Ri + Reg_3 i Rd. MOV Rd, Ri kopierer Ri til Rd.

${knotDatapath}`,
      problems: [
        {
          id: '8.1',
          topic: '2',
          kind: 'flervalg',
          q: String.raw`Hvilket format har instruksjonen "MOV #0x2"?`,
          choices: [
            { text: 'D', correct: false },
            { text: 'B', correct: false },
            { text: 'A', correct: false },
            { text: 'C', correct: true },
          ],
          answer: String.raw`C.`,
          explain: String.raw`Format C har ett immediate-felt. Destinasjonen Reg_3 er implisitt.`,
          outOfScope: knotScope,
        },
        {
          id: '8.2',
          topic: '2',
          kind: 'flervalg',
          q: String.raw`Vi ønsker å legge til en instruksjon for å flytte fra et register til Reg_3: "MOV Ri". Hvilket format passer det å benytte seg av her?`,
          choices: [
            { text: 'B', correct: false },
            { text: 'A', correct: false },
            { text: 'C', correct: false },
            { text: 'D', correct: true },
          ],
          answer: String.raw`D.`,
          explain: String.raw`Bare kilderegisteret Ri skal kodes. Format D har akkurat ett registerfelt.`,
          outOfScope: knotScope,
        },
        {
          id: '8.3',
          topic: '4',
          kind: 'flervalg',
          q: String.raw`Instruksjonen MOV Reg_3, Reg_3 er mulig å utføre direkte på mikroarkitekturen Knot-60.`,
          choices: [
            { text: 'Sant', correct: true },
            { text: 'Usant', correct: false },
          ],
          answer: String.raw`Sant.`,
          explain: String.raw`Reg_3 kan drive A-bussen, ALU-en kan velge A, og Reg_3 kan ta inn resultatet fra C-bussen.`,
          outOfScope: knotScope,
        },
        {
          id: '8.4',
          topic: '4',
          kind: 'flervalg',
          q: String.raw`Instruksjonen ADD Reg_1, Reg_1 er mulig å utføre direkte på mikroarkitekturen Knot-60.`,
          choices: [
            { text: 'Usant', correct: false },
            { text: 'Sant', correct: true },
          ],
          answer: String.raw`Sant.`,
          explain: String.raw`Reg_3 driver A, Reg_1 driver B, og ALU-en legger sammen operandene. Reg_1 kan samtidig ta inn summen fra C.`,
          outOfScope: knotScope,
        },
      ],
    },
    {
      num: '9',
      title: 'Mikroarkitektur 1',
      context: String.raw`Kontrollenheten til Knot-60 er en tilstandsmaskin, der man i enkelte tilfeller må vente på at en instruksjon blir ferdig med å utføre. I tillegg, siden Knot-60 kun har én minnebuss, må samme buss benyttes både for å hente instruksjoner og data.

I de følgende oppgavene skal du anta at instruksjonen allerede befinner seg i instruksjonsregisteret til kontrollenheten i Knot-60. Bruk figuren og tabellene til å fylle ut kontrollsignalene. Bruk binære verdier. For alu_func fyller du inn 3 siffer, f.eks. 101. For hver av de andre fyller du inn kun ett siffer, f.eks. 0.

ADD Rd, Ri summerer Reg_3 og Ri. MOV #Imm legger immediate på B og skriver resultatet til Reg_3. BZ Ri hopper PC_LO-relativt med Ri hvis Z = 0 ifølge vedlegget. INC Ri øker Ri med 1. Seksjonen gir til sammen 17 poeng.

${knotDatapath}`,
      problems: [
        {
          id: '9.1',
          topic: '4',
          kind: 'svar',
          q: String.raw`ADD R0, R1`,
          fields: [
            { label: 'alu_func', answer: '001' },
            { label: 'reg_0_oe', answer: '0' },
            { label: 'reg_1_oe', answer: '1' },
            { label: 'reg_3_oe', answer: '1' },
            { label: 'reg_0_we', answer: '1' },
            { label: 'reg_1_we', answer: '0' },
            { label: 'reg_3_we', answer: '0' },
          ],
          explain: String.raw`Les Reg_3 på A og Reg_1 på B. ALU-en velger A + B, og bare Reg_0 skrives fra C.`,
          outOfScope: knotScope,
        },
        {
          id: '9.2',
          topic: '4',
          kind: 'svar',
          q: String.raw`MOV #0x3`,
          fields: [
            { label: 'alu_func', answer: '100' },
            { label: 'reg_0_oe', answer: '0' },
            { label: 'reg_1_oe', answer: '0' },
            { label: 'reg_3_oe', answer: '0' },
            { label: 'reg_0_we', answer: '0' },
            { label: 'reg_1_we', answer: '0' },
            { label: 'reg_3_we', answer: '1' },
          ],
          explain: String.raw`Instruksjonsregisteret legger konstanten 3 på B. ALU-en velger B, og Reg_3 skrives fra C.`,
          outOfScope: knotScope,
        },
        {
          id: '9.3',
          topic: '4',
          kind: 'svar',
          q: String.raw`BZ Reg_0`,
          fields: [
            { label: 'alu_func', answer: '001' },
            { label: 'reg_0_oe', answer: '1' },
            { label: 'reg_1_oe', answer: '0' },
            { label: 'reg_3_oe', answer: '0' },
            { label: 'reg_0_we', answer: '0' },
            { label: 'reg_1_we', answer: '0' },
            { label: 'reg_3_we', answer: '0' },
            { label: 'reg_addr_lo_we', answer: '0' },
            { label: 'pc_lo_we', answer: '1' },
            { label: 'reg_addr_hi_we', answer: '0' },
            { label: 'pc_hi_we', answer: '0' },
            { label: 'pc_lo_inc_mux', answer: '0' },
            { label: 'pc_hi_inc_mux', answer: '1' },
          ],
          explain: String.raw`Med tatt hopp velges A + B. PC_LO på A og Reg_0 på B gir målet på C, og pc_lo_inc_mux = 0 velger C som inngang til PC_LO. PC_HI og de generelle registrene beholdes. Med hopp som ikke tas er ALU-funksjonen irrelevant. Da velges den inkrementerte programtelleren i stedet. Oppgaveteksten oppga ingen startverdi for Z, og løsningsforslaget åpner for flere svar om PC og adresseregistrene.

Oppgavesettet oppgir reg_addr_hi_we to ganger. Sensor godtok også andre verdier med en konsistent antakelse om hoppet.`,
          outOfScope: knotScope,
        },
        {
          id: '9.4',
          topic: '4',
          kind: 'svar',
          q: String.raw`INC Reg_3`,
          fields: [
            { label: 'alu_func', answer: '110' },
            { label: 'reg_0_oe', answer: '0' },
            { label: 'reg_1_oe', answer: '0' },
            { label: 'reg_3_oe', answer: '1' },
            { label: 'reg_0_we', answer: '0' },
            { label: 'reg_1_we', answer: '0' },
            { label: 'reg_3_we', answer: '1' },
          ],
          explain: String.raw`Reg_3 driver A. Kode 110 betyr A + 1 i tabell 4, og resultatet skrives til Reg_3 fra C.`,
          outOfScope: knotScope,
        },
      ],
    },
    {
      num: '10',
      title: 'Mikroarkitektur 2',
      context: String.raw`Kontrollenheten til Knot-60 er egentlig implementert som en tilstandsmaskin. Her er et utdrag av denne, og signalene som kontrollerer minnesystemet. Merk at det er en rekke signaler som du brukte i forrige oppgave som ikke er med i tilstandsmaskinens utganger. Se bort fra disse i denne oppgaven.

Fra Fetch går LDR til LDR_exec0 → LDR_exec1 → LDR_exec2 → Fetch. INC går fra Fetch til INC_exec0 → Fetch. Boksen etter INC-pilen er feilmerket ldr_exec0 i figuren. Fetch har mem_rd = 1. LDR_exec0 har addr_lo_we = 1, addr_hi_we = 0 og mem_rd = 0. INC_exec0 har addr_lo_we = 0 og addr_hi_we = 0.

Diagrammet viser utgangssignal til tilstandsmaskinen, som blir brukt som kontrollsignal i Knot-60. Verdiene til flere kontrollsignaler mangler. Fyll inn 0 eller 1 for hvert kontrollsignal og tilstand. Dersom signalet er irrelevant for tilstanden, sett kontrollsignalet til 0. Seksjonen gir til sammen 25 poeng.

${knotDatapath}

${knotIsa}`,
      problems: [
        {
          id: '10.1',
          topic: '4',
          kind: 'svar',
          q: String.raw`Hvor mange klokkesykler bruker Knot-60 på å hente og utføre en LDR-instruksjon?`,
          fields: [
            { label: 'Svar (klokkesykler)', answer: '4' },
          ],
          explain: String.raw`Én sykel i Fetch og tre i LDR_exec0, LDR_exec1 og LDR_exec2.`,
          outOfScope: knotScope,
        },
        {
          id: '10.2',
          topic: '4',
          kind: 'svar',
          q: String.raw`Fetch.`,
          fields: [
            { label: 'pc_lo_we', answer: '0' },
            { label: 'pc_hi_we', answer: '0' },
            { label: 'pc_mux', answer: '1' },
          ],
          explain: String.raw`Instruksjonen hentes fra adressen i PC. I denne tilstandsmaskina oppdateres PC i siste utføringssykel.`,
          outOfScope: knotScope,
        },
        {
          id: '10.3',
          topic: '4',
          kind: 'svar',
          q: String.raw`LDR_exec0.`,
          fields: [
            { label: 'pc_lo_we', answer: '0' },
            { label: 'pc_hi_we', answer: '0' },
            { label: 'addr_lo_we', answer: '1' },
            { label: 'addr_hi_we', answer: '0' },
            { label: 'pc_mux', answer: '0' },
            { label: 'mem_rd', answer: '0' },
          ],
          explain: String.raw`Først lastes den lave adressebyten inn fra Reg_3. Minneaksessen skjer først når begge adressebytene er klare.`,
          outOfScope: knotScope,
        },
        {
          id: '10.4',
          topic: '4',
          kind: 'svar',
          q: String.raw`LDR_exec1.`,
          fields: [
            { label: 'pc_lo_we', answer: '0' },
            { label: 'pc_hi_we', answer: '0' },
            { label: 'addr_lo_we', answer: '0' },
            { label: 'addr_hi_we', answer: '1' },
            { label: 'pc_mux', answer: '0' },
            { label: 'mem_rd', answer: '0' },
          ],
          explain: String.raw`Den høye adressebyten lastes inn fra Ri. ADDR_LO beholder verdien fra forrige sykel.`,
          outOfScope: knotScope,
        },
        {
          id: '10.5',
          topic: '4',
          kind: 'svar',
          q: String.raw`LDR_exec2.`,
          fields: [
            { label: 'pc_lo_we', answer: '1' },
            { label: 'pc_hi_we', answer: '1' },
            { label: 'addr_lo_oe', answer: '1' },
            { label: 'addr_hi_oe', answer: '1' },
            { label: 'pc_mux', answer: '0' },
            { label: 'mem_rd', answer: '1' },
          ],
          explain: String.raw`Begge adressebytene legges ut via inngang 0 i adressevelgeren, og mem_rd settes til 1. Løsningsforslaget aktiverer begge PC-skrivesignalene i denne sykelen. Figuren viser +1 direkte fra den valgte adressebussen, så inkrementering av PC samtidig med en aktiv dataadresse forutsetter at PC + 1 er bevart fra en annen sykel.`,
          outOfScope: knotScope,
        },
        {
          id: '10.6',
          topic: '4',
          kind: 'svar',
          q: String.raw`INC_exec0.`,
          fields: [
            { label: 'pc_lo_we', answer: '1' },
            { label: 'pc_hi_we', answer: '1' },
          ],
          explain: String.raw`Begge PC-bytene skal kunne oppdateres før neste instruksjonshenting. Sensor rettet denne delen lempelig fordi figuren og teksten bruker ulike tilstandsnavn.`,
          outOfScope: knotScope,
        },
        {
          id: '10.7',
          topic: '4',
          kind: 'svar',
          q: String.raw`Studer mikroarkitekturdiagrammet, ISA og tilstandsmaskinen. Hvor mange klokkesykler bruker Knot-60 minst på å hente og utføre en INC [Ri]-instruksjon?`,
          fields: [
            { label: 'Svar (klokkesykler)', answer: '3' },
          ],
          explain: String.raw`Sensor teller én sykel for henting, én for å oppdatere en adressebyte og én for minneoperasjonen. Dette forutsetter at den andre adressebyten allerede er klar og at oppdateringen kan gjøres i siste sykel. Figuren viser ikke en egen sekvens for lesing, inkrementering og tilbakeskriving av et minneord.`,
          outOfScope: knotScope,
        },
      ],
    },
    {
      num: '11',
      title: 'Bussdiagram',
      context: String.raw`Minnebussen til Knot-60 er koblet til et synkront minne. Dette betyr at når Knot-60 legger en adresse på adressebussen og hever mem_rd (Rd i diagrammet under), så vil data være klare fra minnet på den neste stigende klokkeflanken. Det tar omtrent 1/2 klokkeperiode fra Rd går høy til data er klare på databussen fra minnet. I mellomtiden er signalene på databussen fra minnet udefinerte / ukjente.

På samme vis er det slik at dersom Knot-60 legger en minneadresse på adressebussen og et dataord på databussen, og Knot-60 setter mem_wr (Wr i diagrammet under) høyt, så vil ordet bli "fanget" av minnet på den neste stigende flanken.

Programmet starter på linje 10 i programmet du "kjørte" i oppgave 7: "Assembler-lesing Knot-60". Programmet ligger vedlagt. Linje 10 er på adresse 0x010A. Ved starten er Reg_0 = 0x70, Reg_1 = 0x50, Reg_2 = 0x9E, Reg_3 = 0xFF, ADDR_HI = 0x00 og ADDR_LO = 0x02.

${'```'}
10: STR Reg_2, [Reg_0]
11: DEC Reg_3
12: FST Reg_1, [Reg_3]
${'```'}

STR setter først ADDR_LO fra Reg_3, så ADDR_HI fra Reg_0, før Reg_2 skrives til adressen. Den tar fire sykler med henting. DEC Reg_3 tar to og FST tar tre. FST bytter bare den lave adressebyten før skriving.

Klokka går regelmessig i diagrammet. Rd og Wr er 1-bits signaler. Rd er høy i sykel 1 og Wr er høy i sykel 9. En dataplate viser ukjent verdi etterfulgt av 0x44 ved første lesing. Den siste dataplatens verdi er 0x50. Brikkene til plassering omfatter adresser 0x010A, 0x00FF, 0x70FF, 0x010B, 0x010C og 0x70FE, data 0x44, 0xA3, 0x57, 0x9E, 0x50 og ukjent verdi (xx), samt tre løse énsykelpulser til Rd og Wr. Bruk syklene fra første Rd, og angi plasseringene i en tabell.`,
      problems: [
        {
          id: '11.1',
          points: 8,
          topic: '4',
          kind: 'svar',
          q: String.raw`Strev etter nøyaktighet når du plasserer signalene, relativt til klokkeflankene. Under ser du et utdrag fra bussen mellom hovedminnet og Knot-60. Flytt delene av bussdiagrammet til riktig sted på bussen. Hint! Start med å plassere den første minneadressen sammen med det første høye "Rd"-signalet.`,
          answer: String.raw`| Sykel | Rd | Wr | Addr | Data |
|---|---|---|---|---|
| 1 | 1 | 0 | 0x010A | xx → 0x44 |
| 2 | 0 | 0 | 0x010A | xx |
| 3 | 0 | 0 | 0x00FF | xx |
| 4 | 0 | 1 | 0x70FF | 0x9E |
| 5 | 1 | 0 | 0x010B | xx → 0xA3 |
| 6 | 0 | 0 | 0x010B | xx |
| 7 | 1 | 0 | 0x010C | xx → 0x57 |
| 8 | 0 | 0 | 0x010C | xx |
| 9 | 0 | 1 | 0x70FE | 0x50 |`,
          explain: String.raw`Hent STR på 0x010A, sett lav og høy adressebyte, og skriv 0x9E. Hent DEC på 0x010B og reduser Reg_3 til 0xFE. Hent FST på 0x010C, oppdater den lave adressebyten og skriv 0x50. Ved lesing vises først ukjent verdi, så instruksjonsbyten omtrent en halv sykel etter at Rd går høy. Tabellen gjengir 0x44 for STR slik brikken og løsningsforslaget viser. Format A i vedlegget ville kode STR Reg_2, [Reg_0] som 0x48.`,
          outOfScope: knotScope,
        },
      ],
    },
    {
      num: '12',
      title: 'Diverse ytelse',
      context: String.raw`Anta at klokken til Knot-60 har en frekvens på 100 MHz. Bussdiagrammet i oppgave 11 har en klokkelinje. Det går ni sykler fra første Rd til og med siste Wr.

Programmet i oppgave "Assemblerlesing" skriver RGBA-verdier (4 byte) til videominnet, byte for byte. Hver verdi blir tolket som intensiteten til henholdsvis rødt, grønt og blått.

Videominnet er videre koblet til en (bitteliten) skjerm med oppløsning 8 × 8 piksler, der hver piksel består av 4 byte. 25 ganger i sekundet blir deler av "Video RAM" lest ut av skjermen. Det betyr at skjermen har en oppfriskningsrate på 25 Hz. Knot-60 må fylle deler av videominnet ("Video RAM") med data før skjermen kan oppdateres (hvis ikke oppleves et fenomen vi kaller "Tearing"). Anta at skjermen leser ut data fra minnet uten tidsforbruk.

${knotLoop}

| Instruksjon i løkka | Klokkesykler med henting |
|---|---|
| STR | 4 |
| DEC | 2 |
| FST | 3 |
| CMP | 2 |
| BZ med immediate | 2 |

STR skriver én byte per utførelse. Seksjonen gir til sammen 8 poeng.`,
      problems: [
        {
          id: '12.1',
          topic: '4',
          kind: 'flervalg',
          q: String.raw`Bussen i forrige oppgave er en synkron buss.`,
          choices: [
            { text: 'Usant', correct: false },
            { text: 'Sant', correct: true },
          ],
          answer: String.raw`Sant.`,
          explain: String.raw`Den viste bussen bruker en klokke, og minnet leser eller skriver på en bestemt klokkeflanke.`,
          outOfScope: busScope,
        },
        {
          id: '12.2',
          topic: '1',
          kind: 'svar',
          q: String.raw`Hvor lang tid i nanosekunder tar en busstransaksjon som varer i 8 klokkesykler?`,
          fields: [
            { label: 'Svar (ns)', answer: '80' },
          ],
          explain: String.raw`Klokkeperioden er 1 / 100 MHz = 10 ns. Åtte sykler tar 8 × 10 ns.`,
        },
        {
          id: '12.3',
          topic: '1',
          kind: 'svar',
          q: String.raw`Hvor lang tid i nanosekunder tar alle busstransaksjonene som vist i forrige oppgave?`,
          fields: [
            { label: 'Svar (ns)', answer: '90' },
          ],
          explain: String.raw`Fra første lesing til og med siste skriving går det ni klokkesykler à 10 ns.`,
        },
        {
          id: '12.4',
          topic: '1',
          kind: 'svar',
          q: String.raw`Hvor lang tid i sekunder har Knot-60 på seg for å fylle videominnet?`,
          fields: [
            { label: 'Svar (s)', answer: '0,04' },
          ],
          explain: String.raw`Tidsintervallet mellom to oppfriskninger er 1 / 25 Hz = 0,04 s.`,
        },
        {
          id: '12.5',
          topic: '1',
          kind: 'svar',
          q: String.raw`Studer løkka som fyller videominnet i oppgaven "Assemblerlesing" (oppgave 7) og bruk sykeltallene som gitt av instruksjonssettet til å svare på følgende oppgave.

Hvor mange klokkesykler bruker Knot-60 på en iterasjon av løkka, inkludert hopp (branch)?`,
          fields: [
            { label: 'Svar (klokkesykler)', answer: '19' },
          ],
          explain: String.raw`Summer 4 + 2 + 3 + 2 + 2 + 2 + 2 + 2 for instruksjonene på linje 10–17.`,
        },
        {
          id: '12.6',
          topic: '1',
          kind: 'svar',
          q: String.raw`Hvor lang tid i nanosekunder bruker Knot-60 på å fylle videominnet?`,
          fields: [
            { label: 'Svar (ns)', answer: '12 160' },
          ],
          explain: String.raw`Sensor regner én iterasjon per piksel, altså 64 × 19 × 10 ns. Koden skriver to byte per iterasjon og oppgaveteksten oppgir fire byte per piksel, så forutsetningen om én iterasjon per piksel er en forenkling. Sensor åpnet også for svar rundt 163 840 ns ved en tolkning der hele Video RAM-området skal skrives bytevis.`,
        },
        {
          id: '12.7',
          topic: '1',
          kind: 'svar',
          q: String.raw`Hvor mange piksler (rund ned) kunne Knot-60 klart å fylle, om vi ser bort fra eventuelle ekstra instruksjoner som måtte bli brukt for å kontrollere løkkene (loops)?`,
          answer: String.raw`Alle fikk full uttelling. Løsningsforslaget oppgir 3200 og 3400 per sekund, men enheten falt ut i Inspera.`,
          explain: String.raw`Med én iterasjon per piksel og 19 sykler per iterasjon gir 100 MHz omtrent 5,26 millioner piksler per sekund. Med fire byte per piksel og kun STR er det 16 sykler per piksel, altså 6,25 millioner piksler per sekund. De oppgitte fasittallene følger ikke av disse forutsetningene.`,
        },
        {
          id: '12.8',
          topic: '1',
          kind: 'svar',
          q: String.raw`Anta et program som kontinuerlig skriver til det eksterne minnet med STR (ignorer hopp) og en CPU- og bussklokke på 33 MHz.

Hvor mange byte i sekundet kan du få ut av bussen? Svar i bytes/s.`,
          fields: [
            { label: 'Svar (byte/s)', answer: '8 250 000' },
          ],
          explain: String.raw`Hver STR overfører én byte på fire sykler. 33 millioner sykler per sekund delt på fire gir gjennomstrømningen.`,
        },
      ],
    },
    {
      num: '13',
      title: 'Buss-spørsmål',
      context: String.raw`De følgende oppgavene relaterer til følgende bussdiagram. Diagrammet har tre faser: RDSETUP (0, 1, 2, …), RDSTRB (1, 2, 3, …) og RDHOLD (0, 1, 2, …).

| Signal | Forløp |
|---|---|
| EBI_A[N−1:0] | Holder ADDR[N:1] gjennom de tre fasene, så høyimpedans (Z). |
| EBI_AD[15:0] | Starter i høyimpedans, viser DATA[15:0] fra slutten av RDSTRB til et stykke inn i RDHOLD, og går tilbake til høyimpedans. |
| EBI_CSn | Går lav ved starten av RDSETUP og høy igjen etter RDHOLD. |
| EBI_REn | Går lav i RDSTRB og høy igjen i starten av RDHOLD. |

Diagrammet viser kun disse fire signalene. Seksjonen gir til sammen 4 poeng.`,
      problems: [
        {
          id: '13.1',
          topic: '3',
          kind: 'flervalg',
          q: String.raw`Dette er en seriell buss:`,
          choices: [
            { text: 'Korrekt', correct: false },
            { text: 'Kun for skriving.', correct: false },
            { text: 'Ikke korrekt', correct: true },
          ],
          answer: String.raw`Ikke korrekt.`,
          explain: String.raw`DATA[15:0] overfører alle bitene i ordet parallelt over 16 datalinjer.`,
        },
        {
          id: '13.2',
          topic: '3',
          kind: 'svar',
          q: String.raw`Hvor bredt er dataordet som overføres på denne bussen?`,
          fields: [
            { label: 'Svar (bit)', answer: '16' },
          ],
          explain: String.raw`DATA[15:0] omfatter bitene 15 til 0, inklusive begge endene.`,
        },
        {
          id: '13.3',
          topic: '4',
          kind: 'flervalg',
          q: String.raw`Bussen er asynkron:`,
          choices: [
            { text: 'Korrekt', correct: true },
            { text: 'Ikke korrekt', correct: false },
          ],
          answer: String.raw`Korrekt.`,
          explain: String.raw`Diagrammet viser en lesestrobe og ingen delt bussklokke.`,
          outOfScope: busScope,
        },
        {
          id: '13.4',
          topic: '4',
          kind: 'flervalg',
          q: String.raw`Bussen benytter "Three way handshake".`,
          choices: [
            { text: 'Usant', correct: true },
            { text: 'Sant', correct: false },
          ],
          answer: String.raw`Usant.`,
          explain: String.raw`Det vises ingen kvitteringslinje eller tretrinns utveksling av håndtrykksignaler. CS og RE styrer lesingen.`,
          outOfScope: 'Bussprotokoller fra tidligere pensum.',
        },
      ],
    },
    {
      num: '14',
      title: 'Digitalteknikk 1',
      context: String.raw`Fra toppen og ned har kretsfiguren 16 adresselinjer A0–A15, der A0 er minst signifikant. En XOR-port tar A15 og A14. Dens utgang AND-es med A14. I den andre greina AND-es A13 med invertert A12, og denne utgangen AND-es med A13 en gang til. Utgangene fra de to greinene AND-es sammen. Dette resultatet AND-es med A0, og en inverter gir aktivt lavt CS.

| Adresseområde i vedlegget | Enhet |
|---|---|
| 0x0000–0x00FF | FAST RAM |
| 0x0100–0x6EFF | General RAM |
| 0x6F01 | Pixel Processor Status Register |
| 0x6F02 | Pixel Processor Config |
| 0x6F03–0x6FFF | Pixel Processor Sprite Memory |
| 0x7000–0x7FFF | Video RAM |

Seksjonen gir til sammen 4 poeng.`,
      problems: [
        {
          id: '14.1',
          topic: '3',
          kind: 'flervalg',
          q: String.raw`Figuren viser et forsøk på å dekode en adresse på adressebussen.

Anta at CS er aktiv lav. Anta videre at hver av delene i minnekartet har én CS-linje. Hvilke enheter i minnekartet kan du skru på med denne dekodingslogikken?`,
          choices: [
            { text: 'Pixel Processor Config', correct: true },
            { text: 'Pixel Processor Status Register', correct: true },
            { text: 'General RAM', correct: false },
            { text: 'Pixel Processor Sprite Memory', correct: true },
            { text: 'Video RAM', correct: false },
          ],
          answer: String.raw`Løsningsforslaget markerer Pixel Processor Config, Pixel Processor Status Register og Pixel Processor Sprite Memory.`,
          explain: String.raw`Sensor begrunner svaret med at dekodingen dekker de tre Pixel Processor-områdene. Leser vi koblingene bokstavelig, blir CS lav bare for odde adresser i 0x6001–0x6FFF. Da treffes General RAM, statusregisteret og deler av sprite-minnet. Konfigurasjonsregisteret på partallsadressen 0x6F02 aktiveres ikke av den viste kretsen.`,
        },
        {
          id: '14.2',
          topic: '3',
          kind: 'svar',
          q: String.raw`Hva er adresserommet som denne logikken aktiverer?

Angi svaret på heksadesimal form med 4 siffer etter 0x, f.eks. 0x1234.`,
          fields: [
            { label: 'Fra', answer: '0x6001' },
            { label: 'Til', answer: '0x6FFF' },
          ],
          explain: String.raw`XOR alene tillater A15:A14 lik både 01 og 10. Figuren AND-er imidlertid XOR-utgangen med A14. Dermed må A15:A12 være 0110. A0 må også være 1, så den viste kretsen aktiverer hver andre adresse fra 0x6001 til 0x6FFF. A-området i løsningsforslaget samsvarer ikke med den ekstra AND-porten.

Sensor oppgir også 0xA001–0xAFFF og godtok 0x6001–0xAFFF som yttergrenser.`,
        },
      ],
    },
    {
      num: '15',
      title: 'Digitalteknikk 2',
      context: String.raw`Det viser seg at det kan være greit å ha anledning til å koble til et tastatur til datamaskinen. En avbruddslinje (interrupt) blir koblet til CPU, og ekstra logikk blir innført i kontrollenheten for å reagere på avbruddet (interrupt).

Figuren har åtte tomme portplasser. Den venstre greina sammenfatter A15–A8, og den høyre sammenfatter A7–A0. Alle portene under greinene er AND, med unntak av den siste tomme plassen mellom slutt-AND og CS.

| Plass | Inngang og tilkobling |
|---|---|
| 1 | A15 og A14. Går til AND med plass 2. |
| 2 | A13 og A12. Går til AND med plass 1. |
| 3 | A10 og A9. Går til plass 4 sammen med en fast AND av A11 og A8. |
| 4 | Utgangene fra plass 3 og AND-porten for A11 og A8. |
| 5 | Utgangene fra to faste NAND-porter, for A7/A6 og A5/A4. |
| 6 | A3 og A2. Utgangen AND-es med AND(A1, plass 7). |
| 7 | A0. Utgangen går til en fast AND-port med A1. |
| 8 | Utgangen fra slutt-AND, som samler alle deltestene. |

Tilgjengelige brikker er tre AND, to NOR, én NAND og to invertere. Oppgaven står med 8 poeng i oppgavesettet, men ble trukket under eksamen.`,
      problems: [
        {
          id: '15.1',
          points: 8,
          topic: '3',
          kind: 'svar',
          q: String.raw`Din oppgave blir nå å lage en unik dekoding av adresse 0xC901 til et aktivt lavt chip-select (CS)-signal.

Dra og slipp de logiske portene til riktig slippsone (røde firkanter).`,
          answer: String.raw`Løsningsforslagets plassering, fra plass 1 til 8: AND, NOR, NOR, AND, AND, NAND, NOT, NOT.`,
          explain: String.raw`Den viste fasiten gir ingen unik dekoding av 0xC901. Figuren krever A1 = 1 og inverterer A0, mens 0xC901 har A1 = 0 og A0 = 1. NAND på to bit godtar også 01 og 10 i tillegg til 00. En korrekt dekoder AND-er A15, A14, A11, A8 og A0 med de inverterte bitene fra alle de andre adresselinjene og inverterer resultatet for å få aktivt lavt CS. Sensor trakk oppgaven.`,
        },
      ],
    },
  ],
}

export default exam

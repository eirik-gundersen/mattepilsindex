import type { Exam } from '../types'

const uff2Datapath = String.raw`UFF2 er en mikroprogrammert mikroarkitektur. Figuren viser datastien med kontrollsignaler, men selve kontrollenheten er ikke tegnet.

- Feltene A og B velger hvilke registre som driver henholdsvis A- og B-bussen. Bussene går til mellomregistrene A reg og B reg. Kontrollsignalene L0 og L1 går inn på henholdsvis A reg og B reg.
- B reg går til ALU-ens B-inngang og direkte til minneadresseregisteret MAR. MAR driver adressebussen.
- Multiplekseren AMUX velger A reg ved 0 og minnedataregisteret MDR ved 1. Utgangen går til ALU-ens A-inngang. ALU-en sender flaggene N (negativt resultat) og Z (nullresultat) til kontrollenheten.
- ALU-resultatet går gjennom skiftenheten til C-bussen. C-bussen går til MDR og skriveinngangen på registerbanken. Feltet C velger mottakerregister, og ENC («Enable C») aktiverer skriving til det registeret.
- MDR er koblet til databussen. MAR_WR laster MAR fra B reg, MDR_WR laster MDR fra skiftenheten, RD bestiller lesing fra minne og WR bestiller skriving til minne.

| Registernummer | Register | Registernummer | Register |
|---|---|---|---|
| 0 | PC | 8 | AMASK |
| 1 | AC | 9 | SMASK |
| 2 | SP | 10 | A |
| 3 | IR | 11 | B |
| 4 | TIR | 12 | C |
| 5 | 0 | 13 | D |
| 6 | +1 | 14 | E |
| 7 | −1 | 15 | F |

Registrene 0, +1 og −1 er skrivebeskyttet og inneholder den påskrevne konstantverdien. SMASK er en maske for fortegnsbiten. MSB er fortegnsbit, med 0 for positivt og 1 for negativt. AMASK er udokumentert.

| Felt i mikroinstruksjonsordet | Bits | Betydning |
|---|---|---|
| AMUX | 1 | 0: A reg. 1: MDR. |
| COND | 2 | 0: ikke hopp. 1: hopp når N = 1. 2: hopp når Z = 1. 3: hopp alltid. |
| ALU | 2 | 0: A + B. 1: A AND B. 2: A. 3: NOT A. |
| SH(IFTER) | 2 | 0: ikke skift. 1: skift høyre én bit. 2: skift venstre én bit. 3: ubrukt. |
| MDR_WR | 1 | 0: behold MDR. 1: last MDR. |
| MAR_WR | 1 | 0: behold MAR. 1: last MAR. |
| RD | 1 | 0: ingen lesing. 1: les. |
| WR | 1 | 0: ingen skriving. 1: skriv. |
| ENC | 1 | 0: behold registeret valgt av C. 1: skriv C-bussen til registeret. |
| C | 4 | Registernummer for skriving fra C-bussen. |
| B | 4 | Registernummer for lesing til B-bussen. |
| A | 4 | Registernummer for lesing til A-bussen. |
| ADDR | 8 | Mikroadresse for hopp. |`

const exam: Exam = {
  id: 'k22',
  title: 'Kontinuasjonseksamen 2022',
  date: '2022-08-20',
  relevance: 3,
  about: 'Alle hjelpemidler. Fritekst, UFF2-mikroinstruksjoner og ARM Thumb-2.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098891',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098892',
    attachment: 'https://ntnu.instructure.com/courses/24542/files/1098893',
  },
  sections: [
    {
      num: '1',
      title: 'Diverse',
      context: String.raw`Hvert av de fem spørsmålene er merket med 3 poeng i teksten. Inspera-feltet «Maks poeng» oppgir 12 for seksjonen.`,
      problems: [
        {
          id: '1.1',
          points: 3,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Hva er typisk raskest av en synkron og en asynkron buss? Hvorfor?`,
          answer: String.raw`En synkron buss er typisk raskere fordi den felles klokka synkroniserer partene.`,
          explain: String.raw`Med en felles klokke kan partene bruke avtalte klokkeflanker. En asynkron buss må normalt bruke egne håndtrykksignaler for å koordinere en overføring.`,
          outOfScope: 'Sammenligning av synkrone og asynkrone bussprotokoller fra tidligere pensum.',
        },
        {
          id: '1.2',
          points: 3,
          topic: '6',
          kind: 'svar',
          q: String.raw`Hva er overføringshastigheten i Mbit/s for en 2 GB DDR3-minnebrikke, gitt en bussfrekvens på 600 MHz og en 64 bit bred databuss?`,
          fields: [
            { label: 'Overføringshastighet (Mbit/s)', answer: '76 800' },
          ],
          explain: String.raw`Med 64 bit per overføring og DDR-overføring på begge flanker får vi $600\cdot 2\cdot 64=76\,800$ Mbit/s. Hvis 600 millioner oppfattes som antall overføringer per sekund, blir det $600\cdot 64=38\,400$ Mbit/s. Brikkens kapasitet inngår ikke i beregningen.

Sensor godtok også 38 400 Mbit/s.`,
        },
        {
          id: '1.3',
          points: 3,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Hva er den fundamentale antagelsen som ligger til grunn for at et minnehierarki kan fungere i et datamaskinsystem?`,
          answer: String.raw`Lokalitet i rom og tid.`,
          explain: String.raw`Et program vil ofte bruke det samme minneområdet igjen snart, eller bruke adresser i nærheten. Et lite og raskt minne kan derfor betjene mange av tilgangene.`,
        },
        {
          id: '1.4',
          points: 3,
          topic: '6',
          kind: 'svar',
          q: String.raw`En datamaskin har et hovedminne og en cache. Ved treff i cachen tar det 5 ns å hente et ord. Aksesstiden til minnet er 50 ns. Anta at cacheblokkstørrelsen (cache line size) er 4 ord, og at treffraten er 0,98. Tiden det tar å sjekke for cachetreff er 1 ns.

Hva er gjennomsnittlig tid det tar for å aksessere et ord i dette systemet?`,
          fields: [
            { label: 'AMAT (ns)', answer: '6,9' },
          ],
          explain: String.raw`Treffsjekken på 1 ns betales i begge tilfeller. Deretter brukes 5 ns ved treff og 50 ns ved bom. Det gir $1+0{,}98\cdot 5+0{,}02\cdot 50=6{,}9$ ns, med 50 ns tolket som tiden for å hente data ved en bom.`,
        },
        {
          id: '1.5',
          points: 3,
          topic: '5',
          kind: 'svar',
          q: String.raw`Samlebåndsarkitekturene vi har diskutert er typisk brutt ned i 5 steg: fetch, decode, execute, load, writeback.

Dersom hvert av disse stegene tar følgende tid:

| Steg | Tid |
|---|---|
| Fetch | 305 ps |
| Decode | 275 ps |
| Execute | 280 ps |
| Memory | 305 ps |
| Write back | 250 ps |

Hva er klokkeperioden for hele datastien i denne 5-stegs samlebåndsmaskinen?`,
          fields: [
            { label: 'Klokkeperiode (ps)', answer: '305' },
          ],
          explain: String.raw`Alle steg må bli ferdige på én klokkeperiode. Fetch og Memory er de tregeste, med 305 ps hver.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Digitallogikknivået',
      context: String.raw`Kretsen har tre positivt flankestyrte D-vipper med utganger Q0, Q1 og Q2 fra venstre til høyre. Alle tre bruker CLK. Den siste Q-utgangen er B. For hver vippe er D-inngangen utgangen fra en OR-port med to AND-porter foran. Øvre AND-port får den respektive D0, D1 eller D2 og invertert L. Nedre AND-port får L og henholdsvis A, Q0 eller Q1.`,
      problems: [
        {
          id: '2.1',
          points: 2,
          topic: '4',
          kind: 'svar',
          q: String.raw`Hva kaller vi denne typen logikk?`,
          fields: [
            { label: 'Svar', answer: 'Sekvensiell logikk' },
          ],
          explain: String.raw`D-vippene lagrer tilstand mellom klokkeflankene, og utgangen avhenger av denne tilstanden.`,
        },
        {
          id: '2.2',
          points: 8,
          topic: '4',
          kind: 'forklar',
          q: String.raw`Hvilken funksjon utfører kretsen, i.e. hva gjør den overordnet? Forklar funksjonen til hvert av signalene A, B, CLK, D0, D1, D2 og L i kontekst av funksjonen til kretsen.`,
          answer: String.raw`Et 3-bits skiftregister med parallell innlasting. A er seriell inngang, B er seriell utgang, CLK er klokka, D0–D2 er de parallelle datainngangene, og L velger innlasting ved 0 og skift ved 1.`,
          explain: String.raw`På stigende CLK-flanke med L = 0 lastes D0, D1 og D2 samtidig. Med L = 1 tar vippene inn henholdsvis A, gammel Q0 og gammel Q1. B viser Q2.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Minne 1',
      context: String.raw`I figuren er to minnekomponenter koblet på en minnebuss til en 8-bits mikroprosessor. Det er også koblet på et akselerometer, «Accel».

Prosessoren har 16 adresselinjer, A0 til A15. Adresselinjene A0 til A9 er koblet til M1, A0 til A5 til M2. Figuren bruker «…» for å vise at også de mellomliggende linjene er koblet til. CPU, M1, M2 og Accel deler databussen.

- A11 er koblet til den aktivt lave chip select-inngangen på M1.
- Multiplekseren har select-linjene A15 og A14. Figuren merker ikke hvilken som er mest signifikant. Inngangene 0, 1, 2 og 3 er koblet til henholdsvis A12, A13, konstant 0 og konstant 1.
- Multiplekserens utgang er aktivt lav chip select for M2. Utgangen går også gjennom en XOR-port med A14. Resultatet av XOR er aktivt lav chip select for Accel.

Delspørsmålene er merket med 10 og 2 poeng, mens Inspera-feltet «Maks poeng» oppgir 10 for seksjonen.`,
      problems: [
        {
          id: '3.1',
          points: 10,
          topic: '3',
          kind: 'svar',
          q: String.raw`Skriv hele minnekartet i boksen under, på følgende format:

${'```'}
M1: 0x0000-0xABCD
M2: 0xEEEE-0xFFFF
...
${'```'}

Flere linjer i svaret ditt for samme enhet er OK.`,
          answer: String.raw`Med A15 som mest signifikante select-bit gir figuren følgende aktive adresseområder. Intervallene er inklusive.

| Enhet | Adresseområder |
|---|---|
| M1 | 0xh000–0xh7FF for hvert heksadesimale første siffer h fra 0 til F |
| M2 | 0x0000–0x0FFF, 0x2000–0x2FFF, 0x4000–0x5FFF, 0x8000–0xBFFF |
| Accel | 0x0000–0x0FFF, 0x2000–0x2FFF, 0x6000–0x7FFF, 0x8000–0xFFFF |`,
          explain: String.raw`M1 velges når A11 = 0, uavhengig av A15–A12. For select 00, 01, 10 og 11 er M2s chip select henholdsvis A12, A13, 0 og 1. Accel bruker samme verdi når A14 = 0 og invertert verdi når A14 = 1.

Sensorveiledningen godtar begge tolkninger av select-rekkefølgen. Den lister M1-intervallene til og med 0xE000–0xE7FF og oppgir 0x0000–0x0FFF, 0x2000–0x2FFF og 0x4000–0x5FFF for både M2 og Accel. Det utelater M1s siste speiling, M2s konstante 0-inngang for select 10 og effekten av XOR-porten for Accel.`,
        },
        {
          id: '3.2',
          points: 2,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Hva er en ulempe du kan se ut fra adressekartet med dette opplegget?`,
          answer: String.raw`Adresseområdene overlapper. Flere enheter kan bli valgt samtidig.`,
          explain: String.raw`Ved adresse 0 får alle tre lav chip select. Under lesing kan flere enheter da forsøke å drive samme databuss. Dessuten speiles interne adresser når høye adressebiter verken dekodes eller sendes til brikken.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Minne 2',
      context: String.raw`**Snutt 1**

${'```'}
for (j = 0; j < 4; j++)
    for (i = 0; i < 4; i++)
        x[i][j] = 10 * y[i][j];
${'```'}

**Snutt 2**

${'```'}
for (i = 0; i < 4; i++)
    for (j = 0; j < 4; j++)
        x[i][j] = 10 * y[i][j];
${'```'}

Du skal kjøre en av de to kodesnuttene over på en CPU som har et minnehierarki. Cachen er delt inn i blokker (også kalt linjer), og minne som blir hurtiglagret blir lagt i cachen i enheter av blokker.

- Cache-størrelsen er 16 floats, ett matrise-element er 1 float.
- Cachen er fullt assosiativ: en minneblokk kan være i alle cacheblokkene.
- Utkastelsesalgoritmen er LRU.
- Cachen er write-back og write-allocate: En skriving som bommer, allokerer blokken i cachen. En endret blokk skrives tilbake når den kastes ut.

Vi antar at kun x- og y-arrayene havner i cache. Cachen er tom når programmet starter. I C ligger elementene i samme rad etter hverandre i minnet.

Hint: Studer aksessmønsteret – se på adressene.`,
      problems: [
        {
          id: '4.1',
          points: 5,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Dersom cacheblokkene/linjene er 4 floats, hvilken av snuttene kjører du helst, og hvorfor?`,
          answer: String.raw`Snutt 2. Den har bedre romlig lokalitet.`,
          explain: String.raw`Med blokkjusterte matriser fyller én rad én blokk. Snutt 2 bruker hele raden før den går videre, og har 8 bom over de 32 tilgangene til x og y. Snutt 1 veksler mellom fire rader i begge matriser, altså åtte blokker. Med plass til bare fire blokker får den bom på alle 32 tilgangene.`,
        },
        {
          id: '4.2',
          points: 5,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Dersom cacheblokkene/linjene er 2 floats, hva kjører du, og hvorfor?`,
          answer: String.raw`Det er likegyldig for antallet cachebom under de tilsiktede forutsetningene.`,
          explain: String.raw`Cachen rommer nå åtte blokker. Med blokkjustering deler kolonne 0 og 1 en blokk i hver rad, og kolonne 2 og 3 deler en annen. Snutt 1 får plass til alle åtte blokkene som trengs for et kolonnepar i x og y. Snutt 2 bruker de samme to elementene i hver blokk etter hverandre. Begge bommer én gang per blokk, totalt 16 ganger.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Buss',
      context: String.raw`Bildet viser I2C-busstrafikken som resulterer etter at denne C-kodesnutten er kjørt:

${'```'}
uint32_t I2C_BASE = 0x40001200UL;
int main(void)
{
    uint8_t accel_addr = 0xC9;
    uint8_t recv_buf[2];
    I2C_MasterTransfer(accel_addr, recv_buf, I2C_BASE);
    return 0;
}
${'```'}

- Det finnes to fysiske linjer: en klokkelinje, SCL, og en data- og adresselinje, SDA.
- Transaksjonen starter når master drar SDA lav mens SCL er høy.
- SCL drives av master, og data avleses på stigende flanke. MSB kommer først.
- Første byte på SDA drives av master og består av adressen etterfulgt av en lesebit (1 for lesing, 0 for skriving).
- Hvert niende bit er en kvitteringsbit (ACK).

Diagrammet i tekstform, med avstandene målt i vilkårlige enheter langs figuren. Begge linjene starter høye. SDA veksler mellom lav og høy ved de oppgitte tidene, med første fall ved 0. Etter de 27 klokkeslagene holdes SCL lav til den går høy rundt t = 810, og SDA går høy rundt t = 827.

| Signal | Tidspunkter |
|---|---|
| SDA, alle overganger | 0, 23, 76, 131, 158, 211, 239, 273, 293, 319, 377, 404, 461, 514, 595, 623, 675, 827 |
| SCL, stigende flanker i transaksjonen | 28, 55, 82, 110, 137, 164, 191, 219, 246, 273, 301, 328, 355, 383, 410, 437, 464, 492, 519, 546, 574, 601, 628, 656, 683, 710, 737 |`,
      problems: [
        {
          id: '5.1',
          points: 3,
          topic: '3',
          kind: 'svar',
          q: String.raw`Hvilke byte får du tilbake fra akselerometeret?`,
          fields: [
            { label: 'Databyte 1', answer: '0x36' },
            { label: 'Databyte 2', answer: '0xEC' },
          ],
          explain: String.raw`De første åtte bitene gir 11001001 (0xC9), altså 7-bits adresse 0x64 og lesebit 1. Hopp over hver niende bit. Deretter leses ?0110110 og 11101100. Første databit er uklar fordi SDA skifter ved samme punkt som SCL stiger.

0xB6 er også mulig for første databyte. Sensorveiledningen oppgir adressen 0x64 og databytene 0x5B eller 0x1B, fulgt av 0xEC.`,
          outOfScope: 'I2C-protokoll og avlesning av busstrafikk fra tidligere pensum.',
        },
        {
          id: '5.2',
          points: 7,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Du merker at målingene er merkelig ustabile og varierer voldsomt selv om akselerometeret ligger helt i ro. Kan du se hva som er grunnen til dette fra timingdiagrammet?`,
          answer: String.raw`Enkelte dataflanker ligger for nær stigende klokkeflanker, slik at mottakeren kan lese feil bit.`,
          explain: String.raw`Rundt t = 273 stiger SDA samtidig som SCL i figuren. Rundt t = 464 stiger SCL bare noen få enheter etter at SDA har falt. Mottakeren trenger at data er stabile både før og etter flanken (oppsettstid og holdetid).`,
          outOfScope: 'Feilsøking av I2C-trafikk fra tidligere pensum.',
        },
      ],
    },
    {
      num: '6',
      title: 'Mikroarkitektur 1',
      context: uff2Datapath + String.raw`

I de følgende oppgavene skal du fylle ut feltene i mikroinstruksjonsordene. For A, B og C-feltene skal du skrive inn tallet for registeret som blir adressert, f.eks. 0 for PC, 4 for TIR, etc. Du skal ikke benytte binærtall i feltene som trenger flere bit. F.eks. i B-feltet skal du skrive inn 0 til 15 (ikke 0000 til 1111).

Merk: Det finnes ingen «udefinerte» verdier – du må fylle ut alle feltene for at digitallogikken skal fungere. Semikolon indikerer at instruksjonen inneholder flere operasjoner som utføres i samme mikroinstruksjon. Eventuelle antagelser kan føres opp i neste seksjon. Hvert rette felt gir 0,25 poeng.`,
      problems: [
        {
          id: '6.1',
          points: 3.25,
          topic: '4',
          kind: 'svar',
          q: String.raw`Oversett følgende mikroinstruksjon etter beste evne.

${'```'}
MAR = PC; RD
${'```'}`,
          fields: [
            { label: 'AMUX', answer: '0' },
            { label: 'COND', answer: '0' },
            { label: 'ALU', answer: '2' },
            { label: 'SH(IFTER)', answer: '0' },
            { label: 'MDR_WR', answer: '0' },
            { label: 'MAR_WR', answer: '1' },
            { label: 'RD', answer: '1' },
            { label: 'WR', answer: '0' },
            { label: 'ENC', answer: '0' },
            { label: 'C', answer: '1' },
            { label: 'B', answer: '0' },
            { label: 'A', answer: '5' },
            { label: 'ADDR', answer: '1' },
          ],
          explain: String.raw`B = 0 velger PC til B reg, og MAR_WR laster den verdien i MAR. RD aktiverer minneavlesing. A, C og ADDR har konkrete verdier i svaret, men de påvirker ikke operasjonen når ALU-resultatet ikke lagres og COND er 0.`,
          outOfScope: 'Mikroprogrammering av UFF2 fra tidligere pensum.',
        },
        {
          id: '6.2',
          points: 3.25,
          topic: '4',
          kind: 'svar',
          q: String.raw`${'```'}
MAR = PC; MDR = AC; WR
${'```'}`,
          fields: [
            { label: 'AMUX', answer: '0' },
            { label: 'COND', answer: '0' },
            { label: 'ALU', answer: '2' },
            { label: 'SH(IFTER)', answer: '0' },
            { label: 'MDR_WR', answer: '1' },
            { label: 'MAR_WR', answer: '1' },
            { label: 'RD', answer: '0' },
            { label: 'WR', answer: '1' },
            { label: 'ENC', answer: '0' },
            { label: 'C', answer: '0' },
            { label: 'B', answer: '0' },
            { label: 'A', answer: '1' },
            { label: 'ADDR', answer: '2' },
          ],
          explain: String.raw`PC går via B reg til MAR. AC går via A reg, AMUX og ALU-funksjon 2 til skiftenheten uten skift, og derfra til MDR. WR bestiller skriving til minne. Sensorveiledningen forutsetter at WR bruker verdiene som lastes i MAR og MDR av den samme mikroinstruksjonen.`,
          outOfScope: 'Mikroprogrammering av UFF2 fra tidligere pensum.',
        },
        {
          id: '6.3',
          points: 3.25,
          topic: '4',
          kind: 'svar',
          q: String.raw`${'```'}
IR = MDR
${'```'}`,
          fields: [
            { label: 'AMUX', answer: '1' },
            { label: 'COND', answer: '0' },
            { label: 'ALU', answer: '2' },
            { label: 'SH(IFTER)', answer: '0' },
            { label: 'MDR_WR', answer: '0' },
            { label: 'MAR_WR', answer: '0' },
            { label: 'RD', answer: '0' },
            { label: 'WR', answer: '0' },
            { label: 'ENC', answer: '1' },
            { label: 'C', answer: '3' },
            { label: 'B', answer: '5' },
            { label: 'A', answer: '1' },
            { label: 'ADDR', answer: '3' },
          ],
          explain: String.raw`AMUX velger MDR. ALU-funksjon 2 og SH = 0 slipper verdien uendret til C-bussen. ENC og C = 3 gjør at IR tar imot verdien.`,
          outOfScope: 'Mikroprogrammering av UFF2 fra tidligere pensum.',
        },
        {
          id: '6.4',
          points: 3.25,
          topic: '4',
          kind: 'svar',
          q: String.raw`Hint: ALU er ikke et register, det er en enhet – målet er å sende data gjennom ALU uten å ødelegge tilstanden til registrene og samtidig sette statusflaggene. Hoppet skal skje om TIR er negativ.

${'```'}
ALU = TIR; IF N GOTO 15
${'```'}`,
          fields: [
            { label: 'AMUX', answer: '0' },
            { label: 'COND', answer: '1' },
            { label: 'ALU', answer: '2' },
            { label: 'SH(IFTER)', answer: '0' },
            { label: 'MDR_WR', answer: '0' },
            { label: 'MAR_WR', answer: '0' },
            { label: 'RD', answer: '0' },
            { label: 'WR', answer: '0' },
            { label: 'ENC', answer: '0' },
            { label: 'C', answer: '0' },
            { label: 'B', answer: '5' },
            { label: 'A', answer: '4' },
            { label: 'ADDR', answer: '15' },
          ],
          explain: String.raw`A = 4 velger TIR. Med AMUX = 0 og ALU = 2 testes fortegnet til TIR uendret. COND = 1 velger hopp til ADDR ved N = 1. Ingen register- eller minneskriving er aktivert. Sensorveiledningen oppgir ALU = 1 sammen med B = 5, som ifølge figurens tabell ville beregnet TIR AND 0 og dermed aldri hoppet. ALU = 2 retter dette.`,
          outOfScope: 'Mikroprogrammering av UFF2 fra tidligere pensum.',
        },
      ],
    },
    {
      num: '7',
      title: 'Mikroarkitektur 2',
      context: uff2Datapath + String.raw`

Mikroarkitekturen i oppgave «Mikroarkitektur 1» (forrige oppgave om du går i rekkefølge) er som nevnt tegnet opp uten kontrollsti.`,
      problems: [
        {
          id: '7.1',
          points: 5,
          topic: '5',
          kind: 'forklar',
          q: String.raw`I tegningen finnes det spor av den manglende kontrollstien, blant annet signalene L0 og L1. Hva brukes disse kontrollsignalene til?`,
          answer: String.raw`Samlebåndsstyring. L0 og L1 styrer når A reg og B reg tar inn nye operander.`,
          explain: String.raw`A reg og B reg skiller registerlesingen fra ALU-trinnet. De kan holde tidligere operander mens en annen verdi ligger på bussene.`,
          outOfScope: 'Kontrollsignalene gjelder den mikroprogrammerte UFF2-datastien fra tidligere pensum.',
        },
        {
          id: '7.2',
          points: 5,
          topic: '4',
          kind: 'forklar',
          q: String.raw`Studer mikroinstruksjonen (merk deg at GOTO er en mikroinstruksjon) fra UFF2:

${'```'}
TIR = IR; GOTO 42
${'```'}

Hvilke 2 elementer i mikroarkitekturen må legges til i figuren for å kunne forklare hva mikroinstruksjonen faktisk gjør og hva den refererer til (hint: hva adresseres?)?`,
          answer: String.raw`Sensorveiledningen nevner mikroinstruksjonslageret og mikroinstruksjonsregisteret. Den godtar også varianter som peker på enheten for henting av mikroinstruksjoner.`,
          explain: String.raw`Samtidig som IR kopieres til TIR, velger styringen mikroadresse 42 for neste henting. Adressen gjelder mikroinstruksjonslageret. En mikroteller eller enhet for valg av neste mikroadresse må derfor kunne velge 42, og det hentede mikroinstruksjonsordet gir kontrollsignalene.`,
          outOfScope: 'Mikroprogrammering av UFF2 fra tidligere pensum.',
        },
        {
          id: '7.3',
          topic: '4',
          kind: 'forklar',
          q: String.raw`Her kan du skrive inn antagelser du gjorde i Mikroarkitektur oppgave 1 (forrige oppgave).`,
          answer: String.raw`Frivillig merknad til oppgave 6.`,
          explain: String.raw`For eksempel kan du oppgi at minneoperasjonen begynner etter at MAR og eventuelt MDR har tatt inn verdiene fra samme mikroinstruksjon.`,
          outOfScope: 'Mikroprogrammering av UFF2 fra tidligere pensum.',
        },
      ],
    },
    {
      num: '8',
      title: 'ISA-nivået (ARM ASM)',
      context: String.raw`Over ser du kode i ARM Thumb-2-ISA-en du har brukt i øvingene. Instruksjonssettet er vedlagt, for referanse.

ARM-referansekortet ligger i oppgave-PDF-en. Den separate Canvas-filen vedlegg-22.pdf inneholder et UFF3-utdrag.

${'```'}
.YAY:
    movs  r3, #0
    ldr   r1, [r3, #10]
.L4:
    ldr   r2, [r3]
    cmp   r1, r2
    beq   .L6
    adds  r3, r3, #4
    cmp   r3, #40
    bne   .L4
    b     .L3
.L6:
    mov   r0, r2
.L3:
    orr   r0, r0, #1
    bx    r0
${'```'}

Anta at minnet har følgende verdier:

| Adresse | Verdi |
|---|---|
| 0 | 0x34 |
| 1 | 0x72 |
| 2 | 0x13 |
| 3 | 0x77 |
| 4 | 0x42 |
| 5 | 0x18 |
| 6 | 0x81 |
| 7 | 0x85 |
| 8 | 0x33 |
| 9 | 0x45 |
| 10 | 0x77 |

LDR leser et ord fra adressen i klammer. CMP setter sammenligningsflaggene, BEQ og BNE hopper ved henholdsvis likhet og ulikhet, og B hopper ubetinget. ORR utfører bitvis OR. BX hopper til adressen i registeret med bit 0 fjernet. Bit 0 angir instruksjonstilstanden, med 1 for Thumb.`,
      problems: [
        {
          id: '8.1',
          points: 10,
          topic: '2',
          kind: 'forklar',
          q: String.raw`Hva er verdien til PC når koden er ferdig å kjøre? Forklar hvorfor.`,
          answer: String.raw`PC kan ikke bestemmes numerisk. Sensorveiledningen godtar PC = R0 med ukjent R0. Mer presist bruker BX adressen i R0 med bit 0 fjernet.`,
          explain: String.raw`Koden sammenligner verdien lest ved adresse 10 med verdiene lest ved 0, 4, 8, …, 36. Ved treff lastes R0 fra R2, ellers beholdes startverdien. ORR setter bit 0 slik at BX går til Thumb-kode. Med byteadressert minne mangler det både noen av bytene i ordet som starter på adresse 10 og flere senere minneverdier. Oppgaven angir heller ikke om en ujustert ordlesing fra adresse 10 er tillatt.`,
          outOfScope: 'ARM Thumb-2-assembly og BX. I dagens pensum brukes RISC-V.',
        },
      ],
    },
    {
      num: '9',
      title: 'Samlebånd',
      context: String.raw`En 1-kjerners samlebåndsprosessor klarer å kjøre 1 klokkesykel per instruksjon (sett bort fra cachebom).

Ved å profilere denne 1-kjerneprosessoren finner vi at det er 345 622 L1-bom i cachen på 10 000 000 aksesser.

Straffen for å bomme på cachen er 10 klokkesykler. Treff gir 1 sykel aksesstid.

En flerkjerneprosessor har en lignende L1-cache. Alle kjerner aksesserer et delt og sentralisert minne via den samme bussen. Konflikter håndteres med snooping og MSI-koherens.

Profilering viser at på denne flerkjerneprosessoren har vi 452 123 bom per 10 000 000 aksesser.

Aberet er at straffen for å bomme her er 14 sykler, mens et treff fremdeles har 1 sykel aksesstid.

Oppgaveteksten oppgir 5 poeng for spørsmålet, mens Inspera-feltet «Maks poeng» oppgir 10.`,
      problems: [
        {
          id: '9.1',
          points: 5,
          topic: '6',
          kind: 'svar',
          q: String.raw`Hvor mange klokkesykler per instruksjon (CPI) må du ha før det gir mening å droppe 1-kjerneprosessoren til fordel for flerkjerne?`,
          fields: [
            { label: 'Grunn-CPI', answer: '< 0,71' },
          ],
          explain: String.raw`Med lik klokkeperiode og én tilgang per instruksjon blir CPI for én kjerne $1+(345622/10^7)\cdot 10=1{,}345622$. Sammenlign med flerkjernes $X+(452123/10^7)\cdot14=X+0{,}6329722$. Det gir $X<0{,}7126498$. Sensorveiledningens mellomverdi 1,36 er feilavrundet.

Tilsvarende må effektiv CPI, inkludert cachebom, være under omtrent 1,35.`,
        },
      ],
    },
    {
      num: '10',
      title: 'Samlebånd 2',
      context: String.raw`I det følgende skal du anta en CPU som kjører et 5-stegs samlebånd. Den har 5 steg:

| Steg | Betydning |
|---|---|
| IF | Instruction Fetch: Instruksjonen hentes fra minne. |
| ID | Instruction Decode: Instruksjonen tolkes og dekodes. |
| EX | Execute: Instruksjonen blir utført (her skjer registeraksessene). |
| MEM | Memory: Her blir LOAD og STORE utført. |
| WB | Writeback: Her blir de utregnede (eller hentede) verdiene skrevet til registrene. |

Hver instruksjon passerer gjennom alle steg på samlebåndet. CPU-en har ingen fremoversending (forwarding). CPU-en har mulighet for å detektere avhengigheter og stoppe samlebåndet / sette inn bobler.

På adresse 41 i minnet ligger verdien 99. I register r1 ligger verdien 1. Tallene 0 til 5 identifiserer instruksjonene i svaret. Kun loop er en merkelapp i koden.

${'```'}
loop:
0: movs r0, #40
1: adds r3, r0, r1
2: ldr r1, [r3]
3: cmp r1, r3
4: bgt loop
5: adds r3, #1
${'```'}

MOVS setter r0 til 40, ADDS adderer, LDR laster verdien på adressen i r3, CMP sammenligner r1 med r3, og BGT hopper til loop hvis r1 var større enn r3 i sammenligningen.

Malen viser én kolonne per sykel. I, D, E, M og W angir stegene i rekkefølge. S angir stans/boble og F at instruksjonen forkastes ved tømming av samlebåndet.

${'```'}
    1  2  3  4  5  6  7  8  9 10 11 12 13 14 15
0:  I  D  E  M  W  -  -  -  -  -  -  -  -  -  -
1:  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
2:  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
3:  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
4:  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
5:  -  -  -  -  -  -  -  -  -  -  -  -  -  -  -
${'```'}`,
      problems: [
        {
          id: '10.1',
          points: 10,
          topic: '5',
          kind: 'svar',
          q: String.raw`I den følgende oppgaven skal du vise hvordan følgende program blir utført på dette samlebåndet. Kravet er at programmet blir utført korrekt.

Behold mellomrom mellom stegene. Bytt kun ut de strekene der en instruksjon faktisk blir behandlet eller er stoppet («stalled») – når instruksjonen er utført lar du resterende streker stå.

Den øverste linja er sykel-tallet, altså 1 indikerer den første sykelen, 2 indikerer den andre, etc. Kolonnen med 0:, 1:, etc., svarer til instruksjonene som vist over.`,
          answer: String.raw`Sensorveiledningen godtar ulike plasseringer av stans så lenge instruksjonene får riktige verdier og hoppet håndteres. Her er et samlebånd med ett instruksjonsopptak per sykel, WB-skriving før EX-lesing i samme sykel, og hopp avgjort i EX. Rad 0′ er første instruksjon på neste runde. F viser at det aktuelle steget forkastes ved slutten av sykelen.

${'```'}
    1  2  3  4  5  6  7  8  9 10 11 12 13 14 15
0:  I  D  E  M  W  -  -  -  -  -  -  -  -  -  -
1:  -  I  D  S  E  M  W  -  -  -  -  -  -  -  -
2:  -  -  I  S  D  S  E  M  W  -  -  -  -  -  -
3:  -  -  -  -  I  S  D  S  E  M  W  -  -  -  -
4:  -  -  -  -  -  -  I  S  D  E  M  W  -  -  -
5:  -  -  -  -  -  -  -  -  I  F  -  -  -  -  -
0′: -  -  -  -  -  -  -  -  -  -  I  D  E  M  W
${'```'}`,
          explain: String.raw`Instruksjon 1 venter på r0 fra 0, instruksjon 2 på r3 fra 1, og instruksjon 3 på r1 fra 2. I første runde blir r3 = 41 og r1 = 99. Med sammenligningsflagg klare ved slutten av EX tar BGT hoppet i sykel 10. Instruksjon 5 forkastes fra ID, og eventuell videre sekvensiell henting i IF forkastes også. Henting fra loop kan begynne i sykel 11. En løsning som venter lenger på flaggene eller stanser henting før hoppet, kan også være korrekt.`,
        },
      ],
    },
  ],
}

export default exam

import type { Exam } from '../types'

const combinationalCircuit = String.raw`A og B går inn i en NAND-port med utgang N. A og N går inn i en annen NAND-port, og B og N går inn i en tredje. Utgangene fra de to siste går inn i en fjerde NAND-port som gir C. N går også gjennom en inverter som gir D.`

const alu = String.raw`Figuren viser en ALU for 2-bits ord, med bit 1 som mest signifikante bit. Begge bittrinn har samme oppbygning.

- For hvert bittrinn i går Ai og ENAi gjennom en AND-port, og resultatet går gjennom en XOR-port med INVAi. Kall resultatet a. Bi og ENBi går gjennom en AND-port og gir b.
- Fire AND-porter, med de nødvendige inverterne på inngangene, dekoder F1 og F0 til de fire valgsignalene under. Bare ett valgsignal er 1 om gangen.
- De tre logiske grenene beregner a AND b, a OR b og NOT b med én port hver. Adderingsgrenen beregner først p = a XOR b og deretter s = p XOR innkommende mente. En AND-port per gren slipper resultatet gjennom når grenen er valgt. En felles OR-port gir Ri.
- Utgående mente beregnes av to AND-porter fulgt av en OR-port. Den ene AND-porten får a, b og valgsignalet for addisjon. Den andre får p, innkommende mente og samme valgsignal. W er innkommende mente til bit 0. Mente fra bit 0 går inn til bit 1, og mente ut fra bit 1 er M.

| F1 | F0 | Valgt gren |
|---|---|---|
| 0 | 0 | AND |
| 1 | 0 | OR |
| 0 | 1 | NOT b |
| 1 | 1 | Addisjon |`

const exam: Exam = {
  id: 'd22',
  title: 'Ordinær eksamen 2022',
  date: '2022-12-07',
  relevance: 3,
  about: 'Fritekst og tabeller. Uff3-datasti og ARM.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098889',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098890',
  },
  sections: [
    {
      num: '1',
      title: 'Ymse oppvarming',
      context: String.raw`Seksjonen gir 12 poeng totalt.`,
      problems: [
        {
          id: '1.1',
          topic: '2',
          kind: 'svar',
          q: String.raw`Anta at integeren 0xBADDF00D er lagret i et byteadressert lager (minne) i big-endian-format. Integeren blir så lest ut av en «little-endian»-prosessor og brukt i et program – hvilken verdi har integeren?`,
          fields: [
            { label: 'Svar', answer: '0x0DF0DDBA' },
          ],
          explain: String.raw`Fra lav til høy adresse ligger bytene BA, DD, F0 og 0D. En little-endian-prosessor tolker byten på laveste adresse som minst signifikant.`,
        },
        {
          id: '1.2',
          topic: '3',
          kind: 'svar',
          q: String.raw`Hvor mange ord kan du adressere med en 20-bits adressebuss?`,
          fields: [
            { label: 'Svar (ord)', answer: '1 048 576' },
          ],
          explain: String.raw`Hver av de 20 linjene kan ha to verdier. Oppgaven forutsetter her ett adresserbart ord per bitmønster.`,
        },
        {
          id: '1.3',
          topic: '3',
          kind: 'forklar',
          q: String.raw`Hva er rollen til instruksjonsdekodingsstadiet i en datamaskin? Trenger alle datamaskiner en instruksjonsdekoder?`,
          answer: String.raw`Dekodingsstadiet bestemmer instruksjonstypen og hvilke ressurser og operander instruksjonen trenger. En maskin med bare én instruksjon uten operander kan klare seg uten en instruksjonsdekoder.`,
          explain: String.raw`Når alle instruksjoner innebærer samme operasjon med de samme ressursene, kan styringen være fast.`,
        },
        {
          id: '1.4',
          topic: '7',
          kind: 'forklar',
          q: String.raw`En prosessor har 512 kjerner som hver har en separat L1-cache og et 8 GB stort hovedminne. Du skal skrive en flertrådet applikasjon som skal prosessere et 128 GB stort datasett. Det finnes ikke noe operativsystem.

Du deler opp datasettet slik at 4 kjerner jobber med samme del (kjerne 0, 1, 2 og 3 jobber med den første GB-en med data, 4, 5, 6, 7 med den andre, etc.). Etter at programmet er ferdigkjørt, er resultatet åpenbart fullt av feil.

Hvilke antagelser om minnehierarkiet kan du ha gjort som har ført til problemer?`,
          answer: String.raw`Du kan ha antatt at de private L1-hurtigbufferne er koherente, slik at de fire kjernene ser hverandres oppdateringer. Datasettet er også større enn hovedminnet, så programmet kan ikke anta at hele datasettet er tilgjengelig i RAM samtidig.`,
          explain: String.raw`Sensorveiledningen vektlegger koherens og samtidige tilganger til de samme dataene. Synkronisering og minnebarrierer kan ordne tilgangene. På maskinvare uten koherens kan programmet i tillegg trenge eksplisitt vedlikehold av hurtigbufferne eller en arbeidsdeling som unngår delte skrivbare blokker.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Digitallogikk',
      context: String.raw`Seksjonen gir 8 poeng totalt.

To D-vipper har felles klokke og reagerer på stigende flanke. Kall utgangene deres Q1 og Q2 fra venstre mot høyre. Første D-inngang får input AND out. Q1 går gjennom en inverter til andre D-inngang. out er OR av invertert Q1 og Q2.

A–H markerer intervallene rett etter de åtte første stigende flankene. input er først 0, går til 1 mens klokka er høy i B, faller til 0 mens klokka er høy i D og går til 1 igjen mens klokka er høy i F.

| Intervall etter flanken | A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|---|
| input ved flanken | 0 | 0 | 1 | 1 | 0 | 0 | 1 | 1 |`,
      problems: [
        {
          id: '2.1',
          topic: '4',
          kind: 'svar',
          q: String.raw`For hver av bokstavene A, B, C, D, E, F, G og H i figuren under (out), skriv tilstanden til out-signalet.

Antagelser:
Starttilstanden til de positivt flankestyrte flip-flop-ene er 0.`,
          fields: [
            { label: 'A', answer: '1' },
            { label: 'B', answer: '1' },
            { label: 'C', answer: '1' },
            { label: 'D', answer: '0' },
            { label: 'E', answer: '1' },
            { label: 'F', answer: '1' },
            { label: 'G', answer: '1' },
            { label: 'H', answer: '0' },
          ],
          explain: String.raw`Beregn begge D-inngangene fra tilstanden før flanken. Etter flanken er out 0 bare når (Q1, Q2) er (1, 0).`,
        },
        {
          id: '2.2',
          topic: '4',
          kind: 'svar',
          q: String.raw`Anta at flip-flop-ene i figuren over er del av en tilstandsmaskin. Hvor mange unike tilstander går denne tilstandsmaskinen gjennom i løpet av tidsperioden som er vist over?`,
          fields: [
            { label: 'Svar', answer: '4' },
          ],
          explain: String.raw`Tilstandene (Q1, Q2) før første flanke og deretter etter A–H er 00, 01, 01, 11, 10, 00, 01, 11, 10. Alle de fire mulige kombinasjonene forekommer.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Digitallogikk 2',
      context: String.raw`Seksjonen gir 5 poeng totalt.

I figuren ser du en SR-lås med S-inngangen lik 0, R-inngangen lik 0, «not Q» lik 1 (symbolet Q med strek) og Q lik 0. To krysskoblete NOR-porter danner låsen. Den øvre tar S og Q og gir «not Q». Den nedre tar R og «not Q» og gir Q.`,
      problems: [
        {
          id: '3.1',
          topic: '4',
          kind: 'forklar',
          q: String.raw`Forklar i korte trekk hva som skjer når vi setter S-inngangen til 1 og tilbake til 0. Inkluder tilstandene til Q og «not Q» i forklaringen din.`,
          answer: String.raw`Låsen settes. Q blir 1 og «not Q» blir 0. Verdiene beholdes når S går tilbake til 0.`,
          explain: String.raw`S = 1 tvinger utgangen fra den øvre NOR-porten til 0. Da har den nedre porten to nuller inn og gir Q = 1. Tilbakekoblingen fra Q holder «not Q» på 0 når S slippes.`,
        },
        {
          id: '3.2',
          topic: '4',
          kind: 'forklar',
          q: String.raw`a) Forklar hva som skjer når vi etter dette setter R til 1 og tilbake til 0. Inkluder tilstandene til Q og «not Q» i forklaringen din.

b) Hva skjer om vi setter både R og S til 1?`,
          answer: String.raw`a) Låsen nullstilles. Q blir 0 og «not Q» blir 1, også etter at R går tilbake til 0.

b) Begge utgangene tvinges til 0. Dette er den forbudte inngangskombinasjonen, og sluttverdien er udefinert hvis begge inngangene slippes samtidig.`,
          explain: String.raw`R = 1 tvinger Q til 0, så øvre NOR får to nuller og gir 1. Med R = S = 1 tvinges begge NOR-utgangene til 0. Ved samtidig frigivelse avgjør portforsinkelsene hvilken side som vinner, og låsen kan bli metastabil.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Kombinatorisk krets',
      context: combinationalCircuit,
      problems: [
        {
          id: '4.1',
          points: 5,
          topic: '3',
          kind: 'svar',
          q: String.raw`Fyll inn sannhetstabellen for kretsen over. Bruk 1 for sann og 0 for ikke sann.`,
          fields: [
            { row: 'A = 0, B = 0', label: 'C', answer: '0' },
            { row: 'A = 0, B = 0', label: 'D', answer: '0' },
            { row: 'A = 0, B = 1', label: 'C', answer: '1' },
            { row: 'A = 0, B = 1', label: 'D', answer: '0' },
            { row: 'A = 1, B = 0', label: 'C', answer: '1' },
            { row: 'A = 1, B = 0', label: 'D', answer: '0' },
            { row: 'A = 1, B = 1', label: 'C', answer: '0' },
            { row: 'A = 1, B = 1', label: 'D', answer: '1' },
          ],
          explain: String.raw`Inverteringen av NAND gir D = A AND B. De fire NAND-portene gir C = A XOR B.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Kombinatorisk krets',
      context: combinationalCircuit,
      problems: [
        {
          id: '5.1',
          points: 4,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Merk! Dette er samme krets som i forrige oppgave.

Hvilken funksjon har kretsen? Her er vi ikke ute etter en forklaring på de individuelle logiske portene – vi er ute etter en måte å tolke signalene C og D på, i sammenheng med inngangssignalene A og B – altså, hva gjør kretsen på et deskriptivt nivå?`,
          answer: String.raw`Kretsen teller antallet 1-ere i A og B, med D som mest signifikante bit og C som minst signifikante bit. Det er en halvadderer.`,
          explain: String.raw`Når A + B er 0, 1 eller 2, blir DC henholdsvis 00, 01 eller 10. C er sum og D er mente.`,
        },
      ],
    },
    {
      num: '6',
      title: '2-bit ALU 1',
      context: alu + String.raw`

W-inngangen er 0. Operand A består av A1 og A0 (A1 er MSB). Operand B består av B1 og B0 (B1 er MSB).

INVA1 er forhåndsutfylt med 1 for instruksjon 2.`,
      problems: [
        {
          id: '6.1',
          points: 9,
          topic: '3',
          kind: 'svar',
          q: String.raw`I denne oppgaven skal du sette opp inngangene til ALU-en, og beregne resultatene av følgende instruksjoner. Oversett instruksjonene så nøyaktig du får til.

Dersom en celle allerede er fylt ut, må du tilpasse resten av inngangene for at resultatet skal bli riktig.

${'```'}
1: A+B: A = 2, B = 3
2: (NOT A) OR B: A = 0, B = 1
3: A + (NOT B): A = 3, B = 0
${'```'}`,
          fields: [
            { row: '1', label: 'A1', answer: '1' },
            { row: '1', label: 'A0', answer: '0' },
            { row: '1', label: 'B1', answer: '1' },
            { row: '1', label: 'B0', answer: '1' },
            { row: '1', label: 'INVA1', answer: '0' },
            { row: '1', label: 'INVA0', answer: '0' },
            { row: '1', label: 'ENA1', answer: '1' },
            { row: '1', label: 'ENA0', answer: '1' },
            { row: '1', label: 'ENB1', answer: '1' },
            { row: '1', label: 'ENB0', answer: '1' },
            { row: '1', label: 'F1', answer: '1' },
            { row: '1', label: 'F0', answer: '1' },
            { row: '1', label: 'R1', answer: '0' },
            { row: '1', label: 'R0', answer: '1' },
            { row: '1', label: 'M', answer: '1' },
            { row: '2', label: 'A1', answer: '0' },
            { row: '2', label: 'A0', answer: '0' },
            { row: '2', label: 'B1', answer: '0' },
            { row: '2', label: 'B0', answer: '1' },
            { row: '2', label: 'INVA0', answer: '1' },
            { row: '2', label: 'ENA1', answer: '1' },
            { row: '2', label: 'ENA0', answer: '1' },
            { row: '2', label: 'ENB1', answer: '1' },
            { row: '2', label: 'ENB0', answer: '1' },
            { row: '2', label: 'F1', answer: '1' },
            { row: '2', label: 'F0', answer: '0' },
            { row: '2', label: 'R1', answer: '1' },
            { row: '2', label: 'R0', answer: '1' },
            { row: '2', label: 'M', answer: '0' },
            { row: '3', label: 'A1', answer: '0' },
            { row: '3', label: 'A0', answer: '0' },
            { row: '3', label: 'B1', answer: '1' },
            { row: '3', label: 'B0', answer: '1' },
            { row: '3', label: 'INVA1', answer: '1' },
            { row: '3', label: 'INVA0', answer: '1' },
            { row: '3', label: 'ENA1', answer: '1' },
            { row: '3', label: 'ENA0', answer: '1' },
            { row: '3', label: 'ENB1', answer: '1' },
            { row: '3', label: 'ENB0', answer: '1' },
            { row: '3', label: 'F1', answer: '1' },
            { row: '3', label: 'F0', answer: '1' },
            { row: '3', label: 'R1', answer: '1' },
            { row: '3', label: 'R0', answer: '0' },
            { row: '3', label: 'M', answer: '1' },
          ],
          explain: String.raw`Rad 1 gir $2+3=5$. I rad 2 inverteres A, og OR gir 11 uten mente. Sensorveiledningens tabell oppgir F1:F0 = 01 for rad 2, men dekoderen i figuren velger OR med 10.

I rad 3 kan operandene bytte plass på inngangene, slik at inverteringen av den fysiske A-inngangen gjør opprinnelig B = 00 til 11. Da gir addisjonen $3+3=6$. Sensorveiledningen godtar alternative resonnementer om NOT B. Innstillingene i veiledningens rad 3 med B1 = B0 = 0 og begge INVA koblet ut gir $3+0$ i den viste kretsen.`,
        },
      ],
    },
    {
      num: '7',
      title: '2 bit ALU 2',
      context: alu + String.raw`

Figuren er den samme som i oppgave 6. Seksjonen gir 3 poeng totalt.`,
      problems: [
        {
          id: '7.1',
          topic: '3',
          kind: 'svar',
          q: String.raw`Anta at det tar 0 sekunder å propagere koblinger, og 1 ns å propagere en logisk port i denne figuren. Hva er den verst tenkelige kritiske stien i figuren?`,
          answer: String.raw`Fra A0 eller ENA0 via menteberegningen i bit 0 til R1. Åtte porter gir 8 ns.`,
          explain: String.raw`Stien går gjennom AND, XOR for INVA0, XOR som danner p for bit 0, AND og OR for mente ut fra bit 0, XOR for summen i bit 1, AND for adderingsvalget og til slutt OR for R1.`,
        },
        {
          id: '7.2',
          topic: '3',
          kind: 'forklar',
          q: String.raw`Om du gjorde noen antagelser du ønsker å fortelle sensor om i forrige oppgave, skriv dem gjerne ned her.`,
          answer: String.raw`Frivillig merknad til oppgave 6.1.`,
          explain: String.raw`For eksempel kan du oppgi at operandene bytter fysiske innganger i rad 3 slik at signalet INVA kan brukes til å beregne NOT B.`,
        },
      ],
    },
    {
      num: '8',
      title: 'Cache',
      context: String.raw`Anta at vi har et minne og en direktemappet cache med følgende karakteristikker:

- Lageret er byteadresserbart.
- Minneadressene er 16 bits.
- Cachen har 8 rader (cachelinjer).
- Hver rad, eller cachelinje, har plass til 16 byte med data («blokker»).

Seksjonen gir 10 poeng totalt.`,
      problems: [
        {
          id: '8.1',
          topic: '6',
          kind: 'svar',
          q: String.raw`Hvor mange bits av adressen brukes til hhv. tag, index og «block offset»?`,
          fields: [
            { label: 'tag (bit)', answer: '9' },
            { label: 'index (bit)', answer: '3' },
            { label: 'block offset (bit)', answer: '4' },
          ],
          explain: String.raw`8 linjer krever $\log_2 8=3$ indeksbiter. 16 byte per linje krever $\log_2 16=4$ biter til blokkforskyvningen. De $16-3-4=9$ øvrige bitene er tag.`,
        },
        {
          id: '8.2',
          topic: '6',
          kind: 'svar',
          q: String.raw`De følgende adresseaksessene brukes til å slå opp i lager («minne»). Hurtigbufferen (cachen) er i utgangspunktet tom. For hver adresse skal du skrive tag, index og om det er en cachebom eller ikke. Skriv 0 for bom, og 1 for treff.

${'```'}
0010 1101 1011 0011
0000 0110 1111 1100
0010 1101 1011 1000
1010 1010 1010 1011
${'```'}

Fyll inn svaret på følgende måte: For hver adresse, skriv tag, index, block offset, bom/treff i cachen som er diskutert over. Del opp adressene som «vanlig»: de første n bitene til tag, de neste til index og til slutt antall block offset-bits.`,
          fields: [
            { row: '0010 1101 1011 0011', label: 'tag', answer: '001011011' },
            { row: '0010 1101 1011 0011', label: 'index', answer: '011' },
            { row: '0010 1101 1011 0011', label: 'block offset', answer: '0011' },
            { row: '0010 1101 1011 0011', label: 'bom/treff', answer: '0' },
            { row: '0000 0110 1111 1100', label: 'tag', answer: '000001101' },
            { row: '0000 0110 1111 1100', label: 'index', answer: '111' },
            { row: '0000 0110 1111 1100', label: 'block offset', answer: '1100' },
            { row: '0000 0110 1111 1100', label: 'bom/treff', answer: '0' },
            { row: '0010 1101 1011 1000', label: 'tag', answer: '001011011' },
            { row: '0010 1101 1011 1000', label: 'index', answer: '011' },
            { row: '0010 1101 1011 1000', label: 'block offset', answer: '1000' },
            { row: '0010 1101 1011 1000', label: 'bom/treff', answer: '1' },
            { row: '1010 1010 1010 1011', label: 'tag', answer: '101010101' },
            { row: '1010 1010 1010 1011', label: 'index', answer: '010' },
            { row: '1010 1010 1010 1011', label: 'block offset', answer: '1011' },
            { row: '1010 1010 1010 1011', label: 'bom/treff', answer: '0' },
          ],
          explain: String.raw`Del adressene i 9, 3 og 4 bit. Tredje tilgang treffer fordi første tilgang hentet blokken med samme indeks og tag, og andre tilgang brukte en annen linje. Siste blokkforskyvning er 1011. Sensorveiledningen har mistet ett siffer der.`,
        },
      ],
    },
    {
      num: '9',
      title: 'Buss',
      context: String.raw`En boks merket Arbiter er koblet til fem I/O-enheter, nummerert 1 til 5. En felles Bus request-linje kobler alle fem enhetene til Arbiter, med pil inn mot Arbiter. Bus grant går fra Arbiter inn til enhet 1, fra enhet 1 til enhet 2 og videre på samme måte til enhet 5.

Seksjonsoverskriften oppgir 9 poeng, mens Inspera-feltet «Maks poeng» oppgir 6.`,
      problems: [
        {
          id: '9.1',
          topic: '3',
          kind: 'svar',
          q: String.raw`Er bussarbitreringsmekanismen i denne figuren sentralisert?`,
          fields: [
            { label: 'Svar', answer: 'Ja' },
          ],
          explain: String.raw`Den sentrale arbitratoren gir tilgang gjennom Bus grant-signalet.`,
          outOfScope: 'Bussarbitrering etter opplegget i tidligere pensum.',
        },
        {
          id: '9.2',
          topic: '3',
          kind: 'forklar',
          q: String.raw`Hvordan spør I/O-enhetene («I/O devices») om tilgang til bussen?
Er det mulig for bussarbitreringsmekanismen å vite hvor mange som spør om bussen?
Hvordan blir I/O-enhetene prioritert i denne mekanismen?`,
          answer: String.raw`Enheten aktiverer den felles Bus request-linjen. Linjen forteller at minst én enhet spør om tilgang. Enheten nærmest arbitratoren i kjeden har høyest prioritet.`,
          explain: String.raw`Forespørslene kombineres på en felles linje (wired OR). Bus grant sendes gjennom enhetene i rekkefølge. Den første enheten i kjeden som har bedt om bussen, tar tilgangen.`,
          outOfScope: 'Bussarbitrering etter opplegget i tidligere pensum.',
        },
        {
          id: '9.3',
          topic: '3',
          kind: 'svar',
          q: String.raw`Hva kalles mekanismen i figuren?`,
          fields: [
            { label: 'Svar', answer: 'Daisy chaining' },
          ],
          explain: String.raw`Tildelingssignalet føres fra én enhet til den neste i en kjede.`,
          outOfScope: 'Bussarbitrering etter opplegget i tidligere pensum.',
        },
      ],
    },
    {
      num: '10',
      title: 'Uff3 mikroarkitektur',
      context: String.raw`Du er innleid konsulent, og skal hjelpe til med ferdigstillingen av Uff3 – en 2-stegs samlebåndsarkitektur (pipeline). Dokumentasjonen av arkitekturen er noe mangelfull, og det er noen løse tråder her og der. Gjør de antagelsene du må for at oppgavene skal kunne løses.

Kontrollenheten er ikke synlig. De røde linjene i figuren går til eller fra denne enheten. De fleste oppgavene kan løses uavhengig av hverandre. Seksjonsoverskriften oppgir 27 poeng, mens Inspera og sensorveiledningen oppgir 25.

**Datasti**

- PC adresserer instruksjonsminnet. Instruksjonsordet lagres i IR, og PC + 4 lagres i PC_pl i samme samlebåndsskille.
- En adder får PC_pl og feltet IR[m:n]. Den tegnede signallinjen går fra adderen via boksen X til PC-multiplekserens inngang 1. Rekkefølgen rundt X i figuren og sensorveiledningen spriker.
- Registerbankens utgang Ra_data går også til en OR-port som reduserer alle 32 bit til signalet Z. Med porten tegnet slik er Z = 1 når Ra_data er ulik null.
- ALU-resultatet adresserer dataminnet. Rb_data går til minneporten for skrivedata. mem_wr_enable styrer skriving til dataminnet, og reg_wr_enable styrer skriving til registerbanken. alu_func velger ALU-operasjon.

| Signal | Inngang 0 | Inngang 1 | Inngang 2 | Multiplekserens utgang |
|---|---|---|---|---|
| pc_sel | PC + 4 | Hoppsti gjennom X | Ikke tilkoblet | Neste PC |
| rb_sel | IR[15:11] | IR[25:21] | | Rb_addr |
| wr_addr_sel | IR[25:21] | 0xF | | wr_addr |
| a_sel | Ra_data | Ikke tilkoblet | | ALU-inngang A |
| b_sel | Rb_data | IR[15:0] | | ALU-inngang B |
| wr_reg_sel | PC_pl | Rd_data fra dataminnet | ALU-resultat | wr_data |

Ra_addr er koblet direkte til IR[20:16].

**Utdrag av ISA-en fra det innebygde Uff3-vedlegget**

| Instruksjon | [31:26] | [25:21] | [20:16] | [15:0] | Beskrivelse |
|---|---|---|---|---|---|
| ADD Ra, konstant, Rc | 100110 | Rc | Ra | Rb i [15:11] | Registerverdiene Ra og Rb adderes, og 32-bits summen skrives til Rc. Navnet viser til en konstant, men layouten og beskrivelsen bruker Rb. |
| CMPEQ Ra, konstant, Rc | 100110 | Rc | Ra | Konstant | Skriv 0 til Rc ved likhet. Andre verdier tolkes som ulikhet. |
| BF Ra, konstant, Rc | 011100 | Rc | Ra | Konstant | Dersom Ra er ulik 0, sett PC til PC + 4 + fortegnsutvidet konstant. PC skrives til Rc. |

| alu_func | Resultat |
|---|---|
| 0x0 | 0 |
| 0x1 | A + B |
| 0x2 | A − B |
| 0x3 | A AND B |
| 0x4 | A OR B |
| 0x5 | A XOR B |
| 0x6 | 0 når A = B, ellers 1 |`,
      problems: [
        {
          id: '10.1',
          topic: '5',
          kind: 'svar',
          q: String.raw`Fortell hvordan kontrollsignalene må settes opp for å utføre instruksjonen CMPEQ, spesifisert i vedlegget.`,
          fields: [
            { label: 'pc_sel', answer: '0' },
            { label: 'a_sel', answer: '0' },
            { label: 'b_sel', answer: '1' },
            { label: 'alu_func', answer: '0x6' },
            { label: 'wr_addr_sel', answer: '0' },
            { label: 'reg_wr_enable', answer: '1' },
            { label: 'wr_reg_sel', answer: '2' },
            { label: 'mem_wr_enable', answer: '0' },
          ],
          explain: String.raw`Ra_data og konstantfeltet går til ALU-en. Resultatet går tilbake til Rc. PC velger vanlig videreføring, og dataminnet skal ikke skrives.

rb_sel påvirker ikke utfallet. Sensor godtar også alu_func = 0x2.`,
        },
        {
          id: '10.2',
          topic: '2',
          kind: 'forklar',
          q: String.raw`Dersom du ikke hadde spesialinstruksjonen for sammenligning, kunne du likevel utført CMPEQ slik ISA beskriver? I så fall hvordan?`,
          answer: String.raw`Ja, hvis du kan bruke en subtraksjon med samme operander og lagre differansen i Rc. Den blir 0 ved likhet og ulik 0 ellers.`,
          explain: String.raw`Det oppgitte ISA-utdraget inneholder ingen egen SUB-instruksjon. Sensor godtar et resonnement som bruker subtraksjon dersom den tilgjengeliggjøres gjennom det øvrige instruksjonssettet eller som ALU-valg for CMPEQ.`,
        },
        {
          id: '10.3',
          topic: '5',
          kind: 'forklar',
          q: String.raw`Et naturlig neste steg etter en sammenligning er å utføre et hopp basert på sammenligningen.

Forklar hvordan kontrollsignalene må settes opp for å utføre instruksjonen BF.
Anta at forrige instruksjon var mellom 2 ulike tall.
Anta at kontrollenheten (ikke vist) vil sjekke flagget Z for å sette opp kontrollsignalene riktig.`,
          answer: String.raw`${'```'}
pc_sel: 1
wr_addr_sel: 0
wr_reg_sel: 0
reg_wr_enable: 1
mem_wr_enable: 0
${'```'}`,
          explain: String.raw`Forrige CMPEQ skrev en verdi ulik null. Forutsatt at BF leser dette registeret som Ra, gir OR-porten Z = 1 og hoppet tas. PC_pl, som inneholder instruksjonens PC + 4, skrives til Rc. ALU- og B-valgene påvirker ikke dette utfallet.`,
        },
        {
          id: '10.4',
          topic: '5',
          kind: 'svar',
          q: String.raw`Hva skal stå i stedet for [m:n] i figuren?`,
          fields: [
            { label: 'Svar', answer: '[15:0]' },
          ],
          explain: String.raw`I BF-formatet ligger hoppets forskyvning i de 16 minst signifikante bitene av instruksjonen.`,
        },
        {
          id: '10.5',
          topic: '5',
          kind: 'forklar',
          q: String.raw`Hva skjer i boksen merket med en X i figuren?`,
          answer: String.raw`Sensorveiledningen forventer fortegnsutvidelse til 32 bit.`,
          explain: String.raw`Konstantfeltet [15:0] er 16 bit. For å få PC + 4 + forskyvning må fortegnsbiten kopieres til de øvre 16 bitene før addisjonen. Figuren plasserer X etter adderen, men den tilsiktede fortegnsutvidelsen gjelder konstanten på inngangen.`,
        },
        {
          id: '10.6',
          topic: '5',
          kind: 'forklar',
          q: String.raw`Vurder instruksjonssekvensen:

${'```'}
CMPEQ(r5, 0x100, r1)
BF(r0, 0x12)
${'```'}

Finnes det noen arkitekturmessige problemer som hindrer oss i å utføre denne sekvensen korrekt, og hvordan kan den i så fall løses?`,
          answer: String.raw`Sensorveiledningen peker på datafare ved en tilsiktet RAW-avhengighet og på problemet med at instruksjoner kan være hentet fra feil sti ved hopp. Tiltakene er å vente på eller videresende sammenligningsresultatet der det trengs, og å forkaste feilaktig hentet instruksjon når hoppet tas.`,
          explain: String.raw`I sekvensen slik den står, skriver CMPEQ til r1, mens BF leser r0, og destinasjonsregisteret til BF mangler. For å hoppe på grunnlag av sammenligningen må BF lese r1 og ha et spesifisert Rc. En NOP eller en maskinvarestans kan gi registerverdien tid til å bli klar dersom skrivingen kommer etter lesingen. Tømming av samlebåndet håndterer kontrollfaren. Sensor godtar begrunnede antagelser om den ufullstendige BF-instruksjonen.`,
        },
        {
          id: '10.7',
          topic: '5',
          kind: 'forklar',
          q: String.raw`Det er et ønske om å implementere registerindirekte adressering på 1 sykel. BFREG. Hva må, om noe, endres i arkitekturen for å oppnå denne instruksjonen?

Instruksjonen ser slik ut:

${'```'}
BFREG Ra, Rb, Rc
${'```'}

Beskrivelse: Dersom Ra inneholder 0, sett PC til verdien lagret i Rb. Lagre (gammel) PC + 4 i Rc.`,
          answer: String.raw`Koble Rb_data til den ledige inngang 2 på PC-multiplekseren. Kontrollen velger den ved oppfylt hoppvilkår. PC_pl kan allerede skrives til Rc gjennom inngang 0 på wr_reg_sel.`,
          explain: String.raw`Datastien må hente registerinnholdet via Rb_data. Registerfeltet i IR er bare registernummeret. Sensorveiledningen godtar også en sti fra utgangen på wr_reg_sel til PC-multiplekseren hvis ALU-en kan sende B uendret gjennom. En slik delt sti må samtidig la Rc få PC + 4.`,
        },
        {
          id: '10.8',
          topic: '5',
          kind: 'forklar',
          q: String.raw`Ulike varianter av avbrudd («interrupts») må håndteres av arkitekturen. Spesialregisteret 0xF benyttes i den forbindelse. Hva kan være rollen til dette registeret?`,
          answer: String.raw`Register 0xF kan lagre PC-verdien som avbruddsrutinen skal returnere til.`,
          explain: String.raw`Kontrollenheten kan velge register 0xF med wr_addr_sel ved avbrudd. Ved retur brukes den lagrede adressen til å gjenoppta programmet. Sensorveiledningen godtar også begrunnede forslag om lagring av annen programtilstand.`,
        },
      ],
    },
    {
      num: '11',
      title: 'ARM assembly',
      context: String.raw`Figuren over viser minnekartet for et byteadressert datamaskinsystem. I tillegg vises verdiene til de 2 korresponderende sensorene. Hver sensor har altså 8 verdier lagret, som kan leses ut med det riktige offsettet.

Displayet kan programmeres ved å skrive individuelle byte til det minnemappede byteadresserte grafikkminnet, som vist i minnekartet. Hver byte skrevet dukker opp som det tilsvarende heksadesimale symbolet i displayet som har plass til 32 symboler.

Programmet er skrevet i ARM-assembleren brukt i øvingene, og mot tilsvarende arkitektur. Seksjonen gir 10 poeng totalt.

| Startadresse | Sluttadresse | Område |
|---|---|---|
| 0x0001_0000 | 0x0003_FFFF | RAM |
| 0x1004_0000 | 0x1004_0FFF | ROM |
| 0x2000_2000 | 0x2000_201F | Sensor Array 1 |
| 0x2000_2020 | 0x2000_203F | Sensor Array 2 |
| 0x2000_5000 | 0x2000_5010 | GPIO |
| 0x3000_0000 | 0x3000_0100 | Display |

| Forskyvning | Sensor Array 1 | Sensor Array 2 |
|---|---|---|
| 0x00 | 0x21 | 0xAD |
| 0x04 | 0x52 | 0xDE |
| 0x08 | 0x0F | 0xBE |
| 0x0C | 0xF2 | 0xAD |
| 0x10 | 0x23 | 0x00 |
| 0x14 | 0x44 | 0xF0 |
| 0x18 | 0xA4 | 0xAF |
| 0x1C | 0xF0 | 0x0D |

${'```'}
    ldr r0, =0x20002000
    ldr r2, =0x30000000
    mov r1, #0x0
foo
    lsl r4, r1, #0x2
    ldr r3, [r0, r4]
    mvn r3, r3
    and r3, r3, #0xFF
    str r3, [r2, r4]

    add r1, r1, #0x1
    cmp r1, #0x4
    bne foo
bar
    b   bar
${'```'}

ARM-notasjon: LDR med =konstant laster konstanten, LDR med klammer leser et ord fra den angitte adressen, og STR lagrer et ord. STRB er bytevarianten av STR. LSL er logisk venstreskift og MVN er bitvis NOT. CMP setter flagg for BNE, som hopper ved ulikhet. B hopper alltid.`,
      problems: [
        {
          id: '11.1',
          topic: '2',
          kind: 'svar',
          q: String.raw`Hva er verdien i Display-minnet etter at kodesnutten over har kjørt?`,
          fields: [
            { label: 'Forskyvning 0', answer: '0x000000DE' },
            { label: 'Forskyvning 4', answer: '0x000000AD' },
            { label: 'Forskyvning 8', answer: '0x000000F0' },
            { label: 'Forskyvning 12', answer: '0x0000000D' },
          ],
          explain: String.raw`Koden leser 0x21, 0x52, 0x0F og 0xF2 fra Sensor Array 1. MVN inverterer alle bit, og AND med 0xFF beholder den laveste byten. Ved little-endian ligger DE, AD, F0 og 0D hver på laveste adresse i sitt ord, med tre nullbyte etter hver verdi.

Sensorveiledningen oppgir DEADF0D eller DEADF00D.`,
          outOfScope: 'ARM-assembly. I dagens pensum brukes RISC-V.',
        },
        {
          id: '11.2',
          topic: '2',
          kind: 'forklar',
          q: String.raw`Hva er grunnen til at vi må kjøre instruksjonen LSL?`,
          answer: String.raw`For å gange indeksen med 4 og få riktig byteforskyvning ved lesing av sensorenes 32-bits ord.`,
          explain: String.raw`LSL med 2 gir forskyvningene 0, 4, 8 og 12 for indeksene 0 til 3.`,
          outOfScope: 'ARM-assembly. I dagens pensum brukes RISC-V.',
        },
        {
          id: '11.3',
          topic: '2',
          kind: 'forklar',
          q: String.raw`Ved å observere displayet ser du at programmereren har gjort noe muffens – kun ett av tegnene er synlige. Hva kan problemet være, og hvordan ville du løst det?`,
          answer: String.raw`Sensorveiledningen peker på at STR skriver hele ord, mens displayet forventer de fire verdiene i påfølgende byte. Pakk verdiene i ett ord med skift og OR, eller lagre én byte av gangen med STRB på adresse r2 + r1.`,
          explain: String.raw`Koden bruker r4 = 4 × r1 til både lesing og skriving. Det er riktig for sensorordene, men sprer tegnene i displayminnet. Ved little-endian gir det pakkede ordet 0x0DF0ADDE rekkefølgen DE, AD, F0, 0D på stigende adresser. Den oppgitte displaybeskrivelsen forklarer ikke i seg selv hvorfor nøyaktig ett tegn er synlig.`,
          outOfScope: 'ARM-assembly. I dagens pensum brukes RISC-V.',
        },
      ],
    },
  ],
}

export default exam

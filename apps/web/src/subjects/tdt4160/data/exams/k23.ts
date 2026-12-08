import type { Exam } from '../types'

const exam: Exam = {
  id: 'k23',
  title: 'Kontinuasjonseksamen 2023',
  date: '2023-08-11',
  relevance: 3,
  about: 'Korte svar: buss, mikroarkitektur, samlebånd, virtuelt minne og ARM.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098886',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098887',
    attachment: 'https://ntnu.instructure.com/courses/24542/files/1098888',
  },
  sections: [
    {
      num: '1',
      title: 'Potpurri – kortsvar',
      context: String.raw`Dei følgjande oppgåvene kan besvarast kort og konsist. Det vert ikkje gjeve bonuspoeng for dryge forklaringar.`,
      problems: [
        {
          id: '1.1', points: 2, topic: '6', kind: 'forklar',
          q: String.raw`Forklar kort adresse i kontekst av datamaskiner. Gjev 2 døme på bruk på tvers av ulike abstraksjonsnivå.`,
          answer: String.raw`På fysisk nivå representeres en adresse av høye og lave spenninger på adressebussen. På ISA-nivå er den en verdi som identifiserer for eksempel et register eller en plass i minnet.`,
        },
        {
          id: '1.2', points: 2, topic: '6', kind: 'forklar',
          q: String.raw`Kva er motivasjonen bak sideinndelt minne («paging»)?`,
          answer: String.raw`Bare de aktive sidene til en prosess trenger å ligge i fysisk minne. Flere prosessers arbeidssett får dermed plass samtidig. Like store sider og rammer fjerner ekstern fragmentering, og programmer kan se et sammenhengende virtuelt adresserom selv om sidene ligger spredt fysisk.`,
        },
        {
          id: '1.3', points: 2, topic: '6', kind: 'forklar',
          q: String.raw`Kva er thrashing (orsak, ikkje noko godt norsk ord for dette)?`,
          answer: String.raw`Thrashing er vedvarende inn- og utbytting av sider fordi prosessenes samlede aktive arbeidssett er større enn det tilgjengelige fysiske minnet.`,
          explain: String.raw`En prosess trenger raskt en side som nettopp ble kastet ut. Den må hente inn siden på nytt og kaste ut en annen aktiv side, slik at mønsteret gjentar seg.`,
        },
        {
          id: '1.4', points: 2, topic: '6', kind: 'forklar',
          q: String.raw`Kva er motivasjonen for å nytta hurtigbuffer («caching»)?`,
          answer: String.raw`Raskt minne er dyrt per bit. En liten, rask hurtigbuffer foran et større, billigere og tregere minne reduserer gjennomsnittlig aksesstid uten å gjøre hele minnet like dyrt som hurtigbufferen.`,
        },
        {
          id: '1.5', points: 2, topic: '6', kind: 'forklar',
          q: String.raw`Kvifor fungerer cacher? Kva prinsipp ligg til grunn for cache sin effektivitet?`,
          answer: String.raw`Lokalitet i tid og rom. Nylig brukte data blir ofte brukt igjen, og adresser nær en nylig aksessert adresse blir ofte brukt snart. En hurtigbuffer beholder nylig hentede blokker med flere naboobjekter.`,
        },
        {
          id: '1.6', points: 2, topic: '6', kind: 'svar',
          q: String.raw`Ein direktemappa («direct mapped») cache på 1 kB nyttar 16-bits byteadresser, 8 byte cache-linjer. Kva er storleiken på høvesvis tag, index og offset?`,
          fields: [
            { label: 'tag (bit)', answer: '6' },
            { label: 'index (bit)', answer: '7' },
            { label: 'offset (bit)', answer: '3' },
          ],
          explain: String.raw`8 byte per linje gir 3 offsetbit. 1024 byte delt på 8 byte per linje gir 128 linjer og 7 indeksbit. Da gjenstår $16-7-3=6$ tagbit.`,
        },
        {
          id: '1.7', points: 2, topic: '2', kind: 'forklar',
          q: String.raw`Kva er ein pseudoinstruksjon i ARM assembler?`,
          answer: String.raw`En assemblerkonstruksjon uten egen maskinkode. Assembleren oversetter den til en ordinær instruksjon eller en sekvens av instruksjoner.`,
          outOfScope: 'Oppgaven spør om ARM-assembler. Dagens pensum bruker RISC-V.',
        },
        {
          id: '1.8', points: 2, topic: '2', kind: 'forklar',
          q: String.raw`Kva avgjer lengda på ein streng («string») i C?`,
          answer: String.raw`Tell tegn fra adressen til første tegn frem til første nullbyte (\0). Nullterminatoren regnes ikke med i lengden.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Buss og digitallogikk',
      context: String.raw`Figuren viser en CPU koblet til en felles databuss, med åtte adresseledninger A0–A7 (A0 er minst signifikant), klokkeline og write-line. RAM1, RAM2 og ROM deler datalinjene via sine D-porter. En aktivert RAM driver data når W = 0 og mottar data når W = 1. ROM driver data når EN = 1. Begge W-inngangene er koblet til write-linjen.

| Enhet | Adresseledninger til brikken | EN-kobling |
|---|---|---|
| RAM1 | A2 og A5 | A2 og A5 går til en XOR-port som driver EN |
| RAM2 | A0–A7 | A5 går direkte til EN |
| ROM | A0–A7 | A6 og A7 går til en NOR-port. Utgangen derfra og A5 går inn i en AND som driver EN |

Hver adresseledning, EN og W er på ett bit. Databussens bredde er ikke angitt.`,
      problems: [
        {
          id: '2.1', points: 5, topic: '3', kind: 'svar',
          q: String.raw`Skriv ned adressekartet til bussen.`,
          fields: [
            { label: 'ROM', answer: '001XXXXX' },
            { label: 'RAM1, mønster 1', answer: 'XX1XX0XX' },
            { label: 'RAM1, mønster 2', answer: 'XX0XX1XX' },
            { label: 'RAM2', answer: 'XX1XXXXX' },
          ],
          explain: String.raw`RAM1 aktiveres ved ulike verdier på A5 og A2. RAM2 krever A5 = 1. ROM krever A7 = A6 = 0 og A5 = 1. Det gir 001X XXXX (0x20–0x3F) fra figuren. Fasiten oppgir 0x20–0x2F, som i tillegg ville krevd A4 = 0. Sensor godtar adressemønster, fullstendig adressekart eller en forklaring av hva som aktiverer RAM1.`,
        },
        {
          id: '2.2', points: 5, topic: '3', kind: 'forklar',
          q: String.raw`Bussen innehar problem. Kva er problema, og kvifor?`,
          answer: String.raw`Adressedekodingen er fragmentert, og flere enheter kan velges av samme adresse. Når W = 0, kan flere valgte enheter drive samme datalinjer samtidig. Ulike verdier på én linje gir busskonflikt.`,
          explain: String.raw`Ved 0x20 er A5 = 1 og A2, A6, A7 = 0. Dermed er alle tre EN-signalene aktive. Diagrammet kobler også alle adressebit til RAM2 og ROM selv om noen bit er bundet av EN-vilkåret.`,
        },
        {
          id: '2.3', points: 3, topic: '3', kind: 'forklar',
          q: String.raw`Kan einingar på bussen skrive og lese kvarandre, via bussen? Kvifor, og eventuelt korleis?`,
          answer: String.raw`Ja, for eksempel kan ROM drive databussen mens en RAM skriver fra bussen. CPU må velge en adresse som aktiverer ønskede enheter, sette W = 1 og selv la være å drive datalinjene.`,
          explain: String.raw`Ved 0x24 er A5 = A2 = 1, så RAM1 er deaktivert. ROM og RAM2 er aktive, og W = 1 lar ROM være eneste driver mens RAM2 mottar data. De to RAM-brikkene har felles W, så denne styringen setter dem ikke i motsatt retning samtidig.`,
          outOfScope: 'Direkte overføring mellom enheter på en delt buss hører til det tidligere bussopplegget.',
        },
      ],
    },
    {
      num: '3',
      title: 'Mikroarkitektur',
      context: String.raw`Gruff 8 har følgende instruksjoner.

| Instruksjon | Beskrivelse |
|---|---|
| BLT Ra, Rb, Rc | Hvis Ra < Rb, sett PC = Rc |
| SUB Ra, Rb, Rc | Ra = Rb − Rc |
| ADD Ra, Rb, Rc | Ra = Rb + Rc |

PC er register 15 i registerbank A. Hver instruksjon skal utføres på én klokkesykel. Minnet krever ingen ekstra ventesykler. Med adresse og lesesignal på plass er data tilgjengelige innen neste klokkeflanke. Minnet er 64 KiB og byteadressert, med 16-bits dataporter. Tall representeres med fortegn i MSB og størrelsen i resten av bitene.

Kontrollblokken inneholder et instruksjonsregister med instruksjonsord fra Mem_Out. Figurens utdrag viser ingen fast oppdeling av instruksjonsbit i felt. Registerbankene A og B er hver på 32 × 8 bit. Hver bank har én adresseport for både lesing og skriving. Reg_A og Reg_B går til ALU, og Reg_B går også til minneporten Data inn. ALU_Out går til minnets adresseport og mux-inngang 0. Mem_Out går til mux-inngang 1 og til instruksjonsregisteret. Mux-utgangen går til begge registerbankenes skriveinnganger. Figuren viser ingen tilpasning mellom breddene på minne- og registerportene.

| Kontrollsignal | Bredde og kobling |
|---|---|
| A_RegAddr | 5 bit, adresse i registerbank A |
| B_RegAddr | 5 bit, adresse i registerbank B |
| A_Write, B_Write | 1 bit hver, skriveaktivering til hver sin bank |
| ALU_Op | Bredde og funksjonskoder er ikke oppgitt. Velger ALU-operasjon |
| Mem_Write, Mem_Read | 1 bit hver, styrer minnet |
| Mux_Mem | 1 bit, 0 = ALU_Out, 1 = Mem_Out |`,
      problems: [
        {
          id: '3.1', points: 4, topic: '3', kind: 'forklar',
          q: String.raw`Kva beskrankningar legg arkitekturen på implementasjonen av ISA?`,
          answer: String.raw`Registerverdiene og PC er 8 bit. Dataminnet kan levere en instruksjon på 16 bit per lesing. Registerbankene har hver bare én felles lese- og skriveadresse, noe som begrenser operand- og målkombinasjoner i samme sykel. BLT må bruke tre registerverdier, men det er bare to leseporter. Minnets 16-bits dataporter og 16-bits adressebehov må også håndteres med 8-bits registre.`,
          outOfScope: 'Bygger på den eldre eksamenens Gruff 8-datasti med to separate registerbanker.',
        },
        {
          id: '3.2', points: 5, topic: '3', kind: 'svar',
          q: String.raw`I lys av førre svar – beskriv kontrollsignala som må setjast opp for å utføre ADD. Ei linje per kontrollsignal.`,
          answer: String.raw`Sensorveiledningen foreslår ALU_Op = 01 for addisjon, A_Write = 1, A_RegAddr = 9, B_RegAddr = 33 og Mux_Mem = 0 for ADD R0, R9, R33. Et signalsett som passer den viste datastien, utfører A9 ← A9 + B1:

- ALU_Op = ADD, for eksempel 01 hvis dette velges som addisjonskode.
- A_RegAddr = 01001.
- A_Write = 1.
- B_RegAddr = 00001.
- B_Write = 0.
- Mux_Mem = 0.
- Mem_Read = 0.
- Mem_Write = 0.`,
          explain: String.raw`Les ett register fra hver bank, adder, velg ALU-resultatet og skriv tilbake til den samme A-adressen. Sensor godtar internkonsistente varianter. Sensorveiledningens eksempel ADD R0, R9, R33 oppgir A_RegAddr = 9, noe som på den viste figuren også gjør A9 til skrivemål. 33 kan bare brukes som globalt registernummer hvis det oversettes til lokal bankadresse.`,
          outOfScope: 'Signalene og registeradressene gjelder den eldre Gruff 8-datastien.',
        },
        {
          id: '3.3', points: 4, topic: '3', kind: 'forklar',
          q: String.raw`Foreslå eit minimalt sett endringar på mikroarkitekturen for å støtte BLT?`,
          answer: String.raw`Gi minst én registerbank en ekstra leseport for Rc. Koble Rc og den vanlige tilbakeskrivingsverdien til en ny mux på skriveveien. Legg til sammenligning og betinget skriveaktivering til PC, og skill A-bankens skriveadresse fra leseadressen slik at PC kan velges selv om Ra leses fra et annet register.`,
          explain: String.raw`Sensor godtar flere løsninger. Sensorveiledningens minst omfattende forslag er å begrense ISA-en slik at Ra eller Rb må være samme register som Rc. Da kan hoppmålet gjenbrukes fra en operand. Det kreves fortsatt en vei for å skrive verdien til PC ved sann sammenligning.`,
          outOfScope: 'Instruksjonen og endringene er definert for den eldre Gruff 8-datastien.',
        },
        {
          id: '3.4', points: 4, topic: '2', kind: 'svar',
          q: String.raw`Foreslå eit instruksjonsformat for instruksjonen (korleis instruksjonen er lagra bit for bit i minnet). Oppgje svaret ditt med 1 ny linje per del, samt ei forklaring på delen og storleik.`,
          answer: String.raw`Et format som fasiten foreslår, med 16 adresserbare registre per felt:

- Bit 15–12, opcode (4 bit), velger BLT, SUB eller ADD.
- Bit 11–8, Ra (4 bit), velger mål for ADD/SUB eller første sammenligningsoperand for BLT.
- Bit 7–4, Rb (4 bit), velger første regneoperand eller andre sammenligningsoperand.
- Bit 3–0, Rc (4 bit), velger andre regneoperand eller registeret med hoppmålet.`,
          explain: String.raw`Fire felt på fire bit får plass i én minneavlesing. Hvis alle tre operandfelt skal kunne velge vilkårlig blant 32 registre hver, trengs fem bit per felt og minst to opcode-bit, som gir minst 17 bit. Begrens derfor registerutvalget eller bruk et annet format.`,
          outOfScope: 'Instruksjonsformatet gjelder Gruff 8 fra det tidligere opplegget.',
        },
        {
          id: '3.5', points: 4, topic: '4', kind: 'forklar',
          q: String.raw`Det viser seg at det blir vanskeleg å endre for mykje på datastien til mikroarkitekturen, men det er framleis rom for å endre på kontrollstien og kontroll-logikken.

Foreslå eit minimalt sett endringar som likevel gjer det mogleg å gjera «branch if less than», altså eit kondisjonelt hopp som utførast dersom ei samanlikning mellom to tal indikerar at det eine talet er mindre enn det andre. Du kan velje å sjå vekk frå ytelseskrava her.`,
          answer: String.raw`Bruk to mikrooperasjoner. Sammenlign først Ra og Rb og latche resultatet i et statusflagg, med hoppmålet tilgjengelig i bank B. Når flagget angir mindre enn, send Rc fra B gjennom ALU og Mux_Mem = 0, velg A_RegAddr = 15 og aktiver A_Write. Ellers er A_Write = 0.`,
          explain: String.raw`Dette forutsetter at ALU kan sammenligne den oppgitte fortegn-og-størrelse-representasjonen og kan sende operanden fra B uendret videre. Sensor godtar også mellomlagring i minnet. Kontrollsekvensen gjør at tredje operand kan leses i en egen sykel.`,
          outOfScope: 'Oppgaven bygger på mikrokontroll av den eldre Gruff 8-datastien.',
        },
      ],
    },
    {
      num: '4',
      title: 'Samlebånd',
      context: String.raw`Samlebåndet har stegene Fetch (F, hent instruksjon), Decode (D), Operand Fetch (OF, hent operander), Execute (E) og Writeback (WB). Tabellen gir antall sykler i hvert steg.

| Instruksjon | F | D | OF | E | WB |
|---|---|---|---|---|---|
| ADD | 1 | 1 | 1 | 1 | 1 |
| SUB | 1 | 1 | 1 | 1 | 1 |
| MUL | 1 | 1 | 1 | 3 | 1 |
| DIV | 1 | 1 | 1 | 6 | 1 |

Assemblerrekkefølgen er operasjon, målregister, operandregister 1, operandregister 2.

${'```'}
MUL R2, R0, R1
DIV R5, R3, R4
ADD R2, R5, R2
SUB R5, R2, R6
${'```'}`,
      problems: [
        {
          id: '4.1', points: 3, topic: '5', kind: 'svar',
          q: String.raw`Finn alle avhengigheiter i sekvensen over.`,
          answer: String.raw`De tre ekte dataavhengighetene i fasiten er MUL → ADD på R2, DIV → ADD på R5 og ADD → SUB på R2.`,
          explain: String.raw`Finn for hvert kilderegister den nærmeste tidligere instruksjonen som skriver det. Det finnes også navneavhengigheter: MUL og ADD skriver begge R2, DIV og SUB skriver begge R5, og ADD leser R5 før SUB skriver det. De fører ikke til ekstra stans her når lesing og skriving skjer i programrekkefølge.`,
        },
        {
          id: '4.2', points: 5, topic: '5', kind: 'svar',
          q: String.raw`Kor mange klokkesyklar tek det å køyre denne sekvensen?`,
          fields: [
            { label: 'Svar (klokkesykler)', answer: '17' },
          ],
          explain: String.raw`Anta én utføringsenhet og at OF kan lese det WB skriver i samme klokkesykel. MUL er i E i sykel 4–6, etterfulgt av DIV i sykel 7–12. DIV skriver R5 i 13, så da kan ADD hente begge operandene. ADD bruker E i 14 og WB i 15. SUB henter ADD-resultatet i 15, bruker E i 16 og avslutter med WB i 17.

Sensor godtok ulike antakelser om samlebåndet.`,
        },
        {
          id: '4.3', points: 5, topic: '5', kind: 'svar',
          q: String.raw`Anta at denne arkitekturen blir forbetra med «forwarding» – moglegheita for at resultatet frå Execute (utføring) sendast rett til Operand Fetch, og er umiddelbart klart for bruk. Gjer dei antagelsane du meiner er naudsynte.

Kor mange klokkesyklar tek det å køyre sekvensen no?`,
          fields: [
            { label: 'Svar (klokkesykler)', answer: '15' },
          ],
          explain: String.raw`Anta at OF kan ta imot resultatet i siste E-sykel hos produsenten. ADD får R5 fra DIV i sykel 12, bruker E i 13 og WB i 14. SUB får R2 fra ADD i sykel 13, bruker E i 14 og WB i 15. Hver av de to videresendingene sparer én sykel.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Virtuelt minne 1',
      context: String.raw`Programmet bruker de fem virtuelle sidene 0, 1, 2, 3 og 4. Tabellstørrelsene er forenklet. Sidene er plassert slik i det fysiske minnet, telt i sider.

| Fysisk sideadresse | Virtuell side |
|---|---|
| 0 | |
| 1 | Side 0 |
| 2 | |
| 3 | Side 2 |
| 5 | Side 1 |
| 6 | |
| 7 | Side 3 |
| 8 | |
| 9 | |
| 10 | Side 4 |

Fysisk sideadresse 4 mangler i oppgaven ved en trykkfeil. Det påvirker ingen av de oppgitte plasseringene.`,
      problems: [
        {
          id: '5.1', points: 5, topic: '6', kind: 'svar',
          q: String.raw`Fyll inn sidetabellen under, indeksert på same vis som over.`,
          fields: [
            { row: 'Side 0', label: 'Fysisk ramme', answer: '1' },
            { row: 'Side 1', label: 'Fysisk ramme', answer: '5' },
            { row: 'Side 2', label: 'Fysisk ramme', answer: '3' },
            { row: 'Side 3', label: 'Fysisk ramme', answer: '7' },
            { row: 'Side 4', label: 'Fysisk ramme', answer: '10' },
          ],
          explain: String.raw`Finn hver virtuelle side i høyre kolonne i plasseringstabellen. Skriv den tilhørende fysiske sideadressen på raden med samme virtuelle sidenummer.`,
        },
      ],
    },
    {
      num: '6',
      title: 'Virtuelt minne 2',
      context: String.raw`Anta ein arkitektur med 32 bit adresser. Anta at sidestorleiken («page size») er 4 kB. Anta òg at vi nyttar 12 ekstra bit for informasjon som gyldig («valid»), skitten («dirty»), segment, etc.

Anta at du har ei datamaskin med 4 GB minne.`,
      problems: [
        {
          id: '6.1', points: 4, topic: '6', kind: 'svar',
          q: String.raw`Kva er storleiken på sidetabellen? Oppgjev svaret i MB.`,
          fields: [
            { label: 'Svar (MB)', answer: '4' },
          ],
          explain: String.raw`De 12 laveste bitene er offset i en side på $2^{12}$ byte. Det gir $2^{20}$ virtuelle sider og like mange fysiske rammer i 4 GiB. Hver oppføring trenger 20 bit for rammenummer og 12 bit for ekstra informasjon, altså 4 byte. En flat tabell trenger $2^{20}\cdot4=2^{22}$ byte.

Oppgaven bruker MB om MiB.`,
        },
        {
          id: '6.2', points: 3, topic: '6', kind: 'forklar',
          q: String.raw`Ei kontemporær digital datamaskin opererer med 64 bit adresser. Anta sidestorleik på 4 kB også her. Anta 12 bit ekstra informasjon per tabellrad. Anta igjen at du har ei datamaskin med 4 GB minne.

Kva problem oppstår, og kvifor? Gjev utrekningar og foreslå ei mogleg løysing (sommarbonus).`,
          answer: String.raw`En flat sidetabell blir for stor. Med 12 offsetbit er det $2^{52}$ virtuelle sider. Det fysiske minnet er uendret, så en oppføring er fortsatt 4 byte. Tabellstørrelsen blir dermed $2^{54}$ byte, altså 16 PiB. Bruk en hierarkisk sidetabell som bare allokerer undertabeller for områder som brukes.`,
          explain: String.raw`Del de 52 virtuelle sidenummerbitene i flere indeksfelt. Hvert felt indekserer ett nivå i hierarkiet. Ved et oppslag som ikke finnes i TLB, må de relevante nivåene leses i rekkefølge (page walk). Fasiten omtaler størrelsen som omtrent 16 petabyte og løsningen som sommerbonus.`,
        },
      ],
    },
    {
      num: '7',
      title: 'ARM assembler',
      context: String.raw`Vi skal no samanlikne data. Merk vedlagt referansekort.

Du er gjeven to minneområde på 32 kB.

${'```'}
Område 1 har startadresse 0x42000000
Område 2 har startadresse 0x68000000
${'```'}

Relevant fra vedlegget (ARM og Thumb-2):

| Syntaks | Betydning |
|---|---|
| MOV Rd, #imm | Sett en konstant i Rd. I ARM kan en slik konstant dannes ved å rotere åtte bit et partall posisjoner |
| LDR Rd, [Rn, Rm] | Last et 32-bits ord fra adressen Rn + Rm |
| LDRB Rd, [Rn, Rm] | Last én byte fra adressen Rn + Rm og nullutvid |
| CMP Rn, Rm | Sammenlign registrene og sett Z når de er like |
| ADD Rd, Rn, #imm | Legg den konstante verdien til Rn og skriv summen til Rd |
| BNE etikett | Hopp når Z = 0 |
| B etikett | Hopp ubetinget |`,
      problems: [
        {
          id: '7.1', points: 10, topic: '2', kind: 'svar',
          q: String.raw`Skriv eit program i ARM assembler som samanliknar innhaldet i dei to minneområda, og set R0 til 1 om dei er like (inneheld same data byte for byte), og 0 om dei ikkje er.`,
          answer: String.raw`${'```'}
    mov r3, #0x68000000
    mov r4, #0x42000000
    mov r2, #0x0
    mov r1, #0x8000
loop:
    ldr r5, [r3, r2]
    ldr r6, [r4, r2]
    cmp r5, r6
    bne neq
    add r2, r2, #4
    cmp r2, r1
    bne loop
    mov r0, #1
    b done
neq:
    mov r0, #0
done:
${'```'}`,
          explain: String.raw`Begge startadresser er justert til fire byte. 32 KiB er 0x8000 byte og kan derfor sammenlignes med 8192 ordpar. Ved første ulike ord går kontrollen til neq, ellers når telleren 0x8000 etter siste ord og R0 settes til 1. Det ubetingede hoppet hindrer at den vellykkede grenen faller videre inn i neq. Sensor godtar andre varianter med riktig sammenligning og terminering.`,
          outOfScope: 'ARM-assembly og ARM-referansekort. Dagens pensum bruker RISC-V.',
        },
      ],
    },
  ],
}

export default exam

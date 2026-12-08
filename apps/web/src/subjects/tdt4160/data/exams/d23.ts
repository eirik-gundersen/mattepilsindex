import type { Exam } from '../types'

const exam: Exam = {
  id: 'd23',
  title: 'Ordinær eksamen 2023',
  date: '2023-12-02',
  relevance: 3,
  about: 'Korte svar, kretser, RISC-V og samlebånd.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098884',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098885',
  },
  sections: [
    {
      num: '1',
      title: 'Ymse',
      context: String.raw`2 poeng per rett svar, om ikke annet er angitt. Sensorveiledningen angir 4 poeng for deloppgave i.`,
      problems: [
        {
          id: '1.1', points: 2, topic: '1', kind: 'forklar',
          q: String.raw`Det er snart jul, og tid for litt refleksjon. Se inn i krystallkulen – hva tror du trenden i CPU-design blir de neste 5 årene?`,
          answer: String.raw`Gi en faglig begrunnet prediksjon om for eksempel energiforbruk, antall kjerner eller utnyttelse av brikkeareal.`,
          explain: String.raw`Et eksempel er å begrunne flere kjerner eller spesialiserte enheter med at relevante oppgaver kan utføres parallelt innenfor et gitt effektbudsjett. Sensor gir uttelling for reelle faglige svar.`,
        },
        {
          id: '1.2', points: 2, topic: '2', kind: 'svar',
          q: String.raw`Konverter tallet 2329 til heksadesimal notasjon.`,
          fields: [
            { label: 'Svar', answer: '0x919' },
          ],
          explain: String.raw`Del gjentatte ganger på 16. Kvotient og rest blir (145, 9), (9, 1) og (0, 9). Les restene baklengs. Sensor godtar også andre entydige heksadesimale notasjoner.`,
        },
        {
          id: '1.3', points: 2, topic: '6', kind: 'forklar',
          q: String.raw`På 80-tallet hadde mange datamaskiner 640 kB SRAM som hovedminne. Hva er grunnen til at vi per i dag ikke har datamaskiner med 32 GB SRAM hovedminne?`,
          answer: String.raw`SRAM har lavere lagringstetthet, høyere effektforbruk per bit og høyere kostnad per bit enn DRAM. Ved 32 GB blir utslaget i areal, effekt og pris stort.`,
        },
        {
          id: '1.4', points: 2, topic: '6', kind: 'forklar',
          q: String.raw`Hva er det dynamiske («tidsavhengige») elementet i DRAM?`,
          answer: String.raw`Kondensatoren i DRAM-cellen lagrer bitet som ladning. Ladningen lekker over tid, så innholdet må oppfriskes regelmessig.`,
        },
        {
          id: '1.5', points: 2, topic: '1', kind: 'svar',
          q: String.raw`En Quad-SPI-buss er en enkel synkron databuss som overfører 4 bit per klokkeflanke. En spesifikk enhet krever 2 klokkeperioder pause mellom hver 15. byte som overføres. Hva er den effektive dataraten gitt i kB/s, gitt en 1 MHz klokke?`,
          fields: [
            { label: 'Datarate (kB/s)', answer: '457,76' },
          ],
          explain: String.raw`Ved én aktiv flanke per periode krever 15 byte 30 perioder. Med pausen blir det 32 perioder, som ved 1 MHz tar 32 mikrosekunder. Del 15 byte på denne tiden. Med desimale kB er dataraten 468,75 kB/s. Sensor godtar også en konsistent beregning ved overføring på begge flanker: 15 byte på 17 perioder, ca. 861,67 KiB/s.

Fasiten bruker kB om 1024 byte (KiB).`,
        },
        {
          id: '1.6', points: 2, topic: '3', kind: 'svar',
          q: String.raw`Hvor mange ulike typer, og hvilke typer, logiske porter trenger man for å bygge en digitalelektrisk datamaskin?`,
          fields: [
            { label: 'Antall typer', answer: '1' },
            { label: 'Porttype', answer: 'NAND eller NOR' },
          ],
          explain: String.raw`Bind begge innganger sammen for å få NOT. En ekstra inverter gir AND fra NAND eller OR fra NOR. Med De Morgans lover kan du også bygge den andre grunnoperasjonen.`,
        },
        {
          id: '1.7', points: 2, topic: '7', kind: 'forklar',
          q: String.raw`Gi to eksempler på parallellitet i en CPU.`,
          answer: String.raw`Eksempler er instruksjonsnivåparallellitet, flere parallelle utføringsenheter i en superskalar prosessor og flere prosessorkjerner. Sensor gir ett poeng for hvert relevant eksempel.`,
        },
        {
          id: '1.8', points: 2, topic: '5', kind: 'svar',
          q: String.raw`En 2-bits branch-predictor gir CPU-en 2 muligheter før den bytter hva den predikerer neste gang. Oppførselen fra CPU-en som blir observert er: ikke tatt, tatt, tatt, tatt, ikke tatt (5 hopp). Hva kommer branch-prediktoren til å foreslå nå? Om den tar feil, hva foreslår den?`,
          fields: [
            { label: 'Neste prediksjon', answer: 'Tatt' },
            { label: 'Prediksjon ved feil', answer: 'Ikke tatt' },
          ],
          explain: String.raw`Tre tatt på rad fører telleren til sterkt tatt uavhengig av starttilstanden. Den femte observasjonen, ikke tatt, gir svakt tatt. En til med ikke tatt gir svakt ikke tatt.`,
        },
        {
          id: '1.9', points: 4, topic: '2', kind: 'forklar',
          q: String.raw`I både ARM og RISC-V finnes det en «komprimert» versjon av mange instruksjoner, som kun bruker 16 av de ordinære 32 bitene. Hva er fordelen? Finnes det ulemper?`,
          answer: String.raw`Koden tar mindre plass, og brede minneoverføringer kan hente flere instruksjoner samtidig. Dekoding kan bli mer komplisert, og hopp må støtte instruksjonsadresser på tobytegrenser.`,
          explain: String.raw`Korte instruksjoner er praktiske når for eksempel immediate-verdiene som brukes er små. Dekoderen må kunne skille instruksjonslengdene.`,
        },
        {
          id: '1.10', points: 2, topic: '6', kind: 'svar',
          q: String.raw`Om sidestørrelsen (page size) er 4096 byte i et byteadressert system med 32-bits adresserom, hvor stor er sidetabellen («page table»)?`,
          fields: [
            { label: 'Svar (oppføringer)', answer: '1 048 576' },
          ],
          explain: String.raw`$4096=2^{12}$ byte gir 12 offsetbit. De resterende 20 bitene velger oppføring. Sensor godtar svar i byte dersom størrelsen per oppføring begrunnes.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Krets- og digitalteknikk',
      context: String.raw`Figuren viser to positivt flanketriggede D-vipper med felles klokke. Signalet inn går til D på den første vippen (Q0). Invertert Q0 går til D på den andre vippen (Q1). Q0 og Q1 går til hver sin inngang på en AND-port med en inversjonsboble på begge innganger. Portens utgang heter ut.

Tabellen gjengir inn ved hver stigende klokkeflanke og viser hvilke testpunkter som kommer etter flanken og før neste stigende flanke. De to korte pulsene nær e kommer mellom stigende flanke 8 og 9.

| Stigende flanke | inn ved flanken | Testpunkt etter flanken |
|---|---|---|
| 1 | 0 | |
| 2 | 1 | a |
| 3 | 1 | b |
| 4 | 0 | c |
| 5 | 1 | |
| 6 | 1 | |
| 7 | 0 | d |
| 8 | 0 | e |
| 9 | 0 | |`,
      problems: [
        {
          id: '2.1', points: 5, topic: '4', kind: 'svar',
          q: String.raw`Skriv verdien på «ut» for hver røde linje («testpunkt» / sample-punkt) a, b, c, d, e.`,
          fields: [
            { label: 'a', answer: '0' },
            { label: 'b', answer: '0' },
            { label: 'c', answer: '1' },
            { label: 'd', answer: '1' },
            { label: 'e', answer: '0' },
          ],
          explain: String.raw`Overfør inn til Q0 og den inverterte, gamle Q0 til Q1 ved hver stigende flanke. Ved a, b, c, d og e blir (Q0, Q1) henholdsvis (1,1), (1,0), (0,0), (0,0) og (0,1). AND etter invertering av begge innganger gir 1 bare når begge Q er 0. Startverdiene er uten betydning etter to flanker. Sensor presiserer at porten har inversjonsbobler og oppgir ett poengs trekk ved en ellers rimelig feiltolkning. Siste rad i sensortabellen samsvarer med AND uten boblene.

Sensorveiledningens tabell oppgir a = 1, b = 0, c = 0, d = 0 og e = 0.`,
        },
      ],
    },
    {
      num: '3',
      title: 'Krets- og digitalteknikk 2',
      context: String.raw`Kretsen har fire AND-porter øverst. Fra venstre får de inngangsparene (A1, B1), (A1, B0), (A0, B1) og (A0, B0). Kall utgangene P11, P10, P01 og P00. P10 og P01 går begge inn i en XOR med utgang C1 og en AND med utgang K. K og P11 går begge inn i en XOR med utgang C2 og en AND med utgang C3. P00 går direkte til C0.`,
      problems: [
        {
          id: '3.1', points: 5, topic: '3', kind: 'forklar',
          q: String.raw`Figuren under har en mystisk funksjon. A0, A1, B0, B1 er logiske inn-signaler. C3, C2, C1, C0 er logiske ut-signaler. Merk at B0 og B1 går igjen 2 ganger (ikke en skrivefeil). Hvilken funksjon utfører denne kombinatoriske kretsen?`,
          answer: String.raw`Den multipliserer de to usignerte 2-bitstallene A1A0 og B1B0. Produktet kommer på C3C2C1C0, der C3 er mest signifikant.`,
          explain: String.raw`De øvre AND-portene lager fire delprodukter. De to midterste delproduktene summeres i en halvadder, og mentebiten summeres med P11 i en ny halvadder. Alternativt kan du evaluere alle 16 inngangskombinasjonene. Sensor forventer at forholdet mellom inn- og utverdiene identifiseres.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Mikroarkitektur 1',
      context: String.raw`Betrakt følgende sekvens av instruksjoner som blir utført på et 5-stegs samlebånd (pipeline) i en RISC-V-prosessor, som vi har brukt i øvingsopplegget.

${'```'}
1: add a4, a2, a3
2: sw t0, 100(a4)
3: lw t1, 200(a4)
4: sub t2, t0, t1
${'```'}

Fetch (F), Decode (D), Execute (E), Memory (M), Write back (W) og Bubble (B, no-op, stall eller boble). I tabellene for b og c har hver instruksjon sin rad, og hver av klokkesyklene 1–14 sin kolonne. Skriv maks én bokstav per celle. Tomme celler er OK. Noter eventuelle antagelser. Nynorskversjonen oppga ved en feil fire steg. Sensorveiledningen bruker fem.`,
      problems: [
        {
          id: '4.1', points: 3, topic: '5', kind: 'svar',
          q: String.raw`Identifiser avhengigheter i instruksjonssekvensen over. Skriv linjenummer mellom avhengighetene og hvilke register det gjelder.`,
          answer: String.raw`1 → 2 på a4, 1 → 3 på a4 og 3 → 4 på t1.`,
          explain: String.raw`Linje 1 skriver a4, som leses som baseadresse på linje 2 og 3. Linje 3 skriver t1, som leses på linje 4. Linje 2 leser t0 uten å skrive til det.`,
        },
        {
          id: '4.2', points: 6, topic: '5', kind: 'svar',
          q: String.raw`Anta at samlebåndet ikke benytter seg av fremoversending (forwarding) og anta videre at samlebåndet pauses for ekte dataavhengigheter via en enhet som analyserer avhengigheter («hazard detector»). Husk å ta høyde for de eventuelle avhengighetene du fant i oppgave a. Skulle du mot formodning ikke finne noen, velg minst to par av instruksjoner samt tilhørende passende avhengighetstyper og fyll inn tabellen med denne antagelsen.

I tabellene under har hver av instruksjonene 1 til 4 en egen rad. Skriv inn når, altså i hvilken klokkesykel, instruksjonen befinner seg i de ulike stadiene. Bruk forbokstaven til samlebåndsstadiet (pipeline stage) for å indikere dette. F.eks. er instruksjon 1 (add) i Fetch i klokkesykel 1, så da må cellen øverst til venstre ha en «F».`,
          answer: String.raw`| Instr. | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | F | D | E | M | W | | | | | | | | | |
| 2 | | F | D | B | B | E | M | W | | | | | | |
| 3 | | | F | B | B | D | E | M | W | | | | | |
| 4 | | | | | | F | D | B | B | E | M | W | | |`,
          explain: String.raw`Linje 2 venter i to sykler før den kan bruke a4 fra linje 1. Linje 3 holdes igjen bak linje 2. Linje 4 trenger t1 og har to ventebobler før E. Sensor kan gi omtrent halv uttelling for grunnleggende samlebåndsforståelse ved følgefeil fra a. Sensor godtar en spart boble der tidligere tilgjengelighet begrunnes med den nødvendige ekstra logikken.`,
        },
        {
          id: '4.3', points: 6, topic: '5', kind: 'svar',
          q: String.raw`Anta nå at vi utstyrer samlebåndet med fremoversending (forwarding). Anta at denne er så aggressiv som mulig og eksisterer mellom alle aktuelle stadier av samlebåndet. Gjenta øvelsen fra b), fyll inn tabellen.`,
          answer: String.raw`| Instr. | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | F | D | E | M | W | | | | | | | | | |
| 2 | | F | D | E | M | W | | | | | | | | |
| 3 | | | F | D | E | M | W | | | | | | | |
| 4 | | | | F | D | B | E | M | W | | | | | |`,
          explain: String.raw`Fremoversending gir instruksjon 2 og 3 a4 tidsnok til E. Minnelastingen av t1 er først ferdig i slutten av sykel 6, så instruksjon 4 bruker den i E i sykel 7. Sensor ber om rom for begrunnede varianter og påpeker at fremoversending fra M til E var mindre gjennomgått enn fra W til E.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Mikroarkitektur 2',
      context: String.raw`Figuren viser en enkeltsykelimplementasjon av en RISC-V-CPU. Oppgaven sammenligner med MIC-1 fra den tidligere læreboka, der et mikroinstruksjonsregister satte kontrollsignalene. Her går instruksjonsbit 6–0 til Control, og bit 19–15, 24–20 og 11–7 går til registerfilas leseadresse 1, leseadresse 2 og skriveadresse. Instruksjon[31–0] går inn i ImmGen, som gir en 64-bits verdi. Instruksjon[30,14–12] går til ALU control sammen med ALUOp.

PC adresserer instruksjonsminnet. En adder regner ut PC + 4. En egen adder summerer PC og utgangen fra «Shift left 1», som får verdien fra ImmGen. PC-muxen har PC + 4 på inngang 0 og summen fra den andre adderen på 1. En AND-port med Branch og ALU-ens Zero som innganger styrer muxen.

Read data 1 går til første ALU-inngang. Read data 2 går til dataminnets Write data og til inngang 0 på ALUSrc-muxen. Inngang 1 er ImmGen. ALU-resultatet adresserer dataminnet og går til inngang 0 på MemtoReg-muxen. Minnets leseutgang går til inngang 1. Muxen leverer registerfilas skrivedata.

| Kontrollsignal | Bredde og kobling |
|---|---|
| Branch | 1 bit til AND-porten med Zero (1 bit) |
| MemRead, MemWrite | 1 bit hver til dataminnet |
| MemtoReg, ALUSrc | 1 bit hver til de respektive muxene |
| RegWrite | 1 bit til registerfila |
| ALUOp | Bitbredde ikke merket i figuren. Oppgaven bruker desimalkoder 1–4, som krever minst 3 bit med direkte binærkoding. ALU control velger funksjonen til ALU |

Anta følgende ALU-funksjoner og bruk disse til å sette ALUOp.

| ALUOp | Funksjon |
|---|---|
| 1 | Add (summer operandene) |
| 2 | Sub (subtraher operandene) |
| 3 | And (logisk AND mellom operandene) |
| 4 | Or (logisk OR mellom operandene) |`,
      problems: [
        {
          id: '5.1', points: 7, topic: '3', kind: 'forklar',
          q: String.raw`Forklar kort hva de ulike kontrollsignalene Branch, MemRead, MemtoReg, ALUOp, MemWrite, ALUSrc og RegWrite gjør, basert på signalnavnet og koblingene i datastien.`,
          answer: String.raw`Branch og Zero må begge være 1 for å velge hoppmålet som ny PC. MemRead og MemWrite styrer lesing og skriving til dataminnet. MemtoReg velger ALU-resultat (0) eller minnedata (1) for tilbakeskriving. ALUOp velger ALU-funksjon. ALUSrc velger andre registeroperand (0) eller immediate (1). RegWrite aktiverer skriving til registerfila.`,
        },
        {
          id: '5.2', points: 4, topic: '3', kind: 'svar',
          q: String.raw`Basert på svaret ditt fra oppgaven over – hva er verdien til kontrollsignalene Branch, MemRead, MemtoReg, ALUOp, MemWrite, ALUSrc og RegWrite for instruksjonen add a0, a1, a2?`,
          fields: [
            { label: 'Branch', answer: '0' },
            { label: 'MemRead', answer: '0' },
            { label: 'MemtoReg', answer: '0' },
            { label: 'ALUOp', answer: '1' },
            { label: 'MemWrite', answer: '0' },
            { label: 'ALUSrc', answer: '0' },
            { label: 'RegWrite', answer: '1' },
          ],
          explain: String.raw`Summer to registeroperander og skriv ALU-resultatet tilbake til a0. Minneporten er avslått, og PC går til PC + 4. Sensor vurderer følgefeil ut fra hvilke kontrollsignaler kandidaten har beskrevet i a.`,
        },
        {
          id: '5.3', points: 4, topic: '3', kind: 'svar',
          q: String.raw`Hva er verdien til kontrollsignalene Branch, MemRead, MemtoReg, ALUOp, MemWrite, ALUSrc og RegWrite for instruksjonen lw t2, 0(a4)?`,
          fields: [
            { label: 'Branch', answer: '0' },
            { label: 'MemRead', answer: '1' },
            { label: 'MemtoReg', answer: '1' },
            { label: 'ALUOp', answer: '1' },
            { label: 'MemWrite', answer: '0' },
            { label: 'ALUSrc', answer: '1' },
            { label: 'RegWrite', answer: '1' },
          ],
          explain: String.raw`ALU summerer a4 og immediate 0. Les minnet på den adressen, velg minnedata til tilbakeskriving og skriv t2.`,
        },
        {
          id: '5.4', points: 4, topic: '3', kind: 'svar',
          q: String.raw`Anta t1 og t2 inneholder verdien 42. Anta videre at PC = 32. Hva er verdien til PC, og kontrollsignalene Branch, MemRead, MemtoReg, ALUOp, MemWrite, ALUSrc og RegWrite for instruksjonen beq t2, t1, -4?`,
          fields: [
            { label: 'PC', answer: '28' },
            { label: 'Branch', answer: '1' },
            { label: 'MemRead', answer: '0' },
            { label: 'MemtoReg', answer: 'X' },
            { label: 'ALUOp', answer: '2' },
            { label: 'MemWrite', answer: '0' },
            { label: 'ALUSrc', answer: '0' },
            { label: 'RegWrite', answer: '0' },
          ],
          explain: String.raw`ALU-ens subtraksjon må sammenligne t2 og t1, som gir Zero = 1. Immediate går separat til hoppadderen. Med Branch = 1 velges $32-4=28$. MemtoReg er uten praktisk betydning når RegWrite er 0.

Sensorveiledningen oppgir MemtoReg = 0, som fungerer, og ALUSrc = 1, som ville valgt immediate i stedet for t1.`,
        },
        {
          id: '5.5', points: 3, topic: '3', kind: 'forklar',
          q: String.raw`Hvilke begrensninger på instruksjonssettet legger denne mikroarkitekturen med hensyn på hoppinstruksjoner (branching)? Hint: som på MIC-1 fra læreboka er statusflaggene fra ALU viktige.`,
          answer: String.raw`Hoppkretsen får bare Zero fra ALU. Den kan dermed avgjøre likhet med subtraksjon. Andre betingelser, for eksempel mindre enn eller lik, krever mer sammenligningslogikk eller andre flagg.`,
        },
        {
          id: '5.6', points: 3, topic: '3', kind: 'forklar',
          q: String.raw`Hva er funksjonen til sirkelen med «shift left 1» som går inn i «Add-ALU»? Hint: RISC-V har både 32- og 16-bits instruksjoner.`,
          answer: String.raw`Hoppavstanden er kodet i enheter på to byte. Venstreskiftet med én posisjon gjeninnsetter det implisitte laveste nullbitet og gjør avstanden om til byte før den legges til PC.`,
        },
      ],
    },
    {
      num: '6',
      title: 'Cache',
      context: String.raw`Du designer en hurtigbuffer for en 8-bits maskin (8-bits adresser). En linje er 2 byte og minnet er byteadressert. Du har ekstremt lite areal tilgjengelig.

Første forsøk er en fireveis settassosiativ hurtigbuffer med to sett og tilfeldig utkastelse. Et sett er gruppen av linjer som adresseres av samme indeks. Dette er en write-back-hurtigbuffer. En modifisert linje merkes som «dirty» og kopieres til underliggende hurtigbuffer når den kastes ut. Maskinen kjører bare ett program, med disse minneaksessene.

| Aksessnummer | Adresse |
|---|---|
| 1 | 00110000 |
| 2 | 10100010 |
| 3 | 10011001 |
| 4 | 01011101 |
| 5 | 00110111 |
| 6 | 10011010 |
| 7 | 01011110 |
| 8 | 01101100 |
| 9 | 10100010 |`,
      problems: [
        {
          id: '6.1', points: 3, topic: '6', kind: 'svar',
          q: String.raw`Hvor mange bit trenger du til tag, index og cache-linje-offset?`,
          fields: [
            { label: 'tag (bit)', answer: '6' },
            { label: 'index (bit)', answer: '1' },
            { label: 'cache-linje-offset (bit)', answer: '1' },
          ],
          explain: String.raw`To byte i linja gir ett offsetbit. To sett gir ett indeksbit. Resten av de åtte adressebitene er tag.`,
        },
        {
          id: '6.2', points: 3, topic: '6', kind: 'svar',
          q: String.raw`Vi kaller alle bit som ikke er data, men som likevel må lagres i cachen, for «overhead». Dette inkluderer blant annet tag, dirty bit og eventuelle bit som brukes for utkastelsesalgoritmen. Hvor mange bit brukes til «overhead»?`,
          fields: [
            { label: 'Overhead (bit)', answer: '64' },
          ],
          explain: String.raw`Det er 8 linjer. Hver har 6 tagbit, ett valid-bit og ett dirty-bit. Tilfeldig utkastelse trenger ingen erstatningshistorikk per linje. Sensor godtar her at valid-bit er utelatt og gir ekstra uttelling for å ta det med.`,
        },
        {
          id: '6.3', points: 3, topic: '6', kind: 'svar',
          q: String.raw`Anta at cachen er tom. Hvor mange bom får du når instruksjonene over kjører?`,
          fields: [
            { label: 'Antall bom', answer: '8' },
          ],
          explain: String.raw`Se på adressebit 7–1 for å identifisere blokka, og bit 1 for å velge sett. Hver av de åtte første aksessene har ny blokk, fordelt med fire i hvert sett. Den niende gjentar aksess 2, og blokka ligger fortsatt inne.`,
        },
        {
          id: '6.4', points: 2, topic: '6', kind: 'svar',
          q: String.raw`Koden kjøres en gang til. Hvor mange bom får du denne gangen?`,
          fields: [
            { label: 'Antall bom', answer: '0' },
          ],
          explain: String.raw`Alle åtte blokkene fikk plass i første gjennomkjøring, med fire i hvert sett. Ingen blokker er kastet ut.`,
        },
        {
          id: '6.5', points: 3, topic: '6', kind: 'forklar',
          q: String.raw`Studer aksessmønsteret nøye. Det er mulig å designe en cache som har færre «overhead»-bit, og samtidig oppnår 100 % treffrate i andre kjøring. Foreslå et cache-redesign som oppnår dette.`,
          answer: String.raw`Bruk en toveis settassosiativ hurtigbuffer med fire sett og behold to byte per linje. Bruk bit 2–1 som indeks og fem bit som tag.`,
          explain: String.raw`De åtte ulike blokkene fordeler seg som to per sett: sett 0 får aksess 1 og 3, sett 1 får 2 og 6, sett 2 får 4 og 8, og sett 3 får 5 og 7. En direktemappet hurtigbuffer med åtte sett gir kollisjoner. Full assosiativitet gir flere tagbit.`,
        },
        {
          id: '6.6', points: 2, topic: '6', kind: 'svar',
          q: String.raw`Hva er overhead for ditt nye cachedesign?`,
          fields: [
            { label: 'Overhead (bit)', answer: '56' },
          ],
          explain: String.raw`Hver av de åtte linjene har 5 tagbit, ett valid-bit og ett dirty-bit. Uten valid-bit får du 48 bit. Sensorveiledningen nevner trekk dersom valid-bit utelates her.`,
        },
      ],
    },
  ],
}

export default exam

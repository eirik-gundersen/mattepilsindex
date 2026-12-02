import type { Topic } from '../types'

const topic: Topic = {
  id: '4',
  title: 'Flersykelprosessor',
  short: 'Du følger instruksjoner gjennom flere klokkesykler og forklarer hvordan klokke, registre og tilstandsmaskiner styrer utføringen.',
  goals: [
    { id: 'T4.1', title: 'Flersykelprosessor', items: ['Skissere P&H-datastien og følge verdiene mellom instruksjonens steg.', 'Forklare hvorfor kontrollenheten trenger en tilstandsmaskin og utlede kontrollordet per sykel.', 'Sammenligne ressursbruk, klokkeperiode og CPI med en enkeltsykelprosessor.'] },
    { id: 'T4.2', title: 'Sekvensiell logikk', items: ['Forklare SR-lås, D-lås og D-vippe og bygge registre og registerfiler med dem.', 'Forklare hvordan tilstandsregister og kombinatorisk logikk realiserer en tilstandsmaskin.', 'Forklare hva klokka gjør og finne den kritiske stien.'] },
  ],
  notes: String.raw`## Datasti og steg

En flersykelprosessor deler én instruksjon i flere steg. Samme ALU kan øke PC, beregne adresser og regne på operander i forskjellige sykler. Ett felles minne kan betjene både instruksjoner og data. Mellomresultater lagres i interne registre. Instruksjonsregisteret IR holder instruksjonsordet, MDR (Memory Data Register) tar imot minnedata, A og B holder registeroperandene, og ALUOut holder et ALU-resultat for en senere sykel. Et register som skrives på en flanke, leverer sin nye verdi i neste sykel.

| Steg | Hva skjer | Typisk oppdatering ved slutten |
|---|---|---|
| 1 Hent | Les instruksjonen på adressen i PC og regn ut PC + 4 i parallell | IR og PC |
| 2 Dekod og les registre | Les rs1 og rs2. En datasti med grener kan også forberede grenmålet | A og B, eventuelt ALUOut |
| 3 Utfør | R-type bruker A og B. Last/lagre beregner A + immediate. Gren sammenligner og kan oppdatere PC | Relevant ALU-resultat i ALUOut, eventuelt PC ved gren |
| 4 Fullfør R-type eller aksesser minnet | Skriv ALUOut til rd, eller bruk ALUOut som minneadresse. Store skriver B | rd, MDR eller minnet |
| 5 Fullfør load | Skriv lest verdi fra MDR til rd | rd |

Instruksjonene overlapper ikke i denne modellen. En **beq** er ferdig etter tre steg. R-type og store bruker fire, mens load bruker fem. For en gren må du finne ut hvor datastien får adressen til den aktive instruksjonen fra. Hvis PC økes i steg 1 og forskyvningen er relativ til instruksjonen, må grenmålet bruke den gamle PC-en eller korrigere for de fire bytene. I en grenvariant kan PCSource velge et tidligere lagret mål fra ALUOut, mens ALU-en bruker samme sykel på å sammenligne A og B med subtraksjon (ALUOp = 01). PCWriteCond sammen med Zero gjør at målet bare skrives til PC når de er like.

## Kontrollord per sykel

Kontrollenheten kan representeres som en tilstandsmaskin. En instruksjon har samme opcode i IR gjennom flere sykler, men trenger forskjellige signaler i eksempelvis utføring og tilbakeskriving. En tilstand angir hvilke kontrollsignaler som gjelder nå. Piler viser neste tilstand, som blant annet kan velges fra opcode. Etter dekoding går R-type til utføring, mens last og lagre går til adresseberegning. Etter adresseberegning går load til minnelesing og senere tilbakeskriving, og store går til minneskriving. Etter siste steg går maskinen tilbake til henting.

I datastien fra kont 2026 er **IorD** (også kalt IoD) 0 for PC og 1 for ALUOut. ALUSrcA velger PC ved 0 og A ved 1. ALUSrcB velger B ved 00, konstanten 4 ved 01 og den genererte immediate-verdien ved 10. Denne figuren viser R-type uten en egen grensti. MemToReg velger ALUOut ved 0 og MDR ved 1.

| R-type i kont 2026-modellen | PCWrite | IorD | MemRead | MemWrite | IRWrite | MemToReg | RegWrite | ALUSrcA | ALUSrcB |
|---|---|---|---|---|---|---|---|---|---|
| Hent | 1 | 0 | 1 | 0 | 1 | X | 0 | 0 | 01 |
| Dekod | 0 | X | 0 | 0 | 0 | X | 0 | X | XX |
| Utfør | 0 | X | 0 | 0 | 0 | X | 0 | 1 | 00 |
| Skriv tilbake | 0 | X | 0 | 0 | 0 | 0 | 1 | X | XX |

ALUOp må velge addisjon når PC økes, og R-type-dekoding når selve operasjonen utføres. Under en minnelesing etter adresseberegning velger IorD = 1 ALUOut, MemRead = 1 leser dataene og IRWrite = 0 lar instruksjonen bli stående. Ved minneskriving brukes samme adressevalg med MemWrite = 1 og MemRead = 0. Ved tilbakeskriving for load gjelder MemToReg = 1 og RegWrite = 1.

Gå sykel for sykel. Velg alle veier som skal brukes, slå av andre lesinger og skrivinger og begrunn deretter X-ene. Mux-valget til et inaktivt minne kan være X. I en variant uten skrivesignal på MDR kan registeret ta inn udefinert minneutgang i en sykel der minnet er inaktivt. Hvis oppgaven ber om verdien da, oppgi hvilken antakelse du gjør. En ny verdi i ALUOut kan tilsvarende være irrelevant etter at forrige verdi er brukt.

## Ytelse

Gjenbruk kan spare areal, men prosessoren trenger mellomregistre og en mer sammensatt kontrollenhet. Klokkeperioden settes av den tregeste stien i ett steg. Det kan gi kortere periode enn når hele instruksjonen skal gjennomføres på én sykel. CPI blir samtidig høyere og avhenger av instruksjonsmiksen. Med 50 % R-type, 30 % load og 20 % gren blir CPI $0{,}5\cdot4+0{,}3\cdot5+0{,}2\cdot3=4{,}1$. En periode på 180 ps gir i snitt 738 ps per instruksjon. En enkeltsykelprosessor med periode på 800 ps bruker 800 ps per instruksjon. Med likt instruksjonstall har flersykelprosessoren da omtrent $800/738=1{,}08$ ganger ytelsen.

## Sekvensiell logikk og klokke

Sekvensiell logikk har lagret tilstand. En aktiv-høy **SR-lås** kan bygges av to krysskoblede NOR-porter. Tilbakekoblingen bevarer Q når både S og R er 0. S = 1 og R = 0 setter Q, og S = 0 og R = 1 nullstiller Q. S = R = 1 er forbudt i denne kretsen. En **D-lås** fører D gjennom til Q så lenge aktiveringen er høy, og holder siste verdi når den går lav. Du kan bygge den ved å la $S=C\cdot D$ og $R=C\cdot\bar D$ styre SR-låsen. Da kan S og R aldri være 1 samtidig. En **D-vippe** tar en prøve av D på en klokkeflanke, for eksempel stigende flanke, og holder verdien mellom flankene. To D-låser som styres av hver sin klokkefase kan sammen lage en D-vippe.

Et n-bits register har n vipper med felles klokke. Et skrivesignal kan styre en mux foran hver vippe. Ved skriving velges ny verdi. Ellers mates den gamle Q tilbake. I en registerfil dekoder en dekoder skriveadressen til ett skrivesignal per register, kombinert med RegWrite. Én multiplekser per leseport velger verdien på den adressen porten ber om. Et tilstandsregister i en tilstandsmaskin lagrer gjeldende tilstand. Kombinatorisk logikk beregner neste tilstand fra gjeldende tilstand og innganger. Egen utgangslogikk danner kontrollordet. I en Moore-maskin avhenger utgangene bare av gjeldende tilstand.

Mellom to aktive flanker må signalet rekke fra kilderegister via kombinatorisk logikk til mottakerregisteret. Ta med kildens klokke-til-Q-tid og mottakerens oppsettid. Ved parallelle veier må du vente på den seneste inngangen som trengs. **Holdtid** stiller et eget krav til hvor lenge inngangen til mottakerregisteret må være stabil etter flanken. En lengre periode løser ikke i seg selv et holdbrudd.

Tren flersykelkontroll med kont 2026 oppgave 4 og ordinær 2024 oppgave 3. Øv på sekvensiell logikk med ordinær 2023 oppgave 2, ordinær 2022 oppgave 2–3 og kont 2022 oppgave 2.`,
  formulas: [
    { name: 'Gjennomsnittlig CPI', tex: String.raw`\mathrm{CPI}=\sum_i p_i c_i` },
    { name: 'Gjennomsnittlig tid per instruksjon', tex: String.raw`t_{\mathrm{instr}}=\mathrm{CPI}\cdot T_{\mathrm{clk}}` },
    { name: 'Minimumsperiode uten klokkeskevhet', tex: String.raw`T_{\mathrm{clk}}\ge t_{\mathrm{clk}\to Q}+t_{\mathrm{logikk,max}}+t_{\mathrm{setup}},\qquad f_{\max}=\frac{1}{T_{\mathrm{clk,min}}}` },
  ],
  pitfalls: [
    'Oppgi signaler for riktig sykel. En R-type beregner i tredje sykel og skriver til registerfila i fjerde.',
    'Slå av MemRead, MemWrite, IRWrite og RegWrite når steget ikke trenger dem. Begrunn X for ubrukte muxer, også i flerbitsfelt.',
    'Skill ALU-utgangen i inneværende sykel fra verdien som allerede er lagret i ALUOut.',
    'Anta ikke at MDR beholder forrige verdi hvis figuren mangler skrivesignal. Sjekk minneutgangens oppførsel.',
    'Sammenlign CPI ganger klokkeperiode når instruksjonstallet er likt.',
    'En nivåstyrt lås kan følge flere endringer i D mens den er åpen. En flankeutløst vippe tar én prøve per aktiv flanke.',
  ],
  questions: [
    { id: 'ressursbruk', q: 'Hvordan kan én ALU brukes til både PC + 4 og registeraddisjon i flersykelprosessoren?', a: 'PC + 4 regnes i hentesykelen. Registeraddisjonen bruker samme ALU i et senere steg når A og B er lagret.' },
    { id: 'load-vei', q: 'Hvilke tre steder holder henholdsvis adressen, det leste ordet og sluttresultatet i en flersykel-load?', a: 'Adresse i ALUOut etter steg 3, lest ord i MDR etter steg 4, sluttresultat i rd etter steg 5.' },
    { id: 'add-utf', q: 'I steg 3 for R-type, hva settes ALUSrcA, ALUSrcB, RegWrite og MemToReg til i kont 2026-datastien?', a: '1, 00, 0 og X. ALU-en bruker A og B, og registerfila skrives først i neste steg.' },
    { id: 'store', q: 'I minneskrivesykelen for en store, hva blir IorD, MemRead, MemWrite og IRWrite?', a: '1, 0, 1, 0. Adressen kommer fra ALUOut og B leverer dataene.' },
    { id: 'add-spor', q: 'add x5, x6, x7 hentes ved adresse 0x40. x6 = 19 og x7 = 8. Hva er PC, A, B og ALUOut rett etter utføringssteget?', a: 'PC = 0x44, A = 19, B = 8 og ALUOut = 19 + 8 = 27.' },
    { id: 'grenmaal', q: 'En gren står ved PC = 200 og har forskyvning −12 byte. Hentesteget øker PC til 204. Hva er riktig grenmål?', a: '200 − 12 = 188, eller 204 − 4 − 12 = 188 når den oppdaterte PC-en brukes.' },
    { id: 'vektet-cpi', q: 'En flersykelprosessor kjører 50 R-type, 25 load og 25 gren. Klassene tar henholdsvis 4, 5 og 3 sykler. Regn gjennomsnittlig CPI.', a: '(50 × 4 + 25 × 5 + 25 × 3)/100 = 400/100 = 4.' },
    { id: 'periode', q: 'Enkeltsykelperioden er 900 ps. Flersykelperioden er 220 ps med CPI 4,2. Hvilken maskin er raskest ved samme instruksjonstall?', a: 'Enkeltsykel bruker 900 ps per instruksjon. Flersykel bruker 4,2 × 220 = 924 ps, så enkeltsykel er raskest.' },
    { id: 'kontrolltilstand', q: 'Hvorfor kan ikke opcode alene gi riktig kontrollord i en flersykelprosessor?', a: 'Samme instruksjon trenger forskjellige signaler i ulike sykler. Tilstandsregisteret forteller hvilket steg kontrollen er i.' },
    { id: 'sr', q: 'En aktiv-høy NOR-basert SR-lås starter på Q = 0. Hva blir Q etter først S = 1 og R = 0, så S = R = 0?', a: 'Først Q = 1 fordi S setter låsen. Q blir deretter 1 fordi 00 holder forrige verdi.' },
    { id: 'vippe', q: 'Klokka er allerede høy, og D skifter fra 0 til 1. Hva skjer i en aktiv-høy D-lås og en positivt flankeutløst D-vippe?', a: 'Låsens Q følger D til 1. Vippens Q holder forrige verdi frem til neste stigende flanke.' },
    { id: 'registerfil', q: 'Hvordan kan en registerfil med to leseporter lese to registre samtidig og bare skrive til ett?', a: 'Separate lesemuxer styres av hver sin adresse. Skriveadressen dekodes slik at RegWrite kan aktivere skriving i det valgte registeret.' },
    { id: 'kritisk-sti', q: 'Klokke-til-Q er 35 ps og oppsettid er 25 ps. Lengste kombinasjonssti er 190 ps. Finn minste klokkeperiode og maksimal frekvens uten klokkeskevhet.', a: '35 + 190 + 25 = 250 ps. Maksimal frekvens er 1/(250 × 10⁻¹² s) = 4 GHz.' },
    { id: 'holdtid', q: 'Hvilket tidskrav kan brytes hvis data endres for tidlig etter mottakerens klokkeflanke?', a: 'Holdtid. Inngangsverdien må ligge stabil en viss tid etter flanken.' },
  ],
  chapters: ['P&H 4.5', 'P&H A.8', 'P&H A.10', 'P&H A.11'],
  lectures: ['F6 Flyttall og flersykelprosessor', 'E2 Sekvensiell logikk'],
  exercises: ['Teoretisk øving 4'],
  bookProblems: ['A.36', 'A.37', 'A.38', 'A.39'],
}

export default topic

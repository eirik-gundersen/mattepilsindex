import type { Topic } from '../types'

const topic: Topic = {
  id: '3',
  title: 'Enkeltsykelprosessor',
  short: 'Du følger datastien i en enkeltsykelprosessor og regner med kombinatorisk logikk, ALU og flyttall.',
  goals: [
    { id: 'T3.1', title: 'Enkeltsykelprosessor', items: ['Skissere datastien og kontrollenheten i P&H figur 4.21.', 'Utlede kontrollordet og begrunne X-bit, eller identifisere en instruksjonsklasse fra kontrollordet.'] },
    { id: 'T3.2', title: 'Kombinatorisk logikk', items: ['Lese symbolene og sannhetstabellene for porter, multipleksere og dekodere.', 'Oversette mellom sannhetstabell og sum av produkter og lese bitfelt på en buss.'] },
    { id: 'T3.3', title: 'Aritmetisk-logisk enhet', items: ['Bygge en ALU for addisjon, subtraksjon, AND, OR og nulldeteksjon av 1-bits enheter.', 'Følge binær multiplikasjon og divisjon i maskinvare.', 'Vurdere fastpunkt, konvertere IEEE 754 begge veier og forklare flyttallsaritmetikk.', 'Forklare hvordan SIMD deler en operasjon opp i uavhengige baner.'] },
  ],
  notes: String.raw`## Datasti og kontrollord

Datastien fører verdier mellom PC, instruksjonsminne, registerfil, ALU, dataminne og multipleksere. Kontrollenheten dekoder opcode og bestemmer hvilke veier som brukes. Instruksjonsminnet adresseres med PC. Registerfila leser rs1 og rs2 samtidig. ImmGen setter sammen konstanten og fortegnsutvider den der formatet krever det. To egne addere kan i parallell beregne PC + 4 og PC + forgreningsforskyvning. Hver instruksjon bruker én sykel. Klokkeperioden må romme den langsomste instruksjonen, typisk en load som går fra instruksjonshenting via ALU og dataminne til tilbakeskriving.

| Klasse i P&H figur 4.21 | RegWrite | ALUSrc | MemRead | MemWrite | MemtoReg | Branch | ALUOp |
|---|---|---|---|---|---|---|---|
| R (add, sub, and, or) | 1 | 0 | 0 | 0 | 0 | 0 | 10 |
| lw | 1 | 1 | 1 | 0 | 1 | 0 | 00 |
| sw | 0 | 1 | 0 | 1 | X | 0 | 00 |
| beq | 0 | 0 | 0 | 0 | X | 1 | 01 |

ALUSrc velger rs2-verdien ved 0 og immediate ved 1. For **lw** og **sw** brukes ALU-en til å legge immediate til rs1-verdien. Ved **sw** går rs2-verdien direkte til minnet som skrivedata, selv om ALUSrc velger immediate til ALU-en. Ved **lw** velger MemtoReg = 1 lest minnedata til rd. Ved R-type velger MemtoReg = 0 ALU-resultatet til rd. Andre last- og lagreinstruksjoner bruker de samme hovedveiene dersom dataminnet støtter deres bredde og eventuell fortegnsutvidelse. **beq** subtraherer registerverdiene for å teste likhet. Branch er hovedkontrollens signal. PCSrc er resultatet av Branch AND Zero og velger grenmålet når begge er 1, ellers PC + 4. For **beq** med ulike registerverdier er derfor Branch = 1 og PCSrc = 0.

Et kontrollsignal kan være X når alle valg gir samme påkrevde oppførsel. Med RegWrite = 0 er tilbakeskrivingskilden irrelevant, så MemtoReg = X. Tillatelser til lesing og skriving må settes som operasjonen krever. Følg mux-merkingen i figuren du får. Sikre at hele veien fra kilderegister til målet stemmer, og begrunn hvert X med hvilken verdi som forkastes. Et kontrollord med ALUOp = 10 sier R-type i denne modellen. Funksjonsfeltene gir den konkrete operasjonen og registerfeltene gir operandene.

| ALUOp | funct7 / funct3 ved behov | Operasjon | Vanlig 4-bits ALU-kode |
|---|---|---|---|
| 00 | X / X | add | 0010 |
| 01 | X / X | sub | 0110 |
| 10 | 0000000 / 000 | add | 0010 |
| 10 | 0100000 / 000 | sub | 0110 |
| 10 | 0000000 / 111 | and | 0000 |
| 10 | 0000000 / 110 | or | 0001 |

ALUOp kommer fra hovedkontrollen. ALU-kontrollen kombinerer det med funksjonsbitene når det trengs, og gir den lokale ALU-koden. Koden kan være annerledes i en datasti fra eksamensoppgaven.

## Kombinatorisk logikk

I kombinatorisk logikk avhenger utgangen av de nåværende inngangene. Det vanlige AND-symbolet har flat inngangsside og rund utgangsside. OR har buet inngangsside og spiss utgangsside. En inverter er en trekant med boble og gjør 0 til 1 og 1 til 0. NAND og NOR tegnes som henholdsvis AND og OR med boble på utgangen. En buss består av flere ledninger. En merking som A[7:4] tar fire bit fra bussen A.

| A B | AND | OR | NAND | NOR | XOR |
|---|---|---|---|---|---|
| 0 0 | 0 | 0 | 1 | 1 | 0 |
| 0 1 | 0 | 1 | 1 | 0 | 1 |
| 1 0 | 0 | 1 | 1 | 0 | 1 |
| 1 1 | 1 | 1 | 0 | 0 | 0 |

En 2-til-1-multiplekser velger D0 eller D1 etter selektoren S. En 2-til-4-dekoder aktiverer én utgang per inngangskode, for eksempel Y2 ved 10. Fra en sannhetstabell lager du en AND-term for hver rad med utgang 1. Inverter variabler som er 0 på raden. OR termene sammen. For radene 01 og 10 gir det $\bar A B+A\bar B$, altså XOR.

## ALU og heltallsaritmetikk

En 1-bits ALU kan regne AND, OR og sum parallelt og velge utgangen med en multiplekser. I en ripple-carry-adder går $C_{out}$ fra hvert bit til $C_{in}$ på neste mer signifikante bit. For subtraksjon velger du invertert B, setter første mente til 1 og velger sum. Det gir $A+\bar B+1$. I P&H-kretsen settes Ainvert = 0, Bnegate = 1 og Operation = 10. Signert overflyt kan testes med XOR av mente inn i og ut av fortegnsbiten. Zero er NOR av alle resultatbitene. Carry-lookahead beregner mente raskere ved å bruke hvilke bit som genererer og propagerer mente. I SIMD kan for eksempel fire 8-bits par adderes i en 32-bits enhet ved å holde mente innenfor hver bane.

Binær multiplikasjon uten fortegn er skift og addisjon. For hver 1-bit i multiplikatoren legger du til multiplikanden forskjøvet med bitens posisjon. I den enkle maskinvarevarianten begynner Product på 0, multiplikanden skiftes til venstre og multiplikatoren til høyre hver runde. For 6 × 5 gir de tre rundene produktverdier 6, 6 og 30. Ved binær divisjon kan du prøve å trekke fra en venstreforskjøvet divisor og deretter skifte den mot høyre for hver neste kvotientbit. En vellykket subtraksjon gir 1. Blir den negative, gjenopprettes resten og kvotientbiten blir 0. For 23 / 5 prøver du blant annet 20, 10 og 5. Første forsøk gir rest 3, og de neste forkastes. Kvotienten er 4, resten 3.

## IEEE 754 og fastpunkt

Fastpunkt bruker en avtalt plassering av binærkommaet og har konstant oppløsning. Med tre brøkbit har et heltallsmønster verdi lik heltallstolkingen delt på 8. Det gir enkel addisjon ved lik skalering, men et begrenset spenn. Flyttall flytter kommaet via eksponenten og gir mye større spenn. Oppløsningen varierer med størrelsen på tallet.

IEEE 754 binary32 har fortegn s i bit 31, eksponentfelt E i bit 30–23 og brøkfelt F i bit 22–0. Les E og F som heltall uten fortegn. For normaliserte tall er verdien $(-1)^s(1+F/2^{23})2^{E-127}$.

1. **Fra bit til desimal.** Skriv hvert heksadesimale siffer som fire bit og del ordet i 1, 8 og 23 bit. Bruk tabellen og trekk bias 127 fra eksponenten for et normalt tall. Eksempel: 0xC0B00000 gir s = 1, E = 129 og brøkbitene 011 etterfulgt av nuller. Da blir verdien $-(1+1/4+1/8)2^2=-5{,}5$.
2. **Fra desimal til bit.** Velg s fra fortegnet. Finn heltallet e slik at $2^e\le |x|<2^{e+1}$. For en normal verdi lagrer du E = e + 127 og koder brøkdelen $|x|/2^e-1$. For hvert brøkbit dobler du gjenværende brøk, tar heltallsdelen som neste bit og fortsetter med resten. Avrund til 23 bit, normalt til nærmeste med partall ved lik avstand. Det betyr at siste beholdte bit skal være 0 ved et eksakt midtpunkt. Mente ut av brøkfeltet øker eksponenten. Eksempel: $2{,}75=1{,}011_2\cdot2^1$ gir s = 0, E = 128, F med 011 først og deretter nuller. Sett feltene sammen til 32 bit før du grupperer til heksadesimalt. Resultatet er 0x40300000.
3. **Grensetilfellene.** Under normalområdet brukes E = 0 og $F=\operatorname{round}(|x|/2^{-149})$ med samme avrunding. F = 0 gir fortegnet null. F som runder opp til $2^{23}$ gir minste normale tall (E = 1, F = 0). Overflyt ut over eksponentområdet ved avrunding til nærmeste gir fortegnet uendelig. NaN kodes med E = 255 og et brøkfelt ulikt null.

| Eksponent E | Brøkfelt F | Tolkning |
|---|---|---|
| 1–254 | alle | normal verdi med implisitt 1 |
| 0 | utenom 0 | subnormal, $(-1)^s F\cdot2^{-149}$ |
| 0 | 0 | fortegnet null |
| 255 | 0 | fortegnet uendelig |
| 255 | utenom 0 | NaN |

Ved flyttallsaddisjon gjør du eksponentene like ved å høyreskifte signifikanden til tallet med minst eksponent. Kombiner signifikandene, normaliser og avrund. Ved multiplikasjon XOR-es fortegnene, de ubiaserte eksponentene adderes og signifikandene multipliseres før normalisering og avrunding.

Tren datasti med oppgave 2 på kont 2026, ordinær 2025, kont 2025 og ordinær 2024, samt ordinær 2023 oppgave 5 og kont 2023 oppgave 3. For ALU, multiplikasjon og flyttall, bruk ordinær 2025 oppgave 3–5, kont 2026 oppgave 3 og ordinær 2022 oppgave 6–7. For kombinatorikk, se kont 2024 oppgave 2, ordinær 2023 oppgave 3, kont 2023 oppgave 2, ordinær 2022 oppgave 4–5 og kont 2022 oppgave 3.`,
  formulas: [
    { name: '2-til-1-multiplekser', tex: String.raw`Y=\bar S D_0+S D_1` },
    { name: 'Fulladder', tex: String.raw`S=A\oplus B\oplus C_{in},\quad C_{out}=AB+AC_{in}+BC_{in}` },
    { name: 'Subtraksjon med en adder', tex: String.raw`A-B=A+\bar B+1\pmod{2^n}` },
    { name: 'Binær heltallsdivisjon', tex: String.raw`D=q\cdot d+r,\qquad 0\le r<d` },
    { name: 'Normalisert binary32', tex: String.raw`x=(-1)^s\left(1+\frac{F}{2^{23}}\right)2^{E-127}` },
    { name: 'Subnormal binary32', tex: String.raw`x=(-1)^s F\cdot2^{-149}` },
  ],
  pitfalls: [
    'For en store går rs2 til minnet som skrivedata, mens immediate går inn i ALU-en.',
    'Bruk X der oppgaven ber om det og mux-utgangen forkastes. MemRead og MemWrite må fortsatt angis.',
    'Branch og PCSrc har ulike roller. Se om oppgaven spør om opcodedekoding eller det faktiske PC-valget.',
    'Skill mellom ALUOp, ALU-kontrollens utgang og Operation-bitene inne i ALU-en.',
    'Ved subtraksjon må du både invertere B og sette første mente til 1.',
    'Følg multiplikand og multiplikator slik figuren kobler dem. Samme sluttprodukt kan ha andre mellomverdier.',
    'Ta bort eksponentbias og bruk den implisitte eneren når flyttallet er normalt. Vis feltgrensene også når de skjærer gjennom et heksadesimalt siffer.',
  ],
  questions: [
    { id: 'lw-kontroll', q: 'Gi RegWrite, ALUSrc, MemRead, MemWrite, MemtoReg, Branch og ALUOp for lw i standard enkeltsyklusdatasti.', a: 'I oppgitt rekkefølge: 1, 1, 1, 0, 1, 0, 00.' },
    { id: 'store-vei', q: 'For sw x12, −8(x3) er x3 = 100 og x12 = 44. Hva går til adresse og skrivedata i dataminnet, og hva settes MemtoReg til?', a: 'Adresse 100 − 8 = 92, skrivedata 44. MemtoReg = X fordi RegWrite = 0.' },
    { id: 'gren-pc', q: 'En beq ved PC = 100 har forskyvning −16 byte. Hva blir PCSrc og ny PC når operandene er ulike?', a: 'Zero = 0, så PCSrc = 0 og ny PC = 100 + 4 = 104.' },
    { id: 'r-type', q: 'ALUOp = 10, funct7 = 0100000 og funct3 = 000. Hva gjør ALU-en i standard enkeltsyklusdatasti?', a: 'Den subtraherer rs2-verdien fra rs1-verdien. ALU-koden er 0110.' },
    { id: 'sop', q: 'Y er 1 bare ved AB = 00 og 10. Skriv Y som sum av produkter og forenkle.', a: String.raw`$Y=\bar A\bar B+A\bar B=\bar B$.` },
    { id: 'dekoder', q: 'Hvilken utgang aktiveres når tobitstallet 11 går inn i en aktiv-høy 2-til-4-dekoder?', a: 'Y3, fordi binært 11 er 3.' },
    { id: 'fulladder', q: 'Hva blir sum og mente ut i en fulladder med A = 1, B = 0 og mente inn = 1?', a: '1 + 0 + 1 = 10 i binær, så sum = 0 og mente ut = 1.' },
    { id: 'alu-sub', q: 'Regn 3 − 5 med en 4-bits adder og vis hvordan første mente brukes.', a: 'B = 0101 inverteres til 1010. 0011 + 1010 + 1 = 1110, som er −2 på fire bit.' },
    { id: 'produkt', q: 'Gang 7 med 6 i en skift-og-adder-multiplikator med 6 som multiplikator. Hva er Product etter hver av de tre rundene?', a: '6 er binært 110. Bidragene er 0, 7 × 2 og 7 × 4, så Product er 0, 14 og 42.' },
    { id: 'divisjon', q: 'Del 27 på 6 ved å prøve 24, 12 og 6 i den rekkefølgen. Oppgi kvotient og rest.', a: '27 − 24 = 3 gir kvotientbit 1. De to neste forsøkene blir negative og gir 0 hver. Kvotienten er 100₂ = 4, resten 3.' },
    { id: 'fastpunkt', q: 'Hva er verdien av 0xF4 med åtte bit i toerkomplement og to brøkbit?', a: '0xF4 = 244 uten fortegn. (244 − 256)/4 = −3.' },
    { id: 'flyttall-koding', q: 'Kod −3,25 som binary32 i heksadesimal.', a: '3,25 = 1,101₂ × 2¹. s = 1, E = 128 og F begynner med 101. Resultatet er 0xC0500000.' },
    { id: 'flyttall-dekoding', q: 'Dekod binary32-ordet 0x41280000 til desimal.', a: 's = 0, E = 130 og brøkverdi 1/4 + 1/16. (1 + 1/4 + 1/16) × 2³ = 10,5.' },
    { id: 'subnormal', q: 'Hvilken verdi har binary32-ordet 0x00000002?', a: String.raw`E = 0 og F = 2, så verdien er $2\cdot2^{-149}=2^{-148}$.` },
    { id: 'flyttall-add', q: 'Hvorfor høyreskiftes signifikanden til operanden med minst eksponent ved flyttallsaddisjon?', a: 'Da kan begge signifikandene uttrykkes ved samme eksponent, slik at bit med samme plassverdi summeres.' },
    { id: 'simd', q: 'Hvorfor må mente sperres mellom banene ved fire parallelle 8-bits addisjoner i en 32-bits ALU?', a: 'En mente fra bit 7 i én bane skal ikke endre resultatet i nabobanen. Hver bane regner sin egen sum modulo 256.' },
  ],
  chapters: ['P&H 4.1–4.4', 'P&H A.1–A.3', 'P&H 3.1–3.6', 'P&H A.5'],
  lectures: ['F4 Enkeltsykelprosessor', 'E1 Kombinatorisk logikk', 'F5 Aritmetisk-logisk enhet', 'F6 Flyttall og flersykelprosessor'],
  exercises: ['Teoretisk øving 2', 'Teoretisk øving 3'],
  bookProblems: ['4.1', '4.3', '4.5', '4.7', 'A.5', 'A.7', 'A.8', 'A.10', 'A.11', '3.3', '3.6', '3.7', '3.8', '3.12', '3.18', '3.20', '3.21', '3.22', '3.23'],
}

export default topic

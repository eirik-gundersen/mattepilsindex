import type { Topic } from '../types'

const topic: Topic = {
  id: '1',
  title: 'Introduksjon og ytelse',
  short: 'Du beskriver hvordan en datamaskin er bygd opp og regner på kjøretid, effekt og ytelsesforbedringer.',
  goals: [
    { id: 'T1.1', title: 'Datamaskintyper og de sju store ideene', items: ['Skille de sju datamaskintypene etter hva de er laget for.', 'Gjenkjenne de sju arkitekturidéene og bruke riktige desimale og binære prefikser.'] },
    { id: 'T1.2', title: 'Under overflaten', items: ['Forklare rollene til applikasjoner, operativsystem, kompilator og maskinens fem hoveddeler.', 'Forklare lagrede programmer og beskrive trinnene fra silisiumskive til ferdig brikke.'] },
    { id: 'T1.3', title: 'Ytelse', items: ['Velge mellom kjøretid og gjennomstrømning og regne CPU-tid med Iron Law.', 'Forklare hvordan spenning og frekvens påvirker energi og effekt, og hvorfor testprogramsamlinger brukes.'] },
    { id: 'T1.4', title: 'Parallelle datamaskiner', items: ['Forklare hvorfor flerkjerneprosessorer er vanlige og bruke Amdahls lov til å regne på akselerasjon.'] },
  ],
  notes: String.raw`## Datamaskiner og arkitekturidéer

Datamaskintypene i F1 dekker ulike bruksområder. Ultralaveffektsystemer kan leve lenge på lite energi. Innvevde systemer styrer gjerne en bestemt funksjon og kan ha krav til pris, størrelse eller responstid. Mobiltelefoner prioriterer batteri og ytelse innenfor lite plass. Bærbare balanserer batteri, vekt og allmenn bruk. Stasjonære kan bruke mer plass og strøm. Servere leverer tjenester til mange brukere og prioriterer kapasitet og tilgjengelighet. Datasentre og superdatamaskiner samler mange maskiner for tjenester eller store beregninger.

De sju store idéene har hver en praktisk konsekvens. **Abstraksjon** lar for eksempel programmereren bruke ISA-en uten å vite hvordan ALU-en er koblet. **Gjør det vanlige tilfellet raskt** ved å prioritere arbeid som står for mye av kjøretiden. **Parallellitet** gjør flere operasjoner samtidig, mens **samlebånd** lar ulike steg behandle ulike instruksjoner samtidig. **Prediksjon** lar maskinen starte sannsynlig arbeid tidlig, for eksempel å hente instruksjoner etter en gren. **Minnehierarki** kombinerer små raske og større langsommere minner. **Redundans** gir pålitelighet, for eksempel ved å legge til bit som lar maskinen oppdage eller rette feil.

Skill mellom desimale prefikser som k, M og G ($10^3$, $10^6$, $10^9$) og binære prefikser som Ki, Mi og Gi ($2^{10}$, $2^{20}$, $2^{30}$). Én byte er åtte bit. En kapasitet på 2 MiB er $2\cdot2^{20}$ byte, mens 2 MB er $2\cdot10^6$ byte. Klokkefrekvens i GHz teller milliarder sykler per sekund.

## Under programmet

Applikasjonen gjør brukerens jobb. Kompilatoren oversetter høynivåkode til instruksjoner som maskinen kan utføre, ofte via assembly. Operativsystemet fordeler ressurser som CPU og minne, håndterer I/O og beskytter prosessene fra hverandre. ISA-en er grensesnittet som beskriver blant annet instruksjoner, registre og synlig oppførsel. Mikroarkitekturen bestemmer hvordan maskinvaren faktisk utfører instruksjonene.

De fem hoveddelene er inndata, utdata, minne, datasti og kontrollenhet. Datastien flytter og regner på data. Kontrollenheten bestemmer hvilke operasjoner og overføringer som skjer. Disse to delene utgjør prosessoren. I et lagret program ligger maskininstruksjonene i minnet sammen med data. Prosessoren henter neste instruksjon fra adressen i programtelleren (PC), dekoder den og utfører den. En gren kan endre adressen som hentes neste gang.

En integrert krets består av mange transistorer på en brikke. En sylinder av silisium skjæres i skiver (wafere). Flere prosesstrinn danner transistorer og forbindelser på skiven. Kretsene testes på skiven før den deles i enkeltbrikker. Brikker som består testen, monteres i kapsler, testes på nytt og leveres.

## Kjøretid og gjennomstrømning

| Mål | Hva du måler | Eksempel |
|---|---|---|
| Responstid | Tid fra start til ferdig resultat | Hvor lenge én bruker venter |
| Gjennomstrømning | Ferdige jobber per tidsenhet | Hvor mange forespørsler tjeneren kan gjøre ferdig per sekund |
| CPU-tid | Tid brukt av CPU på programmet | Antall utførte klokkesykler delt på klokkefrekvensen |

Målt veggklokketid kan også inneholde venting på I/O eller andre prosesser. For samme oppgave er ytelsen den inverse kjøretiden. Går kjøretiden fra 12 til 8 sekunder, er akselerasjonen $12/8=1{,}5$, altså 50 % høyere ytelse og omtrent 33 % kortere tid. En ekstra kjerne kan øke gjennomstrømningen ved å kjøre en uavhengig jobb samtidig, selv om den enkelte jobben bruker like lang tid. En testprogramsamling bør representere arbeidslasten man vil kjøpe eller designe maskinen for. Sammenlign målinger med samme program, inndata og definisjon av ytelse.

## Iron Law

CPU-tid er antall **utførte** instruksjoner ganger gjennomsnittlige sykler per instruksjon (CPI) ganger tid per sykel. Program, kompilator og ISA påvirker instruksjonstallet. Instruksjonsmiksen og datastien påvirker CPI, og maskinens kritiske sti begrenser hvor kort klokkeperioden kan være. En løkkekropp med fem instruksjoner som kjøres åtte ganger, bidrar med 40 utførte instruksjoner.

Med 75 % instruksjoner på én sykel og 25 % på fem blir CPI $0{,}75\cdot1+0{,}25\cdot5=2$. Ved $3\cdot10^8$ instruksjoner og 2 GHz blir det $6\cdot10^8$ sykler og 0,3 s CPU-tid. Hvis en endring reduserer CPI og samtidig senker frekvensen, beregner du produktet på nytt. Ved samme instruksjonstall faller tiden bare dersom CPI/frekvens faller. Vekt CPI med andelen **instruksjoner** i hver klasse. Vet du antallet per klasse, kan du summere sykler direkte.

## Energi, effekt og Amdahls lov

Effekt er energi per sekund. Med lik svitsjeaktivitet og effektiv kapasitiv last er dynamisk effekt proporsjonal med $V^2 f$. En halvering av frekvensen halverer da dynamisk effekt, men hvis jobben trenger like mange sykler, dobles kjøretiden og dynamisk energi for jobben blir den samme. Lavere spenning sparer dynamisk energi kvadratisk. Statisk lekkasje kan bruke energi også når lite arbeid utføres. Strømmen i ampere følger $I=P/V$ for gitt forsyningsspenning. Effekt- og varmegrenser gjør at frekvensen ikke kan økes fritt. Flere kjerner gir mer kapasitet når arbeidslasten kan fordeles.

Amdahls lov tar utgangspunkt i andelen av **opprinnelig tid** som blir raskere. Kan 80 % av tiden kjøres fire ganger raskere, blir ny tid $0{,}20+0{,}80/4=0{,}40$ av gammel tid, altså en akselerasjon på 2,5. Selv om den forbedrede delen ble momentant ferdig, ville de siste 20 % begrense akselerasjonen til 5. Ved ideell parallellisering på $p$ kjerner bruker du $p$ som akselerasjon for den parallelle delen. Synkronisering og kommunikasjon kan gjøre den faktiske gevinsten mindre.

Øv på ytelsesregning med kont 2026 oppgave 5.5 og ordinær 2024 oppgave 5.4.`,
  formulas: [
    { name: 'Iron Law', tex: String.raw`T_{\mathrm{CPU}}=N\cdot\mathrm{CPI}\cdot T_{\mathrm{clk}}=\frac{N\cdot\mathrm{CPI}}{f}` },
    { name: 'Vektet CPI', tex: String.raw`\mathrm{CPI}=\frac{\sum_i N_i\,\mathrm{CPI}_i}{\sum_i N_i}` },
    { name: 'Ytelse og akselerasjon', tex: String.raw`Y=\frac{1}{T},\qquad S=\frac{T_{\text{gammel}}}{T_{\text{ny}}}` },
    { name: 'Amdahls lov', tex: String.raw`S=\frac{1}{(1-p)+p/s}` },
    { name: 'Energi og effekt', tex: String.raw`P_{\mathrm{snitt}}=\frac{E}{T},\quad P=VI,\quad P_{\mathrm{dyn}}\propto C_{\mathrm{eff}}V^2 f` },
  ],
  pitfalls: [
    'Regn med dynamisk instruksjonstall. Ta med også kontrollinstruksjonene som utføres i løkka.',
    'Gi CPI-påslag bare for hendelsene som utløser dem, og bruk den nye frekvensen når du regner ny CPU-tid.',
    'Skill mellom prosent høyere ytelse og prosent kortere kjøretid.',
    'Bruk andelen av gammel kjøretid i Amdahls lov. En instruksjonsandel gir samme tall bare hvis den også svarer til tidsandelen.',
    'Gjør om sykler, GHz, ns og ps eksplisitt før du sammenligner tider.',
  ],
  questions: [
    { id: 'mib', q: 'Hvor mange byte er 3 MiB?', a: '3 × 2²⁰ = 3 145 728 byte.' },
    { id: 'typer', q: 'Nevn én viktig begrensning i et ultralaveffektsystem og ett vanlig mål for en server.', a: 'Ultralaveffektsystemet har et stramt energibudsjett. En server prioriterer ofte gjennomstrømning eller tilgjengelighet.' },
    { id: 'ideer', q: 'Hvilke arkitekturidéer brukes av et hurtigbuffer og en grenprediktor?', a: 'Minnehierarki og lokalitet gjør vanlige minneaksesser raske. Grenprediksjon bruker prediksjon for å hente sannsynlige instruksjoner tidlig.' },
    { id: 'lagret', q: 'Hva betyr prinsippet om lagrede programmer?', a: 'Programinstruksjoner er representert som bit i minnet og hentes ved hjelp av PC, på samme maskin som også lagrer og behandler data.' },
    { id: 'brikke', q: 'Hva gjøres med en mønstret wafer før og etter at den deles i brikker?', a: 'Kretsene testes på waferen. Etter oppdeling monteres fungerende brikker i kapsler og testes igjen.' },
    { id: 'ressurser', q: 'Hvem fordeler minnet mellom prosesser, og hvem oversetter C-koden til maskininstruksjoner?', a: 'Operativsystemet fordeler og beskytter minnet. Kompilatoren oversetter C, ofte via assembly.' },
    { id: 'gjennomstromning', q: 'To identiske kjerner fullfører hver én jobb på 4 s og kan jobbe samtidig. Hva er responstid og idealisert samlet gjennomstrømning?', a: '4 s per jobb og 2/4 = 0,5 jobber/s.' },
    { id: 'cpu-tid', q: 'Et program kjører 240 millioner instruksjoner ved CPI 1,5 og 1,8 GHz. Hva er CPU-tiden?', a: '240 × 10⁶ × 1,5 / (1,8 × 10⁹) = 0,20 s.' },
    { id: 'cpi', q: 'Et program kjører 120 instruksjoner på én sykel hver og 30 instruksjoner på fire sykler hver. Hva er CPI?', a: '(120 × 1 + 30 × 4)/150 = 1,6.' },
    { id: 'frekvensbytte', q: 'Samme instruksjonstall kjøres først med CPI 2,4 ved 3 GHz og så med CPI 1,4 ved 2 GHz. Hva er akselerasjonen?', a: '(2,4/3)/(1,4/2) = 8/7 ≈ 1,14.' },
    { id: 'energi', q: 'En jobb bruker konstant 6 W i 5 sekunder. Hvor mye energi går med?', a: '6 J/s × 5 s = 30 J.' },
    { id: 'spenning', q: 'Spenningen skaleres med 0,9 og frekvensen med 0,8. Hva blir forholdet mellom ny og gammel dynamisk effekt ved lik effektiv kapasitiv last?', a: '0,9² × 0,8 = 0,648, altså 64,8 % av opprinnelig effekt.' },
    { id: 'amdahl', q: '60 % av kjøretiden akselereres med en faktor på 3. Hva er samlet akselerasjon?', a: 'Ny tid er 0,4 + 0,6/3 = 0,6 av gammel tid. Akselerasjonen er 1/0,6 ≈ 1,67.' },
    { id: 'benchmark', q: 'Hvorfor bør du sammenligne maskiner med en testprogramsamling som ligner den reelle arbeidslasten?', a: 'Instruksjonsmiks, minnebruk og parallellitet varierer mellom programmer. Rangeringen kan derfor avhenge av jobben som måles.' },
  ],
  chapters: ['P&H 1.1–1.9', 'P&H 1.11'],
  lectures: ['F1 Introduksjon og ytelse', 'F2 Ytelse og instruksjoner 1'],
  exercises: ['Teoretisk øving 1'],
  bookProblems: ['1.1', '1.2', '1.3', '1.11', '1.6', '1.7', '1.9', '1.10', '1.16'],
}

export default topic

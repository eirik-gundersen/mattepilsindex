import type { Topic } from '../types'

const topic: Topic = {
  id: '6',
  title: 'Minnesystemet',
  short: 'Minnehierarkiet utnytter lokalitet for å tilby rask tilgang, stor kapasitet og separate adresserom.',
  goals: [
    {
      id: 'T6.1',
      title: 'Minnehierarki og hurtigbuffer',
      items: [
        'Forklare lokalitet i tid og rom og vise hvordan programmet og minnehierarkiet utnytter den.',
        'Tegne og bruke direkte tilordnede, settassosiative og fullt assosiative hurtigbuffere med én eller flere ord per blokk.',
        'Forklare skrivestrategier, kobling til samlebåndet og hvordan treff og bom på flere nivåer påvirker ytelsen.',
      ],
    },
    {
      id: 'T6.2',
      title: 'Minneteknologier',
      items: [
        'Skille flyktig fra ikke-flyktig minne og forklare hvordan hastighet og kostnad per bit bestemmer bruken av SRAM, DRAM, flash og magnetisk disk.',
        'Tegne SRAM med låser og dekoder og forklare DRAM-cellen og oppslag med rad- og kolonneadresse.',
      ],
    },
    {
      id: 'T6.3',
      title: 'Virtuelt minne',
      items: [
        'Forklare adresseoversettelse, TLB, prosessisolasjon, sidefeil og arbeidsdelingen mellom maskinvare og operativsystem.',
        'Forklare hva en virtuell maskin er.',
      ],
    },
  ],
  notes: String.raw`
## Lokalitet og hierarki

**Lokalitet i tid** betyr at samme adresse sannsynligvis brukes igjen snart, som en instruksjon i en løkke. **Lokalitet i rom** betyr at nærliggende adresser sannsynligvis brukes snart, som påfølgende elementer i en tabell. Gi en konkret tilgang for hver type. At data blir aksessert på nytt gir særlig god treffrate når arbeidssettet får plass mellom gjenbrukene. Lange steg i adressene kan gi mindre nytte av hver innlastet blokk. Gjennomløp i lagringsrekkefølge og oppdeling i fliser som får plass i hurtigbufferet, kan forbedre treffraten.

Små, raske hurtigbuffere nær kjernen holder kopier av blokker fra større og tregere nivåer. IF bruker gjerne en egen instruksjonshurtigbuffer og MEM en datahurtigbuffer. Separate buffere lar begge stegene gjøre oppslag samtidig. Ved bom må den nødvendige blokka hentes fra neste nivå. I et enkelt samlebånd kan instruksjoner stanse mens oppslaget fullføres.

## Organisering og adresseformat

| Organisering | Plassering av en minneblokk | Oppslag |
|---|---|---|
| Direkte tilordnet (direkte avbildet) | Én bestemt plass | Sammenlikn én tag. |
| Settassosiativ med $W$ veier | Én av $W$ plasser i ett bestemt sett | Sammenlikn alle taggene i settet parallelt. |
| Fullt assosiativ | En hvilken som helst plass | Ett sett, sammenlikn alle taggene. |

Indeksen velger settet. Hver vei har et gyldighetsbit, en tag og data. En vei treffer når gyldighetsbiten er 1 og taggene er like. Treffsignalene velger vei, og offset velger byte eller ord inne i blokka. Høyere assosiativitet kan minske konfliktbom, med flere sammenliknere og dyrere datavalg som kostnad.

**Oppskrift.** Anta 32-bits byteadresser, 48 KiB datakapasitet, 3 veier og 32 B per blokk.

1. Beregn blokkoffset. $32=2^5$ byte gir fem offsetbit, bit 4–0. Med 4 B per ord velger bit 4–2 ord og bit 1–0 byte i ordet.
2. Finn antall plasser. $48\cdot1024/32=1536$ blokker. Del på tre veier, slik at det blir $1536/3=512=2^9$ sett.
3. Bruk ni indeksbit rett over offset, bit 13–5. Naboblokker går da normalt til hvert sitt sett. Indeksen teller sett selv når hvert sett har flere plasser.
4. Bruk resten til tag. $32-9-5=18$ bit, altså bit 31–14.
5. For adressen 0x0000D16B er offset $11$, blokknr. $\lfloor 53611/32\rfloor=1675$, indeks $1675\bmod512=139$ og tag $\lfloor1675/512\rfloor=3$. Sammenlikn tag 3 mot gyldige veier i sett 139.

Gå motsatt vei når formatet er gitt. Ni indeksbit og fem offsetbit gir $2^9$ sett og $2^5$ B per blokk. Gang også med antall veier. Ved spørsmål om metadata ganges tagbredden med **antall plasser**, og gyldighets- og dirty-bit regnes hver for seg hvis de etterspørres.

## Bom, skriving og utskifting

**De tre C-ene** klassifiserer bom. Første tilgang til en blokk gir førstegangs- eller tvungen bom (compulsory). En senere bom som også ville skjedd med samme kapasitet og full assosiativitet under LRU, er kapasitetsbom (capacity) i den vanlige 3C-modellen. En ekstra bom fordi blokker konkurrerer om samme sett, er konfliktbom (conflict). Ved bom brukes en ledig plass hvis mulig. Ellers må en blokk byttes ut. Direkte tilordning gir én kandidat. LRU velger den minst nylig brukte, FIFO den eldste innlastede og tilfeldig utskifting velger en tilfeldig kandidat.

Ved **gjennomskriving** (write-through) sendes endringen også nedover, ofte via en skrivebuffer. Ved **tilbakeskriving** (write-back) oppdateres blokka lokalt og merkes endret med et dirty-bit. Ved utskifting må endrede blokker skrives ned. Ved skrivebom kan systemet hente blokka og oppdatere den (write-allocate) eller skrive direkte til neste nivå (no-write-allocate). Vanlige kombinasjoner er tilbakeskriving med allokering og gjennomskriving uten allokering.

## Gjennomsnittlig aksesstid

Betal oppslagstiden for hvert nivå forespørselen faktisk besøker. L2s lokale bomrate gjelder bare forespørslene som bommet i L1. Ved serielle oppslag er $\mathrm{AMAT}=t_1+m_1(t_2+m_2t_M)$, der $m_i$ er lokale bomrater og hver $t$ er ekstra latens for det aktuelle nivået. Et oppgitt samlet bomtillegg kan allerede inneholde latensen til neste nivå.

Eksempel med $t_1=2$, $t_2=9$, $t_M=70$ sykler og lokale bomrater på 20 % og 25 %. L1 treffes av 80 %, L2 av $0{,}20\cdot0{,}75=15$ % og minnet av $0{,}20\cdot0{,}25=5$ %. Bruk latensene 2, 11 og 81, slik at AMAT blir $0{,}80\cdot2+0{,}15\cdot11+0{,}05\cdot81=7{,}3$ sykler. Når basiskjøringen allerede inkluderer L1-treff, kan du ved full stans legge til antall aksesser per instruksjon ganger forventet bomtillegg per aksess. Bruk Amdahls lov hvis bare en oppgitt del av original kjøretid påvirkes.

## Minneteknologier

| Type | Lagring og egenskap | Typisk bruk |
|---|---|---|
| SRAM | Flyktige låser, ingen oppfrisking mens strømmen er på. Raskest og dyrest per bit av disse. | Hurtigbuffer |
| DRAM | Flyktig kondensatorladning, krever oppfrisking. Tettere og tregere enn SRAM. | Hovedminne |
| Flash | Ikke-flyktig halvlederminne, begrenset antall skrivesykluser og tregere tilgang enn DRAM. | SSD |
| Magnetisk disk | Ikke-flyktig magnetisering, mekanisk søk og rotasjon gir høy latens og lav kostnad per bit. | Masselagring |

I SRAM-eksemplet i A.9.3 velger en dekoder en ordlinje. Hver rad har én lås per bit. Skriveaktivering og valgt rad lar inngangsbitene lagres. Tristate-utgangene lar bare valgt rad drive de felles bitlinjene. Større matriser bruker deler av adressen til radvalg og resten til kolonnevalg. I DRAM kobler en transistor kondensatoren til bitlinja. Lesing forstyrrer ladningen, så raden leses til radbufferen og skrives tilbake. En ny kolonne i åpen rad kan velges uten å åpne raden på nytt. Flash fordeler skrivingene med slitasjeutjevning (wear leveling).

## Virtuelt minne

En virtuell adresse har virtuelt sidenummer (VPN) og sideoffset. Sidetabellen til prosessen gir fysisk rammenummer (PPN) og status og rettigheter. Med 4 KiB sider har offset 12 bit. Bytt ut sidenummeret og behold offset, slik at for eksempel VPN 0x17 med offset 0x2A0 blir fysisk adresse 0x052A0 når PPN er 0x05. Separate kart og håndhevede rettigheter isolerer prosesser. Operativsystemet setter opp tabellene og håndterer feil, mens maskinvaren oversetter og kontrollerer rettighetene ved aksess.

En **TLB** (Translation Lookaside Buffer) mellomlagrer nyere adresseoversettelser og rettigheter. Et treff unngår oppslag i sidetabellen. En TLB-bom utløser et tabelloppslag i maskinvare eller via programvare, avhengig av arkitekturen. Ved gyldig oversettelse kan TLB fylles og aksessen fortsette. Hvis en lovlig side mangler i fysisk minne, tar prosessoren et presist sideunntak. Operativsystemet skaffer en ramme, henter eller oppretter siden, oppdaterer tabellen og lar instruksjonen prøves på nytt. En ulovlig adresse eller tilgang behandles som en feil. En virtuell maskin lar et gjesteoperativsystem kjøre mot virtualisert maskinvare som styres av en hypervisor.

Øv på k26 oppgave 6 og d25 oppgave 7 for adressefelt og AMAT, k25 oppgave 4 for lokalitet og tagplass og d24 oppgave 5 for AMAT, ytelse og virtuelt minne.
`,
  formulas: [
    { name: 'Sett og datakapasitet', tex: String.raw`S=\frac{C}{W B},\qquad C=S W B` },
    { name: 'Offset-, indeks- og tagbredde for en A-bits byteadresse', tex: String.raw`o=\log_2 B,\qquad i=\log_2 S,\qquad t=A-i-o` },
    { name: 'Tag, indeks og offset for byteadresse a', tex: String.raw`b=\lfloor a/B\rfloor,\qquad \mathrm{tag}=\lfloor b/S\rfloor,\qquad \mathrm{indeks}=b\bmod S,\qquad \mathrm{offset}=a\bmod B` },
    { name: 'AMAT med én hurtigbuffer', tex: String.raw`\mathrm{AMAT}=t_{\mathrm{treff}}+m\cdot t_{\mathrm{bomtillegg}}` },
    { name: 'AMAT med to serielle nivåer og lokale bomrater', tex: String.raw`\mathrm{AMAT}=t_1+m_1(t_2+m_2t_M)` },
    { name: 'Ekstra CPI ved full stans og separate hurtigbuffere', tex: String.raw`\Delta\mathrm{CPI}=m_I P_I+f_{\mathrm{data}}m_D P_D` },
  ],
  pitfalls: [
    'Beskriv tid og rom for hver tabell det spørres om. Vurder gjenbruksavstand og blokkstørrelse i argumentet (k25 4.1).',
    'Gjør om til byte og del antall plasser på veier før du beregner indeksbredden. Bit 0 er minst signifikant og ligger i offsetfeltet (d24 5.2, d25 7.1–7.2).',
    'Regn taglagring per blokkplass, og hold tagbiter og datakapasitet fra hverandre (k25 4.3–4.4).',
    'Bruk lokale bomrater betinget på at forespørselen når nivået. Betal også latensen for tidligere bomoppslag (d24 5.3, d25 7.4, k26 6.2).',
    'Skaler bare delen av kjøretiden som påvirkes av raskere minne (d24 5.4).',
    'Forklar både hva TLB lagrer og hvilket ekstra minneoppslag den sparer (d25 7.5, d24 5.5).',
  ],
  questions: [
    { id: 'lokalitet', q: String.raw`En løkke leser en tabell sekvensielt og gjentar gjennomløpet. Hva gir lokalitet i rom og hva kan gi lokalitet i tid?`, a: String.raw`Påfølgende elementer kan ligge i samme blokk, som gir romlig lokalitet. Neste gjennomløp leser de samme adressene og kan gjenbruke blokker hvis de fortsatt ligger i hurtigbufferet.` },
    { id: 'adresseformat', q: String.raw`En 4-veis hurtigbuffer har 64 KiB datakapasitet, 64 B blokker og 36-bits byteadresser. Oppgi bitfeltene.`, a: String.raw`Offset er 6 bit (5–0). Det er $65536/(64\cdot4)=256$ sett, så indeks er 8 bit (13–6). Tag blir $36-8-6=22$ bit (35–14).` },
    { id: 'adresseoppslag', q: String.raw`En direkte tilordnet hurtigbuffer har 16 sett og 16 B blokker. Hvilken tag, indeks og offset har byteadresse 0x3AB?`, a: String.raw`Tag 3, indeks 10 og offset 11. Begge de to nederste heksadesimale sifrene er egne 4-bits felt, med B for offset og A for indeks.` },
    { id: 'kapasitet', q: String.raw`En 8-veis hurtigbuffer har 7 indeksbit og 5 offsetbit i byteadresser. Hva er datakapasiteten?`, a: String.raw`$2^7\cdot8\cdot2^5=32768$ B = 32 KiB.` },
    { id: 'tagplass', q: String.raw`En 2-veis hurtigbuffer med 128 sett har 19 tagbiter per plass. Hvor mange byte går til taggene alene?`, a: String.raw`$128\cdot2\cdot19=4864$ bit, altså $4864/8=608$ B.` },
    { id: 'amat', q: String.raw`L1, L2 og hovedminne har ekstra latenser på henholdsvis 1, 12 og 90 sykler. De lokale bomratene er 10 % i L1 og 40 % i L2. Finn AMAT ved serielle oppslag.`, a: String.raw`$1+0{,}10(12+0{,}40\cdot90)=5{,}8$ sykler.` },
    { id: 'minnecpi', q: String.raw`Basis-CPI er 1. Hver instruksjon gir én instruksjonsaksess med 2 % bomrate. 30 % av instruksjonene gir én dataaksess med 5 % bomrate. Hver bom gir 20 ekstra sykler med full stans. Finn CPI.`, a: String.raw`$1+0{,}02\cdot20+0{,}30\cdot0{,}05\cdot20=1{,}7$.` },
    { id: 'konflikt', q: String.raw`To blokker er de eneste som aksesseres og brukes vekselvis. Begge tilordnes samme sett i en direkte tilordnet hurtigbuffer med 16 plasser. Hvilke bomtyper oppstår?`, a: String.raw`Begge førsteoppslag er tvungne bom. Senere bom er konfliktbom fordi de to kunne fått plass samtidig i en fullt assosiativ hurtigbuffer med 16 plasser.` },
    { id: 'utskifting', q: String.raw`I et fullt 2-veis sett ble A lastet inn før B, og så ble A lest igjen. En ny blokk C skal inn. Hvilken blokk kastes med LRU og FIFO?`, a: String.raw`LRU kaster B fordi den ble brukt minst nylig. FIFO kaster A fordi den ble lastet inn først.` },
    { id: 'skriving', q: String.raw`En write-back-buffer med write-allocate bommer på en skriv. Hva skjer med blokka når den blir tatt inn og senere kastes?`, a: String.raw`Blokka hentes, endres lokalt og merkes dirty. Ved utskifting skrives den endrede blokka tilbake til neste nivå.` },
    { id: 'sram-dram', q: String.raw`Hvorfor brukes normalt SRAM i hurtigbufferet og DRAM i hovedminnet?`, a: String.raw`Raske SRAM-låser gir kort tilgangstid, men koster mer per bit. DRAMs kondensatorceller gir høyere tetthet og lavere kostnad, med tregere oppslag og behov for oppfrisking.` },
    { id: 'dramside', q: String.raw`Hvorfor kan en DRAM-aksess til en ny kolonne i en åpen rad være raskere enn en aksess til en annen rad?`, a: String.raw`Raden ligger allerede i radbufferen. En ny kolonne kan velges direkte fra bufferen, mens en annen rad må åpnes først.` },
    { id: 'sideadresse', q: String.raw`Sidestørrelsen er 8 KiB. Virtuell byteadresse 0xB234 tilhører VPN 5, som mappes til fysisk ramme 3. Finn fysisk adresse.`, a: String.raw`Siden er 0x2000 B, så offset er 0x1234. Fysisk adresse er $3\cdot8192+4660=29236$ = 0x7234.` },
    { id: 'tlb-sidefeil', q: String.raw`Hva er forskjellen på en TLB-bom og en sidefeil for en side som mangler i fysisk minne?`, a: String.raw`TLB-bom betyr at oversettelsen må hentes fra sidetabellen. Den kan finnes der for en side som allerede ligger i minnet. Sidefeil for en lovlig, ikke-resident side krever at operativsystemet gjør siden tilgjengelig.` },
    { id: 'isolasjon', q: String.raw`Hvordan kan to prosesser bruke samme virtuelle adresse uten å dele den fysiske minneplassen?`, a: String.raw`De bruker separate sidetabeller som kan oversette samme VPN til ulike fysiske rammer. Maskinvaren sjekker tilgangsrettighetene for gjeldende prosess.` },
  ],
  chapters: ['P&H 5.1', 'P&H 5.3–5.4', 'P&H 5.2 og A.9', 'P&H 5.6–5.7', 'P&H 5.16–5.17'],
  lectures: ['F9 Høyytelsesprosessorer og minnehierarki', 'F10 Minneteknologi og bedre hurtigbuffer', 'F11 Virtuelt minne og parallelle datamaskiner', 'F13 Ønskereprise'],
  exercises: ['Teoretisk øving 6'],
  bookProblems: ['5.1', '5.2', '5.3', '5.5', '5.7', '5.10', '5.11', '5.16', '5.19'],
}

export default topic

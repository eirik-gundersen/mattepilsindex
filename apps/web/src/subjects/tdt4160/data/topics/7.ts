import type { Topic } from '../types'

const topic: Topic = {
  id: '7',
  title: 'Parallelle datamaskiner',
  short: 'Parallelle datamaskiner bruker flere utføringsenheter for å øke ytelsen innenfor grensene som settes av avhengigheter og dataflytting.',
  goals: [
    {
      id: 'T7.1',
      title: 'Ytelse og Flynns taksonomi',
      items: [
        'Forklare hvorfor uavhengige jobber er lettere å parallellisere enn ett program, og bruke Amdahls lov og sterk og svak skalering.',
        'Klassifisere maskiner etter instruksjons- og datastrømmer og gi eksempler på SISD, SIMD og MIMD.',
        'Bruke operasjonsintensitet og roofline til å finne ytelsesgrensen på en gitt maskin.',
      ],
    },
    {
      id: 'T7.2',
      title: 'Multiprosessorer',
      items: [
        'Beskrive organiseringen av flerkjerneprosessorer og av multiprosessorer med delt eller distribuert minne.',
        'Forklare behovet for synkronisering, hurtigbufferkoherens og minnekonsistens og skissere løsningene.',
      ],
    },
    {
      id: 'T7.3',
      title: 'Akseleratorer',
      items: [
        'Forklare hvordan GPU-er organiseres og programmeres, og sammenlikne dem med vektorprosessorer og SIMD-instruksjoner.',
        'Forklare hvorfor heterogene systemer kombinerer CPU, GPU og domenespesifikke akseleratorer, og hvor effektivitetsgevinsten kommer fra.',
      ],
    },
  ],
  notes: String.raw`
## Flynns taksonomi

Klassifiser på to akser. Tell uavhengige instruksjonsstrømmer, og se om de opererer på én eller flere datastrømmer. Oppgi hvilket nivå du klassifiserer. Én instruksjonsstrøm kan fortsatt ha flere instruksjoner i et samlebånd.

| Klasse | Instruksjonsstrømmer | Datastrømmer | Eksempel eller tolkning |
|---|---|---|---|
| SISD | Én | Én | En skalar kjerne som kjører én instruksjonsstrøm. |
| SIMD | Én | Flere | En vektoraddisjon som summerer flere uavhengige elementpar. |
| MISD | Flere | Én | Flere ulike instruksjonsstrømmer behandler samme datastrøm. Klassen er uvanlig. |
| MIMD | Flere | Flere | Flere kjerner kjører uavhengige tråder på egne data. |

SIMD fordeler kostnaden ved instruksjonshenting og dekoding på flere dataelementer. Hvis elementene trenger forskjellige operasjoner på grunn av en gren, kan den ene grenen utføres med de andre banene maskert, deretter omvendt. Da står noen baner uvirksomme i hver omgang. Et system kan bestå av MIMD-kjerner med SIMD-enheter inni hver kjerne.

## Amdahls lov og skalering

Uavhengige jobber kan fordeles direkte på tilgjengelige kjerner. Inne i ett program må parallelt arbeid utnyttes uten å bryte dataavhengigheter. Tråder kan måtte utveksle data, synkronisere eller vente på at den tregeste blir ferdig. Avhengigheter, ujevn arbeidsfordeling og kommunikasjonskostnad kan derfor begrense gevinsten.

Ved **sterk skalering** holdes problemet fast. Hvis andelen $s$ av kjøretiden på én kjerne er seriell, blir ideell tid relativt til én kjerne $s+(1-s)/p$ på $p$ kjerner. Speedup er den inverse. Med 10 % seriell tid og seks kjerner får vi $0{,}10+0{,}90/6=0{,}25$ av opprinnelig tid, altså $4\times$ speedup. Selv med uendelig mange kjerner er grensen $10\times$ i modellen. Modellen antar perfekt fordeling av den parallelle delen uten ekstra kostnad.

Ved **svak skalering** vokser den totale arbeidsmengden med antall kjerner, slik at arbeid per kjerne er omtrent konstant. Ideelt holder kjøretiden seg lik selv når problemet vokser. Sammenlikn for eksempel én kjerne med én del av et rutenett og åtte kjerner med åtte like store deler. Økt tid kan skyldes mer kommunikasjon eller synkronisering. Oppgi problemstørrelse sammen med antall kjerner, ellers er en tidsmåling vanskelig å tolke.

## Delt minne, distribuert minne og synkronisering

I en flerkjerneprosessor har kjernene ofte egne små hurtigbuffere og et større delt siste nivå. Private buffere gir raske lokale oppslag og flere parallelle tilganger, mens et delt nivå kan fordele kapasitet mellom kjernene og redusere trafikken til hovedminnet. Med **delt minne** kommuniserer tråder via laster og lagringer i samme adresserom. Det er praktisk for delte datastrukturer, men øker behovet for synkronisering og trafikk for å holde kopier oppdatert. Med **distribuert minne** har hver node lokalt minne. Noder kommuniserer ved meldinger over nettverket. Det er lettere å øke den samlede kapasiteten, mens programmer må planlegge datafordeling og betale for kommunikasjonen. En klynge kan ha delt minne innen hver node og distribuert minne mellom nodene.

- **Synkronisering** styrer når tråder får gå videre. En økning av en delt teller består vanligvis av lesing, addisjon og skriving. To tråder kan lese samme verdi og overskrive hverandres oppdatering. Bruk en atomisk operasjon eller en lås rundt den kritiske seksjonen. Atomisk test-og-sett kan brukes til å ta en lås, og en barriere kan vente på at alle trådene når samme punkt.
- **Hurtigbufferkoherens** gjelder én adresse. Kjerner må bli enige om rekkefølgen på skrivinger til adressen. Når en kjerne vil skrive til en blokk, kan protokollen gi den eksklusiv skriverett og ugyldiggjøre andre kopier. Senere lesere får da den oppdaterte verdien når de henter blokka.
- **Minnekonsistens** angir hvilke synlige rekkefølger som er tillatt på tvers av adresser. En produsent som skriver data og setter et klarflagg, må bruke synkronisering som sørger for at en konsument som ser flagget, også kan se dataene. Rekkefølge kan sikres på de aktuelle stedene med minnebarrierer eller synkroniseringsprimitiver med passende ordningsgarantier.

## Roofline og operasjonsintensitet

**Operasjonsintensitet** er antall operasjoner per byte overført over minnegrensen du analyserer. I en DRAM-roofline teller du trafikken til og fra DRAM. Gjenbruk fra hurtigbuffer kan derfor gi høyere intensitet uten å øke regnearbeidet. Bruk samme definisjon av en operasjon i intensiteten og maskinens maksimale ytelse, for eksempel FLOP når toppytelsen er i FLOP/s.

Multipliser minnebåndbredde med intensitet for å finne hvor mye beregning minnet kan forsyne per sekund. **Roofline** gir den laveste av denne verdien og regneenhetenes toppytelse. Skjæringspunktet er toppytelse delt på båndbredde. Med $960$ GFLOP/s og $120$ GB/s ligger kneet ved $8$ FLOP/B. Ved $3$ FLOP/B er programmet minnebundet med tak $360$ GFLOP/s. Ved $10$ FLOP/B er taket $960$ GFLOP/s og programmet er beregningsbundet i modellen. Målt ytelse kan ligge lavere, for eksempel på grunn av tilgangsmønster eller ujevnt arbeid.

## GPU og domenespesifikke akseleratorer

En **heterogen datamaskin** kombinerer prosesseringselementer med ulike egenskaper. CPU-en håndterer generell kontrollflyt og oppgaver med begrenset parallellitet. En GPU har mange utføringsbaner og prioriterer gjennomstrømning. Ved generell GPU-beregning starter verten en kjernefunksjon (kernel) med mange tråder. Trådens indeks bestemmer vanligvis hvilket element den behandler. Maskinvaren grupperer trådene, eksempelvis i warps, og utsteder samme instruksjon for aktive tråder i en gruppe. Denne modellen kalles SIMT (single instruction, multiple threads). Ved divergerende grener bruker gruppen maskering, og den kan måtte utføre begge veiene etter tur. GPU-en kan skjule ventetid ved å velge en annen klar gruppe mens én gruppe venter på data.

SIMD-instruksjoner bruker typisk en fast bredde med flere elementer i ett register. Vektorprosessorer kan støtte fleksibel vektorlengde. GPU-maskinvaren grupperer mange logiske tråder med hver sin tilstand, mens programmereren skriver kjernen som kode for én tråd. Innen en gruppe likner utføringen SIMD. Flere grupper kan være på forskjellige steder i programmet.

En **domenespesifikk akselerator** (DSA) tilpasser datasti og minnesystem til en familie av oppgaver. En matriseakselerator kan gjenbruke operander i lokalt minne, ha mange elementer for multiplikasjon og addisjon og bruke færre bit når nøyaktighetskravet tillater det. Enklere instruksjonsbehandling frigjør plass og energi til beregningsenheter og minne. Gevinsten avhenger av at oppgaven passer til spesialiseringen og at dataflytting og annet arbeid lar seg amortisere.

Øv på k25 oppgave 5 om Flynn, flerkjerneutfordringer og akseleratorer, og d25 oppgave 8.2 om SIMD og forgrening.
`,
  formulas: [
    { name: 'Speedup og parallell effektivitet', tex: String.raw`S_p=\frac{T_1}{T_p},\qquad E_p=\frac{S_p}{p}` },
    { name: 'Amdahl med akselerert andel f og lokal speedup r', tex: String.raw`S=\frac{1}{(1-f)+f/r}` },
    { name: 'Amdahl med seriell andel s og p kjerner', tex: String.raw`S_p=\frac{1}{s+(1-s)/p},\qquad S_{\infty}=\frac{1}{s}\quad(s>0)` },
    { name: 'Operasjonsintensitet', tex: String.raw`I=\frac{N_{\mathrm{operasjoner}}}{N_{\mathrm{byte}}}` },
    { name: 'Roofline og knepunkt', tex: String.raw`P\le\min(P_{\mathrm{topp}},B\,I),\qquad I_{\mathrm{kne}}=\frac{P_{\mathrm{topp}}}{B}` },
  ],
  pitfalls: [
    'Tell instruksjons- og datastrømmer og begrunn nivået du klassifiserer. En GPU-gruppe har typisk én instruksjonsstrøm for flere datastrømmer (k25 5.1).',
    'Oppgi både forskjell, gevinst og utfordring når det spørres om SIMD. Forklar hvordan divergens fører til maskering (d25 8.2).',
    'Knytt en konkret flerkjerneutfordring til riktig mekanisme. Atomisk låsing, koherens og konsistens løser ulike problemer (k25 5.2).',
    'Forklar hvordan hver valgt DSA-strategi sparer for eksempel areal, energi eller minnetrafikk (k25 5.4).',
    'Bruk seriell andel fra én kjerne i Amdahls lov. I roofline må operasjoner og overførte byte gjelde det samme arbeidet.',
  ],
  questions: [
    { id: 'flynn', q: String.raw`Klassifiser én skalar instruksjonsstrøm, én vektoraddisjon over flere elementer og fire uavhengige CPU-tråder etter Flynn. Hva betyr MISD?`, a: String.raw`Henholdsvis SISD, SIMD og MIMD. MISD betyr flere instruksjonsstrømmer på én datastrøm.` },
    { id: 'simd-maske', q: String.raw`I åtte SIMD-baner går tre elementer til den ene grenen av en if og fem til den andre. Hvordan kan maskering gi riktig resultat?`, a: String.raw`Første vei kjøres med tre aktive baner, andre vei med de fem andre aktive. De maskerte banene oppdateres ikke i den aktuelle omgangen.` },
    { id: 'amdahl', q: String.raw`En oppgave tar 80 s på én kjerne. 20 % av tiden er seriell, og resten fordeles perfekt på åtte kjerner. Finn ny tid og speedup.`, a: String.raw`$80\cdot0{,}20+80\cdot0{,}80/8=16+8=24$ s. Speedup er $80/24=10/3\approx3{,}33$.` },
    { id: 'amdahl-grense', q: String.raw`Hva er ideell maksimal speedup hvis 4 % av tiden på én kjerne er seriell og resten kan parallelliseres?`, a: String.raw`$1/0{,}04=25$ når antall kjerner går mot uendelig.` },
    { id: 'skalering', q: String.raw`Du øker fra 4 til 16 kjerner. Hvilken problemstørrelse velger du for sterk og svak skalering?`, a: String.raw`Sterk skalering beholder problemstørrelsen. Svak skalering firedobler arbeidet, slik at hver kjerne får like mye arbeid som før.` },
    { id: 'minnemodell', q: String.raw`Hvordan utveksler tråder i delt minne data, og hvordan gjør prosesser på separate noder med distribuert minne det?`, a: String.raw`Tråder i delt minne bruker laster og lagringer til felles data med synkronisering. Nodene sender meldinger over nettverket mellom lokale minner.` },
    { id: 'teller', q: String.raw`To kjerner leser samme tellerverdi og skriver hver sin beregnede verdi én større. Hvorfor kan én økning gå tapt selv om hurtigbufferne er koherente?`, a: String.raw`De to lesingene kan skje før noen av skrivingene. Koherens gjør ikke les–endre–skriv atomisk. En atomisk økning eller en lås løser det.` },
    { id: 'koherens', q: String.raw`To kjerner har kopiert samme minneblokk. Hva gjør en ugyldiggjørende koherensprotokoll når én kjerne skal skrive til blokka?`, a: String.raw`Den gir skriveren eksklusiv skriverett og ugyldiggjør den andre kopien. Ved neste lesing må den andre kjernen hente en gyldig kopi.` },
    { id: 'konsistens', q: String.raw`En produsent skriver data til én adresse og setter et klarflagg på en annen. Hvilket problem løses ved å ordne disse tilgangene med synkronisering?`, a: String.raw`Minnekonsistens på tvers av adresser. En konsument som observerer flagget via riktig synkronisering, må også kunne observere de foregående dataskrivingene.` },
    { id: 'intensitet', q: String.raw`En kjernefunksjon utfører 36 millioner FLOP og overfører 6 millioner byte mellom DRAM og prosessor. Hva er intensiteten?`, a: String.raw`$36/6=6$ FLOP/B.` },
    { id: 'roofline', q: String.raw`Maskinen gir maksimalt 1,8 TFLOP/s og 150 GB/s fra minnet. Hvor er kneet, og hva er ytelsestaket ved 8 FLOP/B?`, a: String.raw`Kneet er $1800/150=12$ FLOP/B. Ved 8 FLOP/B er taket $150\cdot8=1200$ GFLOP/s, altså 1,2 TFLOP/s. Arbeidet er minnebundet i modellen.` },
    { id: 'roofline-gjenbruk', q: String.raw`En minnebundet kjernefunksjon gjenbruker nå data fra hurtigbuffer og halverer DRAM-trafikken ved samme regnearbeid. Hva skjer med intensiteten og roofline-taket?`, a: String.raw`Intensiteten dobles. Minnebåndbreddetaket dobles, men det samlede taket begrenses fortsatt av regneenhetenes toppytelse.` },
    { id: 'gpu', q: String.raw`Hvordan kan en GPU holde regneenhetene opptatt når en gruppe tråder venter på data?`, a: String.raw`Den utsteder instruksjoner fra en annen klar gruppe mens den første venter. Det skjuler ventetid når det finnes nok klare grupper.` },
    { id: 'dsa', q: String.raw`Nevn to måter en domenespesifikk matriseakselerator kan bli mer energieffektiv på enn en generell CPU.`, a: String.raw`For eksempel kan den gjenbruke matriseelementer i lokalt minne for å redusere trafikken, og bruke kortere tallformater der nøyaktighetskravet tillater det.` },
    { id: 'akselerator-speedup', q: String.raw`En akselerator gjør 60 % av den opprinnelige kjøringen fem ganger raskere. Resten bruker like lang tid som før. Se bort fra dataoverføring. Finn samlet speedup.`, a: String.raw`$1/(0{,}40+0{,}60/5)=1/0{,}52=25/13\approx1{,}92$.` },
  ],
  chapters: ['P&H 6.1–6.3', 'P&H 6.4–6.5 og 6.8', 'P&H 5.10 og 2.11', 'P&H 6.6–6.7', 'P&H 6.11', 'P&H 6.14–6.15'],
  lectures: ['F11 Virtuelt minne og parallelle datamaskiner', 'F12 Multiprosessorer og akseleratorer', 'Gjesteforelesning om grafikkprosessorer (Hallgeir Løkken, Arm)'],
  exercises: [],
  bookProblems: ['6.2', '6.3', '6.11', '6.6', '6.7', '6.19'],
}

export default topic

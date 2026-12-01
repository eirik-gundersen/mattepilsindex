import type { Chapter } from '../types'

export const transistorChapters: Chapter[] = [
  {
    id: 'bjt',
    title: 'Bipolartransistoren og arbeidspunktet',
    area: 'transistor',
    summary: 'PN-overgang, NPN og PNP, operasjonsområder, oppførselsmodell og valg av arbeidspunkt.',
    sources: ['Floyd 4.1–4.4', 'Agarwal & Lang kap. 7', 'Øving 9', 'Videomodul T1 og T2'],
    sections: [
      {
        id: 'pn-overgang',
        title: 'PN-overgangen',
        body: String.raw`
En PN-overgang er grensen mellom p-dopet og n-dopet halvleder. P-siden har overskudd av hull, n-siden har overskudd av frie elektroner. Ladningsbærerne diffunderer over grensen og rekombinerer. Igjen står et **sperresjikt** uten frie ladningsbærere, med et elektrisk felt som stopper videre diffusjon.

- **Forspenning i lederetning** (pluss på p-siden): feltet svekkes, og strømmen vokser eksponentielt. For silisium blir strømmen merkbar rundt 0,6–0,7 V.
- **Forspenning i sperreretning**: feltet forsterkes, og det går bare en liten lekkasjestrøm.

Strømmen følger diodelikningen

$$i = I_S\left(e^{v/V_T}-1\right),\qquad V_T=\frac{kT}{q}\approx 26\ \text{mV ved romtemperatur}$$

Her er $V_T$ den **termiske spenningen**. Den må ikke blandes med terskelspenningen $V_t$ i en MOSFET.

Eksponentialen er bratt. En endring på 60 mV gir omtrent ti ganger så stor strøm. Derfor kan vi regne spenningen over en ledende overgang som nesten konstant, 0,7 V, når vi finner arbeidspunktet. Men derfor kan vi heller ikke styre strømmen nøyaktig ved å sette en fast spenning på overgangen: noen få millivolt eller noen grader endrer strømmen mye.
`,
      },
      {
        id: 'oppbygging',
        title: 'Hvordan transistoren virker',
        body: String.raw`
En NPN-transistor har tre lag: **emitter** (n, kraftig dopet), **base** (p, tynn og svakt dopet) og **kollektor** (n). Det gir to PN-overganger: base–emitter og base–kollektor.

Som forsterker er base–emitter forspent i lederetning og base–kollektor i sperreretning. Da skjer dette:

1. Emitteren sender mange elektroner inn i basen.
2. Basen er så tynn at de fleste elektronene når fram til kollektorsiden før de rekombinerer.
3. Feltet i den sperrede base–kollektor-overgangen trekker dem inn i kollektoren.
4. De få som rekombinerer i basen, pluss hullene som går fra base til emitter, må erstattes utenfra. Det er basestrømmen.

En liten basestrøm følger altså med en mye større kollektorstrøm:

$$I_C=\beta I_B,\qquad I_E=I_C+I_B=(1+\beta)I_B\approx I_C$$

$\beta$ (i databladet $h_{FE}$) ligger gjerne på 100–500. Den varierer mellom eksemplarer av samme type, med temperaturen og med kollektorstrømmen. **Et godt design skal ikke være avhengig av en bestemt $\beta$.**

Pila på emitteren i symbolet viser strømretningen i lederetning. I en **PNP** er alle strømmer og spenninger snudd: strømmen går inn i emitteren og ut av kollektoren, og basen må ligge ca. 0,7 V under emitteren.
`,
      },
      {
        id: 'omrader',
        title: 'Operasjonsområdene',
        body: String.raw`
| Område | Base–emitter | Base–kollektor | Oppførsel |
|---|---|---|---|
| Sperret (cutoff) | sperret | sperret | $I_C\approx 0$, åpen bryter |
| Aktivt | leder | sperret | $I_C=\beta I_B$, styrt strømkilde |
| Metning | leder | leder | $V_{CE}\approx V_{CE,sat}\approx 0{,}2$ V, nesten lukket bryter |

Utgangskarakteristikken viser $I_C$ mot $V_{CE}$, med én kurve for hver $I_B$. I aktivt område er kurvene nesten vannrette: strømmen er styrt av basen og nesten uavhengig av $V_{CE}$. Det er nettopp det en **strømkilde** gjør. Den svake helningen skyldes Early-effekten og beskrives med utgangsmotstanden $r_o=V_A/I_C$.

I metning gjelder ikke $I_C=\beta I_B$. Da bestemmes kollektorstrømmen av kretsen utenfor, og mer basestrøm gjør ingen forskjell.

**Lastlinja.** En kollektormotstand $R_C$ til $V_{CC}$ gir $V_{CE}=V_{CC}-I_CR_C$ når emitteren er jordet. Tegnet inn i karakteristikken er dette en rett linje fra $(V_{CC},0)$ til $(0,V_{CC}/R_C)$. Arbeidspunktet må ligge på linja og på kurven for den aktuelle $I_B$. Signalet flytter punktet opp og ned langs linja.
`,
      },
      {
        id: 'oppforselsmodell',
        title: 'Oppførselsmodellen',
        body: String.raw`
For å finne arbeidspunktet holder det med en enkel modell i aktivt område:

- base–emitter er et fast spenningsfall, $V_{BE}=0{,}7$ V
- kollektorstrømmen er en strømstyrt strømkilde, $I_C=\beta I_B$

Framgangsmåten er alltid den samme:

1. Anta aktivt område. La alle kondensatorer være åpne, for det går ingen likestrøm gjennom dem.
2. Finn basespenningen eller basestrømmen.
3. Bruk $V_{BE}=0{,}7$ V til å finne $V_E$ eller $I_B$.
4. Finn $I_C$ og $I_E$, og så $V_C$ og $V_E$ med Ohms lov.
5. **Kontroller antagelsen**: $V_{CE}$ må være større enn ca. 0,2 V. Hvis ikke, er transistoren i metning og regnestykket ugyldig.

**Eksempel 1.** Emitter i jord, base gjennom $R_B$ til $V_1$: $I_B=(V_1-0{,}7)/R_B$ og $V_C=V_{CC}-\beta I_BR_C$. Svaret avhenger direkte av $\beta$.

**Eksempel 2.** Base rett på $V_1$, emittermotstand $R_E$: $V_E=V_1-0{,}7$ og $I_C\approx I_E=V_E/R_E$. Nå er $\beta$ nesten borte fra svaret. Emittermotstanden gjør at strømmen blir bestemt av en spenning og en motstand, som vi har kontroll på.
`,
      },
      {
        id: 'arbeidspunkt',
        title: 'Arbeidspunktet',
        body: String.raw`
**Arbeidspunktet** er likespenningene og likestrømmene i kretsen når det ikke er noe signal. For en transistor oppgir vi gjerne $I_C$ og $V_{CE}$ (eller $V_C$). Signalet er små variasjoner rundt dette punktet.

Arbeidspunktet er viktig av tre grunner:

- **Riktig område.** Transistoren må være i aktivt område for hele signalet. Ellers klipper utgangen.
- **Plass til utsving.** Punktet bør ligge midt i det området utgangen kan bevege seg, så det blir like langt til sperring som til metning.
- **Forsterkeregenskapene.** Småsignalparametrene følger av arbeidspunktet: $g_m=I_C/V_T$ og $r_\pi=\beta V_T/I_C$.

I tillegg må det være **stabilt**. Byttes transistoren, eller endres temperaturen, skal punktet ligge omtrent i ro.

## Hvor skal det ligge?

For en fellesemitter med jordet emitter kan $V_C$ bevege seg mellom $V_{CE,sat}$ og $V_{CC}$. Midten er nær $V_{CC}/2$. Men $V_{CC}/2$ er ikke en regel. Løftes emitteren av en $R_E$, flyttes nedre grense opp, og midtpunktet flyttes med. Det riktige er å spørre hva den høyeste og den laveste mulige utgangsspenningen er, og legge seg midt imellom.
`,
      },
      {
        id: 'spenningsdeler',
        title: 'Stabilt arbeidspunkt med spenningsdeler og RE',
        body: String.raw`
Med $R_1$ fra $V_{CC}$ til basen og $R_2$ fra basen til jord settes basespenningen av en spenningsdeler. Med Thévenin-ekvivalenten $V_{BB}=V_{CC}R_2/(R_1+R_2)$ og $R_B=R_1\parallel R_2$ blir

$$I_B=\frac{V_{BB}-V_{BE}}{R_B+(1+\beta)R_E}\quad\Rightarrow\quad I_C\approx\frac{V_{BB}-V_{BE}}{R_E}\ \text{ når } R_B\ll(1+\beta)R_E$$

Betingelsen sier at strømmen i spenningsdeleren skal være mye større enn basestrømmen. En vanlig tommelfingerregel er minst 10 ganger. I Øving 10 ble det brukt 100 ganger. Prisen er lavere inngangsmotstand og større strømforbruk, så man velger ikke deleren lavere enn nødvendig.

**Hvorfor det er stabilt.** $R_E$ gir negativ tilbakekobling for likestrøm. Anta at $I_C$ vil øke fordi transistoren blir varm:

- $I_E$ øker, så $V_E=I_ER_E$ stiger
- $V_B$ holdes fast av spenningsdeleren, så $V_{BE}=V_B-V_E$ synker
- mindre $V_{BE}$ gir mindre strøm, og økningen motvirkes

Det virker best når $V_E$ er stor sammenlignet med variasjonene i $V_{BE}$ (ca. $-2$ mV per grad). Derfor velges $V_E$ gjerne til 1–2 V. En større $V_E$ stjeler av utgangens spenningsområde.
`,
      },
    ],
  },
  {
    id: 'smasignal',
    title: 'Småsignalanalyse og forsterkermodellen',
    area: 'transistor',
    summary: 'Linearisering rundt arbeidspunktet, framgangsmåte for A, ri og ro, modellen med Ri og Ro, og måling.',
    sources: ['Hambley 13.7', 'Agarwal & Lang kap. 8', 'Floyd 6.1–6.5', 'Øving 10', 'D5', 'Videomodul T2 og T3'],
    sections: [
      {
        id: 'linearisering',
        title: 'Hvorfor småsignal?',
        body: String.raw`
Transistoren er ulineær. Men for små variasjoner rundt arbeidspunktet kan vi bytte ut kurven med tangenten. Da blir kretsen lineær, og superposisjon, Ohms lov og Thévenin gjelder for signalene.

Notasjonen skiller de tre størrelsene:

- $I_B$: arbeidspunktet (likeverdien)
- $i_b$: småsignalet, variasjonen rundt arbeidspunktet
- $i_B=I_B+i_b$: totalverdien

Analysen deles derfor i to. **Først likestrøm** for å finne arbeidspunktet, **så småsignal** for å finne forsterkning og motstander. Småsignalparametrene regnes ut fra arbeidspunktet, så rekkefølgen er ikke tilfeldig.

Hvor lite er lite? I en BJT må $v_{be}$ være mye mindre enn $V_T\approx 26$ mV, altså noen få millivolt. Blir signalet større, ser vi først forvrengning fordi eksponentialen krummer, og til slutt klipping fordi transistoren forlater aktivt område.
`,
      },
      {
        id: 'bjt-modell',
        title: 'Småsignalmodellen for BJT',
        body: String.raw`
Basestrømmen følger $i_B=I_Be^{v_{be}/V_T}$. For små $v_{be}$ er $e^x\approx 1+x$, så

$$I_B+i_b\approx I_B\left(1+\frac{v_{be}}{V_T}\right)\quad\Rightarrow\quad i_b=\frac{v_{be}}{r_\pi},\qquad r_\pi=\frac{V_T}{I_B}=\frac{\beta V_T}{I_C}$$

Modellen har dermed to elementer:

- $r_\pi$ mellom base og emitter
- en styrt strømkilde $\beta i_b$ fra kollektor til emitter

Samme kilde kan skrives som $g_mv_{be}$, for

$$\beta i_b=\frac{\beta}{r_\pi}v_{be}=g_mv_{be},\qquad g_m=\frac{\beta}{r_\pi}=\frac{I_C}{V_T}$$

Merk at $g_m$ bare avhenger av arbeidsstrømmen og temperaturen, ikke av $\beta$. Skal modellen ha med at strømkilden ikke er perfekt, legges $r_o=V_A/I_C$ mellom kollektor og emitter. Med en $R_C$ på noen kΩ kan $r_o$ sløyfes.

Småsignalmodellen er den samme for NPN og PNP.

**Nivået på tallene.** Med $I_C=1$ mA og $\beta=100$ blir $r_\pi\approx 2{,}6$ kΩ og $g_m\approx 38$ mS.
`,
      },
      {
        id: 'fremgangsmate',
        title: 'Framgangsmåten',
        body: String.raw`
1. **Finn arbeidspunktet** med kondensatorene åpne.
2. **Regn ut småsignalparametrene** $r_\pi$ og $\beta$ (eller $g_m$).
3. **Tegn småsignalskjemaet.** Konstante spenningskilder kortsluttes, så $V_{CC}$ blir jord. Konstante strømkilder åpnes. Store kondensatorer kortsluttes. Transistoren byttes ut med modellen.
4. **Finn $A=v_2/v_1$** uten last.
5. **Finn $r_i$ og $r_o$.**

Hvorfor blir $V_{CC}$ jord? Fordi spenningen der ikke varierer. Småsignalet er variasjonen, og den er null.

**Inngangsmotstanden.** Sett en testspenning $v_x$ på inngangen, finn strømmen $i_x$ som går inn, og ta $r_i=v_x/i_x$. Den styrte kilden er aktiv.

**Utgangsmotstanden.** Nullstill signalkilden på inngangen. En spenningskilde blir kortslutning, men den indre motstanden $R_s$ blir stående. Fjern lasten. Sett $v_x$ på utgangen, finn $i_x$, og ta $r_o=v_x/i_x$. De styrte kildene skal **ikke** nullstilles, men de kan bli null av seg selv. I fellesemitteren med jordet emitter blir $i_b=0$ når inngangen er kortsluttet, og da er $\beta i_b=0$ og $r_o=R_C$. I emitterfølgeren gir testspenningen en $i_b\neq 0$. Den må tas med.
`,
      },
      {
        id: 'kondensatorer',
        title: 'Koblings- og avkoblingskondensatorer',
        body: String.raw`
En kondensator har impedans $1/(j\omega C)$. Den er åpen for likestrøm og nesten kortslutning ved høye nok frekvenser. Det utnyttes på to måter.

- **Koblingskondensatorer** på inngang og utgang slipper signalet gjennom, men stopper likestrøm. Da kan kilde og last kobles til uten å flytte arbeidspunktet.
- **Avkoblingskondensator** over $R_E$ kortslutter $R_E$ for signalet. Da stabiliserer $R_E$ arbeidspunktet uten å redusere forsterkningen.

«Stor» betyr at impedansen er liten sammenlignet med motstanden den står i serie med, ved den laveste signalfrekvensen. Hver kondensator danner et høypassledd med knekkfrekvens

$$f_c=\frac{1}{2\pi R_{sett}C}$$

der $R_{sett}$ er motstanden kondensatoren ser. For inngangen er det $R_s+r_i$. For utgangen er det $r_o+R_L$. For avkoblingen over $R_E$ er det motstanden inn i emitteren, $R_E\parallel\frac{r_\pi+R_1\parallel R_2\parallel R_s}{1+\beta}$. Den er ofte bare noen titalls ohm, så avkoblingskondensatoren må være den største.
`,
      },
      {
        id: 'forsterkermodell',
        title: 'Forsterkermodellen med Ri, Ro og f(v1)',
        body: String.raw`
Utenfra kan en spenningsforsterker beskrives med tre elementer:

- $R_i$: motstanden signalkilden ser
- en spenningsstyrt spenningskilde $f(v_1)$
- $R_o$ i serie med kilden: Thévenin-motstanden lasten ser

I det lineære området er $f(v_1)=Av_1$, der $A$ er forsterkningen **uten last**. Med en kilde med indre motstand $R_s$ og en last $R_L$ får vi to spenningsdelinger:

$$\frac{v_2}{v_s}=\frac{R_i}{R_s+R_i}\cdot A\cdot\frac{R_L}{R_o+R_L}$$

En ideell spenningsforsterker har $R_i=\infty$ og $R_o=0$. Da tapes ingenting på noen av sidene. I praksis holder det at $R_i\gg R_s$ og $R_o\ll R_L$.

Kobles to trinn etter hverandre, er $R_i$ i trinn 2 lasten til trinn 1. Den totale forsterkningen blir mindre enn produktet av de ubelastede forsterkningene, hvis ikke det står en buffer mellom.

**Begrensninger.** En reell $f$ er ikke en rett linje: den krummer, klipper ved forsyningen og kan ha et nullpunktsavvik $V_0$. Modellen har heller ingen frekvensavhengighet, og den antar at utgangen ikke påvirker inngangen. Det siste er ikke helt riktig for en emitterfølger, der $r_i$ avhenger av lasten.
`,
      },
      {
        id: 'maling',
        title: 'Måling av A, ri og ro',
        body: String.raw`
Alle målinger gjøres med et sinussignal midt i passbåndet og så liten amplitude at utgangen ikke er synlig forvrengt. Se alltid på kurveformen mens du måler.

**Forsterkning.** Mål $V_s$ inn og $V_o$ ut uten last: $A=V_o/V_s$. Fortegnet finner du fra faseforskjellen.

**Inngangsmotstand.** Sett en kjent motstand $R'$ i serie med inngangen. Mål $V_s$ før og $V_i$ etter motstanden. Spenningsdelingen gir

$$r_i=\frac{V_i}{V_s-V_i}R'$$

**Utgangsmotstand.** Mål $V_o$ uten last. Koble til en kjent last $R_L$, og mål $V_L$ med samme inngangssignal:

$$r_o=\frac{V_o-V_L}{V_L}R_L$$

Gode råd:

- Velg $R'$ og $R_L$ i samme størrelsesorden som det du måler. Ellers blir forskjellen $V_s-V_i$ eller $V_o-V_L$ for liten til å måle godt.
- Bruk koblingskondensatorer, så $R'$ og $R_L$ ikke flytter arbeidspunktet. De må være store nok ved målefrekvensen.
- Kontroller at signalet ikke klipper når lasten er på.
- Endrer inngangsamplituden seg mellom målingene, må du korrigere for det.
- Måleinstrumentet har en egen inngangsmotstand, typisk 1 MΩ. Den må være mye større enn det du måler på.

I Øving 10 ga dette $A\approx 71$, $r_i\approx 1{,}8$ kΩ og $r_o\approx 430$ Ω for den enkle fellesemitteren med $R_C=470$ Ω.
`,
      },
    ],
  },
  {
    id: 'forsterkere',
    title: 'Fellesemitter og emitterfølger',
    area: 'transistor',
    summary: 'De tre BJT-forsterkerne, sammenligning, arbeidspunkt, klipping og frekvensområde.',
    sources: ['Floyd 6.1–6.5', 'Hambley 13.7', 'Øving 9 og 10', 'D5', 'Videomodul T1–T3'],
    sections: [
      {
        id: 'enkel-fellesemitter',
        title: 'Enkel fellesemitter med én basemotstand',
        body: String.raw`
Emitteren er jordet. $R_B$ går fra $V_{CC}$ til basen, $R_C$ fra $V_{CC}$ til kollektoren. Arbeidspunktet:

$$I_B=\frac{V_{CC}-V_{BE}}{R_B},\qquad I_C=\beta I_B,\qquad V_C=V_{CC}-\beta I_BR_C$$

Basestrømmen er god å styre, men $I_C$ er proporsjonal med $\beta$. Dobles $\beta$, dobles spenningsfallet over $R_C$. En krets som ligger fint midt i området med én transistor, kan ligge i metning med en annen. Det er kretsens store svakhet.

I småsignalskjemaet ligger $R_B$ og $r_\pi$ i parallell på inngangen, og $R_C$ alene på utgangen:

$$A=-\beta\frac{R_C}{r_\pi}=-g_mR_C,\qquad r_i=R_B\parallel r_\pi\approx r_\pi,\qquad r_o=R_C$$

Minustegnet betyr at kretsen inverterer: mer inn gir mer kollektorstrøm, mer spenningsfall over $R_C$ og lavere utgang.

**Hva bestemmer forsterkningen?** Sett inn $g_m=I_C/V_T$:

$$\lvert A\rvert=\frac{I_CR_C}{V_T}=\frac{V_{CC}-V_C}{V_T}$$

Forsterkningen er altså likespenningen over $R_C$ delt på 26 mV. Med 3 V over $R_C$ venter vi ca. 115. I Øving 9 ble det målt 109 med $V_C=2$ V og $V_{CC}=5$ V. Større $R_C$ gir mer forsterkning, men flytter $V_C$ ned mot metning og øker $r_o$.
`,
      },
      {
        id: 'fellesemitter-re',
        title: 'Fellesemitter med spenningsdeler og RE',
        body: String.raw`
Spenningsdeleren $R_1$, $R_2$ og emittermotstanden $R_E$ gir et stabilt arbeidspunkt, $I_C\approx(V_B-V_{BE})/R_E$. Står $R_E$ der uten avkobling, er den med i småsignalskjemaet også.

Strømmen gjennom $R_E$ er $(1+\beta)i_b$, så

$$v_1=i_b\left[r_\pi+(1+\beta)R_E\right],\qquad v_2=-\beta i_bR_C$$

$$A=-\frac{\beta R_C}{r_\pi+(1+\beta)R_E}\approx-\frac{R_C}{R_E}$$

Tilnærmingen gjelder når $(1+\beta)R_E\gg r_\pi$ og $\beta\gg 1$. Da er forsterkningen et forhold mellom to motstander. Den er forutsigbar, temperaturstabil og lineær, men liten.

$$r_i=R_1\parallel R_2\parallel\left[r_\pi+(1+\beta)R_E\right],\qquad r_o\approx R_C$$

Sett inn i basen virker $R_E$ som $(1+\beta)R_E$, fordi den fører $(1+\beta)$ ganger basestrømmen. Denne delen blir ofte så stor at $R_1\parallel R_2$ bestemmer inngangsmotstanden.

**Forklaringen uten formler.** Øker $v_1$, øker strømmen, og da løfter $R_E$ emitteren nesten like mye som basen. Det blir bare en liten rest igjen som $v_{be}$. Emitteren følger basen, så signalstrømmen er ca. $v_1/R_E$. Den samme strømmen går gjennom $R_C$. Dette er **negativ tilbakekobling**: forsterkning byttes mot forutsigbarhet og linearitet.
`,
      },
      {
        id: 'avkobling',
        title: 'Avkobling av RE',
        body: String.raw`
Med en stor kondensator $C_E$ i parallell med $R_E$ er emitteren signalmessig jordet, mens likestrømmen fortsatt må gå gjennom $R_E$. Arbeidspunktet er like stabilt, men forsterkningen blir den store:

$$A=-\beta\frac{R_C}{r_\pi}=-g_mR_C,\qquad r_i=R_1\parallel R_2\parallel r_\pi$$

Ulempen er at forsterkningen igjen er bestemt av transistoren. Slår man opp $\beta$ og $r_\pi$ i databladet, får man et bredt område. I Øving 10 var det fra ca. 105 til 278, og målt verdi var 110. Uten kondensatoren var både beregnet og målt verdi 2,7.

Et kompromiss er å dele emittermotstanden i to, $R_{E1}+R_{E2}$, og bare avkoble $R_{E2}$. Da settes arbeidspunktet av summen og forsterkningen av $R_{E1}$:

$$A\approx-\frac{\beta R_C}{r_\pi+(1+\beta)R_{E1}}$$

Husk også at avkoblingen gir forsterkeren to ulike nivåer: lav forsterkning ved svært lave frekvenser, der $C_E$ er åpen, og høy forsterkning over knekkfrekvensen.
`,
      },
      {
        id: 'emitterfolger',
        title: 'Emitterfølgeren',
        body: String.raw`
Kollektoren går rett til $V_{CC}$, og utgangen tas fra emitteren. Kollektoren er signaljord, derfor heter koblingen også felleskollektor.

Emitteren ligger alltid ca. 0,7 V under basen og følger den:

$$A=\frac{(1+\beta)R_E}{r_\pi+(1+\beta)R_E}\approx 1$$

$A$ er positiv og litt mindre enn 1. Hvorfor bruke en forsterker som ikke forsterker? Fordi den forsterker **strøm**. Kilden trenger bare å levere basestrømmen, mens lasten får emitterstrømmen.

$$r_i=R_1\parallel R_2\parallel\left[r_\pi+(1+\beta)R_E\right]$$

$$r_o=R_E\parallel\frac{r_\pi+R_1\parallel R_2\parallel R_s}{1+\beta}$$

Utgangsmotstanden utledes ved å nullstille kilden og sette $v_x$ på emitteren. Motstanden fra emitter gjennom basen til jord er $r_\pi+R_1\parallel R_2\parallel R_s$. Men for hver $i_b$ som går der, leverer den styrte kilden $\beta i_b$ i tillegg. Derfor ser motstanden $(1+\beta)$ ganger mindre ut. Med en ideell spenningskilde ($R_s=0$) er $r_o\approx r_\pi/(1+\beta)\approx 1/g_m$.

Transistoren **transformerer motstand**: lasten ser $(1+\beta)$ ganger større ut fra kilden, og kilden ser $(1+\beta)$ ganger mindre ut fra lasten. Med last $R_L$ byttes $R_E$ ut med $R_E\parallel R_L$ i uttrykkene for $A$ og $r_i$.
`,
      },
      {
        id: 'sammenligning',
        title: 'Sammenligning',
        body: String.raw`
| Krets | $A$ | $r_i$ | $r_o$ | Arbeidspunkt | Bruk |
|---|---|---|---|---|---|
| Fellesemitter, én $R_B$ | $-\beta R_C/r_\pi$ (stor) | $R_B\parallel r_\pi$ (lav) | $R_C$ | følger $\beta$ | enkel demonstrasjon |
| Spenningsdeler, $R_E$ avkoblet | $-\beta R_C/r_\pi$ (stor) | $R_1\parallel R_2\parallel r_\pi$ (lav) | $R_C$ | stabilt | stor forsterkning |
| Spenningsdeler, $R_E$ uten avkobling | $\approx -R_C/R_E$ (liten) | $R_1\parallel R_2\parallel[r_\pi+(1+\beta)R_E]$ | $R_C$ | stabilt | presis forsterkning |
| Emitterfølger | $\approx 1$ | $R_1\parallel R_2\parallel[r_\pi+(1+\beta)R_E]$ | svært lav | stabilt | buffer |

Alle uttrykkene er uten last, og transistorens egen $r_o$ er sløyfet. Med last på en fellesemitter byttes $R_C$ ut med $R_C\parallel R_L$ i uttrykket for $A$.

To ting å legge merke til:

- $r_i$ er den samme for fellesemitter med $R_E$ og for emitterfølgeren. Det er samme krets sett fra basen, bare med ulik utgang.
- Fellesemitteren har alltid $r_o=R_C$. Vil man ha stor forsterkning, må $R_C$ være stor, og da er den dårlig til å drive en last. Løsningen er en emitterfølger etter.
`,
      },
      {
        id: 'klipping',
        title: 'Utsving, klipping og forvrengning',
        body: String.raw`
Utgangen kan bare bevege seg så lenge transistoren er i aktivt område.

- **Øvre grense:** transistoren sperrer, $I_C=0$ og $V_C=V_{CC}$.
- **Nedre grense:** transistoren går i metning, $V_C=V_E+V_{CE,sat}$.

Arbeidspunktet bør ligge midt mellom. Detaljene avhenger av kretsen:

- **Jordet emitter:** grensene er $V_{CE,sat}$ og $V_{CC}$, så $V_C\approx V_{CC}/2$.
- **$R_E$ med avkobling:** emitteren står stille på $V_E$. Midten er $V_C=\frac12(V_{CC}+V_E+V_{CE,sat})$, altså over $V_{CC}/2$.
- **$R_E$ uten avkobling:** emitteren stiger mens kollektoren synker, så de møtes før. Strømmen kan gå fra 0 til $(V_{CC}-V_{CE,sat})/(R_C+R_E)$. Midten er halvparten av det, og da er $V_{CE}=\frac12(V_{CC}+V_{CE,sat})\approx V_{CC}/2$.
- **Emitterfølger:** utgangen kan gå fra ca. 0 til $V_{CC}-V_{CE,sat}$, så $V_E\approx V_{CC}/2$.

En vekselstrømskoblet last krymper området. Ved sperring er det bare arbeidsstrømmen som kan gå over i lasten. Da er største utsving oppover i en fellesemitter $I_C(R_C\parallel R_L)$, og største utsving nedover i en emitterfølger $I_E(R_E\parallel R_L)$.

**Krumming før klipping.** I en fellesemitter med jordet eller avkoblet emitter er $i_C$ eksponentiell i $v_{be}$. Da blir signalet skjevt lenge før det klipper: den ene halvperioden blir spissere enn den andre. Med $R_E$ uten avkobling er det motstandene som styrer, og forvrengningen er mye mindre.
`,
      },
    ],
  },
  {
    id: 'mosfet',
    title: 'MOSFET, strømkilde og sourcefølger',
    area: 'transistor',
    summary: 'NMOS og PMOS, operasjonsområder, gm og ro, MOSFET som strømkilde og som buffer.',
    sources: ['Agarwal & Lang kap. 7–8', 'Øving 11 og 12', 'Videomodul T4'],
    sections: [
      {
        id: 'virkemate',
        title: 'Virkemåten til NMOS og PMOS',
        body: String.raw`
En MOSFET har tre terminaler: **gate**, **drain** og **source**. Gaten er isolert fra resten av et tynt oksid, så det går ingen likestrøm inn i den. Spenningen på gaten styrer strømmen mellom drain og source.

I en **NMOS** trekker en positiv $v_{GS}$ elektroner til overflaten under gaten. Når $v_{GS}$ overstiger terskelspenningen $V_t$, dannes en ledende kanal, og det kan gå strøm fra drain til source. I en **PMOS** er alt speilvendt: source ligger øverst, gaten må ligge under source, og strømmen går fra source til drain.

Forskjellen fra en BJT:

| | BJT | MOSFET |
|---|---|---|
| Styres av | $v_{BE}$, trenger basestrøm | $v_{GS}$, ingen gatestrøm |
| Karakteristikk | eksponentiell | kvadratisk |
| $g_m$ ved samme strøm | stor, $I_C/V_T$ | mindre, $2I_D/(V_{GS}-V_t)$ |
| Spenning for å lede | ca. 0,7 V, ganske lik for alle | $V_t$, varierer mye mellom eksemplarer |

$V_t$ for 2N7000 er oppgitt til typisk 2,1 V. Spredningen mellom eksemplarer er grunnen til at man i Øving 11 leter etter to transistorer som passer sammen.
`,
      },
      {
        id: 'mosfet-omrader',
        title: 'Operasjonsområdene',
        body: String.raw`
| Område | Betingelse (NMOS) | Oppførsel |
|---|---|---|
| Sperret | $v_{GS}<V_t$ | $i_D\approx 0$ |
| Triode | $v_{GS}>V_t$ og $v_{DS}<v_{GS}-V_t$ | omtrent en spenningsstyrt motstand |
| Aktivt | $v_{GS}>V_t$ og $v_{DS}>v_{GS}-V_t$ | styrt strømkilde |

I aktivt område er

$$i_D=\frac{K}{2}\left(v_{GS}-V_t\right)^2$$

Strømmen er styrt av $v_{GS}$ og nesten uavhengig av $v_{DS}$. Fysisk er kanalen «klemt av» ved drain, så ekstra drainspenning legger seg over det avklemte området.

For PMOS byttes fortegnene: $v_{SG}>\lvert V_t\rvert$ og $v_{SD}>v_{SG}-\lvert V_t\rvert$.

**Navnene.** Det aktive området heter «saturation» i Agarwal & Lang og i de fleste bøker. I en BJT er metning det motsatte: der er transistoren ute av aktivt område. Si derfor «aktivt område» for begge.

**En nyttig omskriving.** $v_{DS}>v_{GS}-V_t$ er det samme som $v_D>v_G-V_t$. En NMOS er altså i aktivt område så lenge drain ikke faller mer enn $V_t$ under gaten. Kobles gate og drain sammen (diodekobling), er betingelsen alltid oppfylt så lenge transistoren leder.
`,
      },
      {
        id: 'mosfet-smasignal',
        title: 'Småsignalmodell: gm og ro',
        body: String.raw`
Deriverer vi strømlikningen i arbeidspunktet, får vi transkonduktansen:

$$g_m=\frac{\partial i_D}{\partial v_{GS}}=K(V_{GS}-V_t)=\sqrt{2KI_D}=\frac{2I_D}{V_{GS}-V_t}$$

Størrelsen $V_{ov}=V_{GS}-V_t$ kalles overspenning. Større strøm gir større $g_m$, men bare med kvadratroten så lenge $K$ er fast.

Småsignalmodellen har en åpen gate ($i_g=0$), en styrt strømkilde $g_mv_{gs}$ fra drain til source, og i parallell med den en motstand $r_o$. Den kommer av at kurvene heller litt i aktivt område. Med $i_D=\frac K2(v_{GS}-V_t)^2(1+\lambda v_{DS})$ er

$$r_o\approx\frac{1}{\lambda I_D}$$

$r_o$ minker når strømmen øker. Det er denne motstanden som til slutt setter grensen for forsterkningen når lasten er en strømkilde.

**Fellessource.** Med $R_D$ til forsyningen er $A=-g_m(R_D\parallel r_o)\approx-g_mR_D$, $r_i=\infty$ (bare biasmotstandene teller) og $r_o\approx R_D$. Det tilsvarer fellesemitteren, men uten $r_\pi$.
`,
      },
      {
        id: 'stromkilde',
        title: 'MOSFET som strømkilde',
        body: String.raw`
En ideell strømkilde leverer samme strøm uansett spenningen over den. En MOSFET i aktivt område gjør nesten det. Vi setter en fast $V_{GS}$ med en justerbar spenningsdeler og bruker drain som strømkildeterminal.

Krav:

- $V_{GS}>V_t$, justert til ønsket strøm
- $V_{DS}>V_{GS}-V_t$, altså nok spenning over transistoren

I Øving 11 ga 2N7000 med $V_{GS}\approx 2{,}37$ V en strøm på 5 mA. Da må $V_{DS}$ være større enn noen tideler av en volt.

Kurvene er ikke helt flate, så kilden har en utgangsmotstand $r_o$. Den er ikke uendelig, og derfor påvirker fellesnivået på inngangene differensialforsterkeren litt.

**En strømkilde må stå i en lukket krets.** Uten et sted for strømmen å gå motsier vi oss selv ($I=I_0$ og $I=0$). I praksis faller drain mot source, transistoren går ut av aktivt område, og strømmen stopper. Derfor tester man kilden med en motstand til $V^+$ og finner strømmen fra spenningsfallet.
`,
      },
      {
        id: 'sourcefolger',
        title: 'Sourcefølgeren',
        body: String.raw`
Drain går til $V^+$, signalet inn på gaten, og utgangen tas fra source over $R_S$. Den er MOSFET-utgaven av emitterfølgeren.

Med $v_{gs}=v_1-v_2$ og $v_2=g_mv_{gs}R_S$ får vi (uten transistorens $r_o$):

$$A=\frac{g_mR_S}{1+g_mR_S}\approx 1,\qquad r_i\approx\infty,\qquad r_o=R_S\parallel\frac{1}{g_m}$$

Utgangen følger inngangen, men ligger $V_{GS}$ lavere. Det er et likespenningsskift på et par volt som må tas med når arbeidspunktet settes.

Sammenlignet med emitterfølgeren er $r_i$ mye større, fordi gaten ikke trekker strøm. $r_o$ er gjerne større, fordi $g_m$ er mindre ved samme strøm.

**Skjev utgang.** Transistoren kan levere mye strøm til lasten når utgangen skal opp. Når utgangen skal ned, er det bare $R_S$ som trekker. Utgangen når sitt laveste punkt når transistoren sperrer. Da er det en ren spenningsdeling mellom $R_S$ til $V^-$ og $R_L$ til jord:

$$v_{2,min}=V^-\frac{R_L}{R_L+R_S}$$

Med liten $R_L$ klipper de negative halvperiodene tidlig. Mindre $R_S$ hjelper, men koster mer tomgangsstrøm og effekt.
`,
      },
    ],
  },
  {
    id: 'differensial',
    title: 'Differensialforsterkeren',
    area: 'transistor',
    summary: 'Differensialparet i storsignal og småsignal, fellesmodus, strømspeil og aktiv last, BJT-varianten.',
    sources: ['Agarwal & Lang kap. 7–8', 'Øving 11 og 12', 'D6', 'Videomodul T4 og T5'],
    sections: [
      {
        id: 'prinsipp',
        title: 'Prinsippet',
        body: String.raw`
Et differensialpar er to like transistorer, $Q_1$ og $Q_2$, med felles source koblet til en strømkilde $I_0$. Hver drain har en last til $V^+$. Inngangene er de to gatene.

Det viktigste er at **summen av strømmene er fast**:

$$i_{D1}+i_{D2}=I_0$$

Er inngangene like, deler strømmen seg likt: $I_0/2$ i hver gren. Øker $v^+$ i forhold til $v^-$, tar $Q_1$ mer av strømmen og $Q_2$ tilsvarende mindre. Inngangsforskjellen styrer hvordan $I_0$ fordeles, og lastene gjør strømfordelingen om til spenning.

Øker begge inngangene like mye, flytter det felles source-punktet seg med. $v_{GS}$ blir uendret i begge, og strømmene endres ikke. Forsterkeren reagerer altså på **forskjellen** og undertrykker det som er felles. Det er det en opamp skal gjøre.

**Fortegn.** Med $v^+$ på $Q_1$: øker $v^+$, øker $i_{D1}$, og drain på $Q_1$ synker. Den er den inverterende utgangen, $v_D^-$. Samtidig minker $i_{D2}$, og drain på $Q_2$ stiger. Den er $v_D^+$. Derfor tas utgangen på motsatt side av $v^+$.
`,
      },
      {
        id: 'storsignal',
        title: 'Storsignal',
        body: String.raw`
Skriv $v_d=v^+-v^-$. For små $v_d$ er strømmene lineære i $v_d$. For store $v_d$ har én transistor tatt hele $I_0$, og den andre er sperret. Da skjer det ikke mer: karakteristikken flater ut.

For et MOS-par går hele strømmen over i én transistor når

$$\lvert v_d\rvert=\sqrt2\,V_{ov},\qquad V_{ov}=V_{GS}-V_t\ \text{ ved balanse}$$

For et BJT-par er fordelingen

$$i_{C1}=\frac{I_0}{1+e^{-v_d/V_T}},\qquad i_{C1}-i_{C2}=I_0\tanh\frac{v_d}{2V_T}$$

(basestrømmene er sløyfet). Den er bare nogenlunde lineær for $\lvert v_d\rvert$ mindre enn ca. $V_T=26$ mV, og ved 100 mV er nesten all strøm over på én side.

Kurven er symmetrisk om null. Derfor gir et balansert par mest **odde** harmoniske (3., 5., …) når det drives hardt, mens en fellesemitter alene gir mye 2. harmonisk.

**Utgangens område.** $Q_2$ må holde seg i aktivt område, så $v_D>v^--V_t$. Med inngangen på 0 V og $V_t\approx 2$ V kan utgangen altså ikke gå lenger ned enn ca. $-2$ V.
`,
      },
      {
        id: 'smasignal-rd',
        title: 'Småsignal med RD som last',
        body: String.raw`
Ved balanse har begge transistorene samme $g_m$. Påtrykk $v_d$ som $+v_d/2$ på den ene og $-v_d/2$ på den andre. Strømmene endrer seg like mye hver sin vei, så strømkilden merker ingenting, og source-punktet står stille. Det er en **virtuell signaljord**. Hver halvdel er da en fellessource med inngang $v_d/2$:

$$i_{d1}=g_m\frac{v_d}{2},\qquad i_{d2}=-g_m\frac{v_d}{2}$$

$$v_D^+=+\frac{g_mR_D}{2}v_d,\qquad v_D^-=-\frac{g_mR_D}{2}v_d,\qquad v_D^+-v_D^-=g_mR_Dv_d$$

Tar vi bare ut én side, får vi **halve** forsterkningen. Den andre halvdelen av signalet blir ikke brukt.

Hva hvis bare $v^+$ har signal, og $v^-$ er jordet? Svaret er det samme. Source følger da med $v^+/2$, så begge transistorene ser $\pm v_d/2$.

**Grensen for passiv last.** Sett inn $g_m=2I_D/V_{ov}$:

$$\frac{g_mR_D}{2}=\frac{I_DR_D}{V_{ov}}$$

Forsterkningen er altså likespenningen over $R_D$ delt på overspenningen. Likespenningen kan ikke være større enn forsyningen tillater, så vi kan ikke bare øke $R_D$. Med 5 V over $R_D$ og $V_{ov}\approx 0{,}3$ V blir det ca. 17, som er det som ble målt i Øving 11. For BJT-paret er uttrykket $I_CR_C/(2V_T)$, som gir ca. 96. Målt: 86.
`,
      },
      {
        id: 'fellesmodus',
        title: 'Fellesmodus og CMRR',
        body: String.raw`
Fellesmodussignalet er gjennomsnittet av inngangene, $v_{cm}=\frac12(v^++v^-)$. Med en ideell strømkilde er fellesmodusforsterkningen null.

En reell strømkilde har en utgangsmotstand $r_{ss}$. Stiger begge inngangene, stiger source-punktet, og strømmen øker litt, med ca. $v_{cm}/r_{ss}$ fordelt på to grener. Enkeltsidig er fellesmodusforsterkningen

$$A_{cm}\approx-\frac{R_D}{2r_{ss}}$$

og forholdet mellom differensiell og felles forsterkning er

$$\text{CMRR}=\left\lvert\frac{A_d}{A_{cm}}\right\rvert\approx g_mr_{ss}$$

Derfor brukes en **strømkilde** i halen og ikke en vanlig motstand. En motstand ville gitt dårligere undertrykkelse, og strømmen ville fulgt fellesnivået.

Nytten er at støy og brum som ligger likt på begge ledningene, og variasjoner i temperatur og forsyning som treffer begge transistorene likt, i stor grad kanselleres.
`,
      },
      {
        id: 'aktiv-last',
        title: 'Strømspeil og aktiv last',
        body: String.raw`
Et **strømspeil** er to like transistorer med felles gate og felles source. Den ene er diodekoblet (gate til drain). Den stiller selv inn den $v_{GS}$ som trengs for strømmen som tvinges gjennom den. Den andre får samme $v_{GS}$ og prøver derfor å føre samme strøm.

I differensialforsterkeren erstatter to PMOS, $Q_3$ (diodekoblet) og $Q_4$, de to motstandene. Da skjer det to ting.

**1. Hele signalstrømmen brukes.** $Q_1$ leverer $+g_mv_d/2$ til $Q_3$. Speilet kopierer dette til $Q_4$, som sender det inn i utgangsnoden. $Q_2$ trekker samtidig $g_mv_d/2$ mindre ut av noden. Bidragene summeres:

$$i_{ut}=\frac{g_mv_d}{2}+\frac{g_mv_d}{2}=g_mv_d$$

**2. Lasten blir stor.** Sett fra utgangen er $Q_4$ en strømkilde med utgangsmotstand $r_{o4}$, og $Q_2$ har $r_{o2}$. Da er

$$A\approx g_m\left(r_{o2}\parallel r_{o4}\right),\qquad r_{ut}\approx r_{o2}\parallel r_{o4}$$

**Hvorfor er dette smart?** En motstand har samme verdi for likestrøm og signal. Stor signalmotstand betyr da stort likespenningsfall. En transistor i aktivt område bryter koblingen: den fører stor likestrøm med lite spenningsfall, men har stor småsignalmotstand fordi kurven er nesten flat.

Arbeidspunktet på utgangen er svakt bestemt. Det er to strømkilder mot hverandre, og den minste ubalanse driver utgangen mot en av grensene. Ved perfekt symmetri ligger utgangen på samme nivå som $Q_3$ sin drain, $V^+-V_{SG}$.
`,
      },
      {
        id: 'last-pa-utgangen',
        title: 'Hva en ytre last gjør',
        body: String.raw`
Den store forsterkningen forutsetter at ingenting annet henger på utgangen. Med en ytre last ligger $R_L$ i parallell:

$$A=g_m\left(r_{o2}\parallel r_{o4}\parallel R_L\right)$$

Er $R_L$ mye mindre enn $r_{o2}\parallel r_{o4}$, er $A\approx g_mR_L$. Da er hele gevinsten borte.

Øving 12 viste det tydelig: uten last var forsterkningen ca. 100. Som inverterende forsterker med $R_1=1$ kΩ og $R_2=10$ kΩ i tilbakekoblingen falt åpen sløyfe til ca. 3,5, og kretsen ga ca. $-2$ i stedet for $-10$. Tilbakekoblingen er også en last. Den trekker dessuten likestrøm, så arbeidspunktet flytter seg når noe kobles til.

Løsningen er en **buffer**. En sourcefølger har nesten uendelig inngangsmotstand, så differensialtrinnet ser ingen last. Med buffer ga samme kobling ca. $-10$.
`,
      },
      {
        id: 'bjt-variant',
        title: 'BJT-varianten',
        body: String.raw`
Bytt NMOS med NPN og PMOS med PNP. Virkemåten er den samme. Forskjellene:

- **Større $g_m$.** $g_m=I_C/V_T$ med $I_C=I_0/2$. Ved samme strøm er det flere ganger mer enn for MOSFET.
- **Større forsterkning.** $A\approx g_m(r_{o2}\parallel r_{o4})$. Med $r_o=V_A/I_C$ kanselleres strømmen, og $A\approx V_A/(2V_T)$ hvis begge har samme Early-spenning. Størrelsesorden tusen er rimelig uten last.
- **Endelig inngangsmotstand.** Differensielt er den $2r_\pi$. Kilden må levere basestrøm, både signal og likestrøm.
- **Basestrøm gir offset.** Likestrømmen $I_B$ i motstander på inngangen gir likespenningsforskjeller. I tillegg tar speilet litt av strømmen til basene sine: $I_{C4}=I_{C3}$, men $I_{C1}=I_{C3}+2I_B$, så speilforholdet er $1/(1+2/\beta)$.
- **Mindre lineært område.** $\lvert v_d\rvert$ må være mindre enn ca. 26 mV, mot noen tideler volt for MOS.
- **Bedre likhet.** $V_{BE}$ spriker mindre mellom eksemplarer enn $V_t$.

Med inngangene på 0 V kan ikke kollektorutgangen gå lavere enn ca. $-0{,}5$ V før den nedre transistoren går i metning ($v_E\approx-0{,}7$ V pluss $V_{CE,sat}$).
`,
      },
    ],
  },
  {
    id: 'opamp',
    title: 'Operasjonsforsterkeren',
    area: 'transistor',
    summary: 'Ideell og reell opamp, oppbygging trinn for trinn, negativ tilbakekobling, endelig A, offset, last og THD.',
    sources: ['Agarwal & Lang kap. 7–8', 'Øving 11 og 12', 'D6', 'Videomodul T4 og T5'],
    sections: [
      {
        id: 'ideell-reell',
        title: 'Ideell og reell opamp',
        body: String.raw`
En opamp har fem tilkoblinger: $v^+$, $v^-$, utgang, $V^+$ og $V^-$. Den forsterker forskjellen mellom inngangene:

$$v_o=A(v^+-v^-)\quad\text{begrenset av forsyningene}$$

| Egenskap | Ideell | Differensialforsterker alene | Med aktiv last og buffer |
|---|---|---|---|
| Åpen sløyfe $A$ | $\infty$ (modellen i D6 har en konstant $A$) | ca. 10–100 | ca. 100 eller mer |
| $R_i$ | $\infty$ | svært stor (MOS), $2r_\pi$ (BJT) | samme |
| $R_o$ | 0 | $R_D$, høy | $1/g_m\parallel R_S$, lav |
| Offset | 0 | merkbar | merkbar, men dempes av sløyfa |
| Utsving | helt til forsyningene | mindre | mindre, og skjevt med sourcefølger |
| Frekvens | alle | avtar ved høye frekvenser | avtar ved høye frekvenser |

Reelle egenskaper som ikke finnes i den enkle modellen, er også inngangsstrømmer, fellesmodusforsterkning, begrenset utgangsstrøm og begrenset endringshastighet (slew rate).
`,
      },
      {
        id: 'oppbygging-opamp',
        title: 'Oppbygging trinn for trinn',
        body: String.raw`
1. **Strømkilde.** En NMOS med fast $V_{GS}$ fra en justerbar spenningsdeler gir $I_0$.
2. **Differensialpar.** $Q_1$ og $Q_2$ gjør inngangsforskjellen om til en strømforskjell. Utgangen tas fra $Q_2$ sin drain, så gate på $Q_1$ blir ikke-inverterende inngang.
3. **Last.** Motstander $R_D$ er enklest. Et PMOS-speil gir mer forsterkning.
4. **Utgangstrinn.** En sourcefølger gir lav utgangsmotstand og isolerer lasten.

Det er to oppgaver som ikke lar seg forene i ett trinn. Forsterkertrinnet trenger en **stor** lastmotstand for å gi stor spenningsforsterkning. Utgangen trenger **lav** utgangsmotstand for å drive en last. Derfor deles jobben.

I kommersielle opamper ligger det gjerne et ekstra forsterkertrinn (fellesemitter eller fellessource) mellom differensialtrinnet og utgangen, og utgangen er et push-pull-trinn som kan både levere og trekke strøm.

**Arbeidspunktet.** Utgangen bør ligge på 0 V når inngangene er like. Med sourcefølger må drain på $Q_2$ da ligge på ca. $+V_{GS5}$, siden følgeren skifter nivået ned. Med speillast ligger drain naturlig på $V^+-V_{SG3}$. Med ±5 V og terskler på rundt 2 V går det omtrent opp.
`,
      },
      {
        id: 'negativ-tilbakekobling',
        title: 'Negativ tilbakekobling',
        body: String.raw`
I en inverterende kobling går signalet inn gjennom $R_1$ til $v^-$, og $R_2$ går fra utgangen til $v^-$. $v^+$ er jordet. Kall spenningen på $v^-$ for $v_x$. Da er $v_2=-Av_x$, og KCL gir (uten inngangsstrøm)

$$\frac{v_1-v_x}{R_1}=\frac{v_x-v_2}{R_2}$$

Setter vi inn $v_x=-v_2/A$, får vi

$$\frac{v_2}{v_1}=-\frac{R_2}{R_1+\frac{R_1+R_2}{A}}\ \longrightarrow\ -\frac{R_2}{R_1}\ \text{ når } A\to\infty$$

**Uten formler:** blir utgangen for høy, trekker $R_2$ opp $v_x$. Forsterkeren inverterer, så utgangen går ned igjen. Sløyfa retter seg selv inn til $v_x$ er nær null: **virtuell jord**.

Det som teller, er **sløyfeforsterkningen** $T=A\frac{R_1}{R_1+R_2}$. Da kan uttrykket skrives

$$\frac{v_2}{v_1}=-\frac{R_2}{R_1}\cdot\frac{T}{1+T}$$

Avviket fra det ideelle er ca. $1/T$. Med $A=100$ og $R_2/R_1=10$ er $T\approx 9$, og forsterkningen blir ca. $-9$. Med $A=3{,}5$ blir den ca. $-2{,}4$. Det stemmer godt med Øving 12.
`,
      },
      {
        id: 'feil-demping',
        title: 'Offset, endelig Ri og Ro',
        body: String.raw`
**Offset.** Anta at forsterkeren gir $v_2=-Av_x+V_0$. Samme regning gir at $V_0$ bidrar på utgangen med

$$v_2\big\rvert_{V_0}=\frac{R_1+R_2}{R_1+R_2+AR_1}V_0=\frac{V_0}{1+T}$$

Feilen som oppstår inne i forsterkeren, dempes med $1+T$. Det samme gjelder forvrengning og støy som lages på utgangssiden av forsterkeren. Feil som kommer inn **på inngangen**, dempes ikke: de ser ut som signal.

**Endelig $R_i$.** Står det $R_i$ mellom inngangene, går noe av strømmen dit, og

$$\frac{v_2}{v_1}=-\frac{R_2}{R_1+\frac1A\left(R_1+R_2+\frac{R_1R_2}{R_i}\right)}$$

Er $A$ stor, betyr $R_i$ lite, fordi $v_x$ er nær null. Er $A$ liten, merkes den.

**Endelig $R_o$.** Lasten og tilbakekoblingsnettet danner spenningsdeling med $R_o$, så den effektive $A$ blir mindre. Men så lenge $T$ fortsatt er stor, retter sløyfa det opp. Utgangsmotstanden til den lukkede kretsen er omtrent $R_o/(1+T)$.

**Inngangsmotstanden til kobling B** er $R_1$, fordi $v^-$ er virtuell jord. Den er altså ikke opampens $R_i$.

**Krav til motstandene:** $R_2$ bør være mye større enn $R_o$, og $R_1\parallel R_2$ mye mindre enn $R_i$. Begge kravene er vanskelige å oppfylle samtidig for en BJT-differensialforsterker uten buffer.
`,
      },
      {
        id: 'last-klipping',
        title: 'Last, klipping og strømgrense',
        body: String.raw`
Tilbakekoblingen kan ikke skape spenning eller strøm som forsterkeren ikke har. Den hjelper bare så lenge forsterkeren er i sitt aktive område.

- **Spenningsgrense.** Utgangen må holde alle transistorene i aktivt område. Den når ikke helt til forsyningene.
- **Strømgrense uten buffer.** Differensialtrinnet kan høyst levere eller trekke $I_0$, for det er all strømmen som finnes.
- **Strømgrense med sourcefølger.** Oppover leverer $Q_5$ strøm. Nedover er grensen $v_{o,min}=V^-R_L/(R_L+R_S)$. Med $R_S=1$ kΩ, $R_L=100$ Ω og $V^-=-5$ V blir det bare ca. $-0{,}45$ V.

Derfor ble D6 testet med både 100 kΩ og 100 Ω. Med 100 kΩ merker kretsen nesten ikke lasten. Med 100 Ω faller forsterkningen, og de negative halvperiodene klipper tidlig.

Når utgangen klipper, er $T=0$. Da holder ikke virtuell jord lenger, og $v_x$ følger inngangen.
`,
      },
      {
        id: 'thd',
        title: 'Forvrengning og THD',
        body: String.raw`
Et sinussignal inn i et ulineært system gir ut grunntonen pluss harmoniske på $2f$, $3f$ og så videre. Total harmonisk forvrengning er

$$\text{THD}=\frac{\sqrt{V_2^2+V_3^2+V_4^2+\cdots}}{V_1}$$

der $V_1$ er rms-verdien av grunntonen, og $V_2,V_3,\ldots$ av de harmoniske. Den måles med spektrumsanalysator, for eksempel på en Analog Discovery.

- **Usymmetrisk** ulineæritet (skjev krumming, klipping på én side) gir både odde og like harmoniske.
- **Symmetrisk** ulineæritet (begge sider likt) gir bare odde harmoniske.

I åpen sløyfe øker THD raskt med amplituden. Forsterkningen er stor, så bare noen millivolt inn gir store utsving. I lukket sløyfe er utsvinget på utgangen kanskje det samme, men forvrengningen er dempet med omtrent $1+T$. Prisen er forsterkning. Det er hovedidéen med negativ tilbakekobling: **bytt forsterkning, som er billig, mot presisjon.**

Når man måler, må amplitude, last og frekvens oppgis. Uten dem sier ikke THD-tallet noe.
`,
      },
    ],
  },
]

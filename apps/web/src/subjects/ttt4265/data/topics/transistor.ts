import type { Topic } from '../types'

export const transistorTopics: Topic[] = [
  {
    id: '1',
    title: 'Fellesemitter med spenningsdeler og emittermotstand',
    area: 'transistor',
    prompt: String.raw`Forklar formålet med kretsen og hvordan den virker. Begynn gjerne med hva et arbeidspunkt er, og hvorfor det er viktig.`,
    figureText: String.raw`En NPN-transistor. En motstand fra $V_{CC}$ til basen og en fra basen til jord (spenningsdeler $R_1$, $R_2$). En kollektormotstand $R_C$ fra $V_{CC}$ og en emittermotstand $R_E$ til jord. Inngangen går gjennom en kondensator til basen. Utgangen tas fra kollektoren gjennom en kondensator. Det er ingen kondensator over $R_E$. Figuren har ikke komponentnavn.`,
    given: String.raw`Fellesemitter med NPN-transistor. $\beta=I_C/I_B$, $r_\pi$ er småsignalmotstanden fra base til emitter, og $A=v_2/v_1$ er forsterkningen fra inngang til utgang.`,
    short: String.raw`En inverterende spenningsforsterker der spenningsdeleren og $R_E$ gir et stabilt arbeidspunkt, og der forsterkningen er lav, men forutsigbar: $A\approx-R_C/R_E$.`,
    outline: [
      {
        title: 'Formål',
        body: String.raw`Kretsen er en fellesemitter: signal inn på basen, ut fra kollektoren. Den skal gi spenningsforsterkning som er bestemt av motstander og ikke av den enkelte transistoren.`,
      },
      {
        title: 'Arbeidspunktet',
        body: String.raw`Arbeidspunktet er likestrømmene og likespenningene uten signal, her $I_C$ og $V_{CE}$. Det må ligge i aktivt område, med plass til utsving begge veier, og det bestemmer småsignalparametrene. Dessuten må det tåle variasjon i $\beta$ og temperatur.`,
      },
      {
        title: 'Hvordan arbeidspunktet settes',
        body: String.raw`Kondensatorene er åpne for likestrøm. Spenningsdeleren setter $V_B$, så er $V_E=V_B-0{,}7$ V, $I_C\approx I_E=V_E/R_E$ og $V_C=V_{CC}-I_CR_C$. Strømmen i deleren må være mye større enn $I_B$. Da er $\beta$ nesten ute av regnestykket.`,
      },
      {
        title: 'Hvorfor det er stabilt',
        body: String.raw`$R_E$ gir negativ tilbakekobling. Øker $I_C$, stiger $V_E$. $V_B$ står fast, så $V_{BE}$ synker og strømmen går ned igjen. En enkel fellesemitter (tema 3) har ikke dette.`,
      },
      {
        title: 'Valg av arbeidspunkt',
        body: String.raw`Målet er størst symmetrisk utsving. $V_C$ kan gå opp til $V_{CC}$ (sperring) og ned til $V_E+V_{CE,sat}$ (metning). Siden $R_E$ ikke er avkoblet, stiger $V_E$ når $V_C$ synker. Midten er halvparten av største strøm, $I_C=\frac12\frac{V_{CC}-V_{CE,sat}}{R_C+R_E}$, altså $V_{CE}\approx V_{CC}/2$. Da ligger $V_C$ over $V_{CC}/2$.`,
      },
      {
        title: 'Virkemåten for signalet',
        body: String.raw`Øker $v_1$, følger emitteren nesten helt med. Signalstrømmen blir ca. $v_1/R_E$, og den går også gjennom $R_C$. Utgangen blir derfor invertert og $R_C/R_E$ ganger så stor.`,
      },
      {
        title: 'Småsignal',
        body: String.raw`Tegn skjemaet: $V_{CC}$ til jord, kondensatorene kortsluttet, $r_\pi$ og $\beta i_b$ for transistoren, $R_E$ fra emitter til jord. Da er $v_1=i_b[r_\pi+(1+\beta)R_E]$ og $v_2=-\beta i_bR_C$. Finn $A$, $r_i$ og $r_o$.`,
      },
      {
        title: 'Fordeler, ulemper og varianter',
        body: String.raw`Fordeler: presis og lineær forsterkning, høyere inngangsmotstand og stabilt arbeidspunkt. Ulemper: liten forsterkning og $r_o\approx R_C$. Avkobling av hele eller deler av $R_E$ gir mer forsterkning uten å flytte arbeidspunktet.`,
      },
      {
        title: 'Måling og frekvens',
        body: String.raw`Mål $A$ med liten sinus uten last, $r_i$ med seriemotstand $R'$ og $r_o$ med last $R_L$. Koblingskondensatorene gir høypassvirkning. De velges så store at knekkfrekvensen ligger under signalet.`,
      },
    ],
    board: [
      String.raw`Kretsen med navn på alle motstander, $I_B$, $I_C$, $I_E$, $V_B$, $V_C$ og $V_E$`,
      String.raw`Likestrømsberegningen: $V_B\to V_E\to I_C\to V_C$`,
      String.raw`$V_C$ på en spenningsakse med øvre grense $V_{CC}$, nedre grense $V_E+V_{CE,sat}$ og arbeidspunktet midt mellom`,
      String.raw`Småsignalskjema med $R_1\parallel R_2$, $r_\pi$, $\beta i_b$, $R_E$ og $R_C$`,
      String.raw`$v_1$ og $v_2$ i samme tidsdiagram, $v_2$ invertert`,
    ],
    formulas: [
      { name: 'Basespenning (lite belastet deler)', tex: String.raw`V_B\approx V_{CC}\frac{R_2}{R_1+R_2}` },
      { name: 'Kollektorstrøm', tex: String.raw`I_C\approx\frac{V_B-V_{BE}}{R_E}` },
      { name: 'Krav til spenningsdeleren', tex: String.raw`R_1\parallel R_2\ll(1+\beta)R_E` },
      { name: 'Forsterkning uten last', tex: String.raw`A=-\frac{\beta R_C}{r_\pi+(1+\beta)R_E}\approx-\frac{R_C}{R_E}` },
      { name: 'Inngangsmotstand', tex: String.raw`r_i=R_1\parallel R_2\parallel\left[r_\pi+(1+\beta)R_E\right]` },
      { name: 'Utgangsmotstand', tex: String.raw`r_o\approx R_C` },
      { name: 'Med avkoblet emitter', tex: String.raw`A=-\beta\frac{R_C}{r_\pi}=-g_mR_C` },
    ],
    pitfalls: [
      String.raw`Å bruke $A=-\beta R_C/r_\pi$. Det gjelder bare med avkoblingskondensator over $R_E$, og den finnes ikke i figuren.`,
      String.raw`Å si at $V_C$ alltid skal være $V_{CC}/2$. Nedre grense er ikke 0 V når det står en $R_E$ der.`,
      String.raw`Å glemme $(1+\beta)$ foran $R_E$ når den ses fra basen.`,
      String.raw`Å glemme $R_1\parallel R_2$ i inngangsmotstanden.`,
      String.raw`Å blande likestrøm og småsignal: $V_{BE}=0{,}7$ V hører ikke hjemme i småsignalskjemaet.`,
    ],
    questions: [
      {
        id: 'arbeidspunkt-def',
        q: String.raw`Hva er et arbeidspunkt, og hvorfor må vi velge det?`,
        a: String.raw`Det er likestrømmene og likespenningene i kretsen uten signal. Transistoren må ligge i aktivt område for at $I_C=\beta I_B$ skal gjelde, og det må være plass til signalet begge veier. Arbeidspunktet bestemmer også $r_\pi$ og $g_m$.`,
      },
      {
        id: 'vc-eller-vce',
        q: String.raw`Du vil ha størst mulig symmetrisk utsving på utgangen. Er det $V_C$ eller $V_{CE}$ som skal være $V_{CC}/2$?`,
        a: String.raw`$V_{CE}$, omtrent. Utgangen skal ligge midt mellom sperring og metning. I denne kretsen, der emitteren beveger seg med signalet, svarer det til $V_{CE}\approx V_{CC}/2$. $V_C$ ligger da over $V_{CC}/2$.`,
      },
      {
        id: 'uten-re',
        q: String.raw`Hva skjer med arbeidspunktet hvis du kortslutter $R_E$?`,
        a: String.raw`Da ligger basen på 0,7 V, og spenningsdeleren prøver å tvinge den høyere. Basestrømmen blir stor, og transistoren går lett i metning. Arbeidspunktet blir svært følsomt for $V_{BE}$, $\beta$ og temperatur.`,
      },
      {
        id: 'avkobling',
        q: String.raw`Hva skjer med arbeidspunkt, forsterkning og inngangsmotstand om du setter en stor kondensator i parallell med $R_E$?`,
        a: String.raw`Arbeidspunktet endres ikke, for kondensatoren er åpen for likestrøm. For signalet er emitteren jordet, så $A=-\beta R_C/r_\pi$, som er mye større. Inngangsmotstanden synker til $R_1\parallel R_2\parallel r_\pi$, forvrengningen øker, og forsterkningen avhenger av transistoren igjen.`,
      },
      {
        id: 'hvorfor-ikke-beta',
        q: String.raw`Forsterkningen er $A\approx-R_C/R_E$. Hvorfor er den nesten uavhengig av $\beta$?`,
        a: String.raw`Når $(1+\beta)R_E\gg r_\pi$, dominerer $R_E$ i nevneren, og $\beta/(1+\beta)\approx 1$. Emitteren følger basen, så signalstrømmen er $v_1/R_E$ uansett transistor. Det er negativ tilbakekobling.`,
      },
      {
        id: 'spenningsdeler-strom',
        q: String.raw`Hvordan ville du valgt forholdet mellom $R_1$ og $R_2$, og hvor store de skal være?`,
        a: String.raw`Forholdet gir $V_B$. Nivået velges slik at strømmen i deleren er mye større enn $I_B$, minst 10 ganger. Velger man motstandene for små, blir inngangsmotstanden lav og strømforbruket stort.`,
      },
      {
        id: 'last',
        q: String.raw`Hva skjer med forsterkningen når du kobler en last $R_L$ fra utgangen til jord?`,
        a: String.raw`Lasten ligger signalmessig i parallell med $R_C$, så $A\approx-(R_C\parallel R_L)/R_E$. Er $R_L$ mye mindre enn $R_C$, blir nesten hele signalet borte. Da trengs en buffer, for eksempel en emitterfølger.`,
      },
      {
        id: 'finn-ro',
        q: String.raw`Hvordan finner du utgangsmotstanden analytisk, og hva blir den?`,
        a: String.raw`Nullstill signalkilden, fjern lasten, sett en testspenning på utgangen og finn strømmen. Med inngangen nullstilt er $i_b=0$ når transistorens $r_o$ sløyfes, så den styrte kilden er null og bare $R_C$ er igjen.`,
      },
      {
        id: 'klipping',
        q: String.raw`Hvordan ser du på oscilloskopet om arbeidspunktet ligger for høyt eller for lavt?`,
        a: String.raw`Øk amplituden. Klipper toppene av utgangen først, ligger $V_C$ for høyt og transistoren sperrer. Klipper bunnen først, ligger $V_C$ for lavt og transistoren går i metning. Ved riktig valg klipper begge omtrent samtidig.`,
      },
      {
        id: 'kondensatorer',
        q: String.raw`Hva gjør kondensatorene på inngang og utgang, og hvor store må de være?`,
        a: String.raw`De slipper gjennom signalet og stopper likestrøm, så kilde og last ikke flytter arbeidspunktet. Hver av dem danner et høypassledd med $f_c=1/(2\pi RC)$, der $R$ er summen av motstandene på begge sider. $f_c$ må ligge godt under laveste signalfrekvens.`,
      },
    ],
    chapters: ['bjt', 'smasignal', 'forsterkere'],
    videos: ['t1-6', 't1-7', 't1-8', 't1-9', 't1-10', 't1-11', 't1-12', 't2-4', 't2-6', 't2-7', 't3-1', 't3-2', 't3-3'],
  },
  {
    id: '2',
    title: 'Emitterfølger',
    area: 'transistor',
    prompt: String.raw`Forklar formålet med kretsen og hvordan den virker. Begynn gjerne med hva et arbeidspunkt er, og hvorfor det er viktig.`,
    figureText: String.raw`En NPN-transistor med kollektoren rett til $V_{CC}$. En motstand fra $V_{CC}$ til basen og en fra basen til jord. En emittermotstand $R_E$ til jord. Inngangen går gjennom en kondensator til basen. Utgangen tas fra emitteren gjennom en kondensator. Det er ingen kollektormotstand, og figuren har ikke komponentnavn.`,
    given: String.raw`Emitterfølger med NPN-transistor. $\beta=I_C/I_B$, $r_\pi$ er småsignalmotstanden fra base til emitter og $g_m$ transkonduktansen. Kilden har indre motstand $R_s$, og en last $R_L$ kobles fra utgangen til jord. $r_i$ og $r_o$ er inngangs- og utgangsmotstanden.`,
    short: String.raw`En buffer: spenningsforsterkning nær 1, høy inngangsmotstand og lav utgangsmotstand, så en svak kilde kan drive en tung last.`,
    outline: [
      {
        title: 'Formål',
        body: String.raw`Kretsen er en emitterfølger (felleskollektor). Den forsterker ikke spenning, men strøm. Den settes mellom en kilde som ikke tåler belastning og en last som trenger strøm, slik som i D5.`,
      },
      {
        title: 'Arbeidspunktet',
        body: String.raw`Arbeidspunktet er likestrømmene og likespenningene uten signal. Spenningsdeleren setter $V_B$, $V_E=V_B-0{,}7$ V og $I_E=V_E/R_E$. $V_{CE}=V_{CC}-V_E$. Transistoren må være i aktivt område for hele signalet.`,
      },
      {
        title: 'Valg av arbeidspunkt',
        body: String.raw`Emitteren kan gå fra ca. 0 V (sperring) til $V_{CC}-V_{CE,sat}$ (metning). For størst symmetrisk utsving uten last velges $V_E$ midt i dette, ca. $V_{CC}/2$. Med last er det strømmen $I_E$ som begrenser nedover. Da må $R_E$ være liten nok.`,
      },
      {
        title: 'Virkemåten',
        body: String.raw`Spenningen base–emitter er nesten konstant 0,7 V. Derfor følger emitteren basen. Kilden leverer bare basestrømmen. Resten, $\beta$ ganger så mye, kommer fra $V_{CC}$.`,
      },
      {
        title: 'Småsignal',
        body: String.raw`Kollektoren er signaljord. Strømmen i $R_E$ er $(1+\beta)i_b$. Da er $v_2=(1+\beta)i_bR_E$ og $v_1=i_b[r_\pi+(1+\beta)R_E]$, så $A\approx 1$, positiv og litt under 1.`,
      },
      {
        title: 'Inngangs- og utgangsmotstand',
        body: String.raw`Lasten ser $(1+\beta)$ ganger større ut fra basen. Kilden ser $(1+\beta)$ ganger mindre ut fra emitteren. Det er poenget med kretsen. Utgangsmotstanden avhenger derfor av kildens motstand, og inngangsmotstanden av lasten.`,
      },
      {
        title: 'Bruk og begrensninger',
        body: String.raw`Bra som utgangstrinn etter en fellesemitter. Begrensninger: spenningsdeleren trekker ned $r_i$, utgangen ligger 0,7 V lavere enn basen, $R_E$ bruker strøm hele tiden, og tung last klipper de negative halvperiodene.`,
      },
      {
        title: 'Måling',
        body: String.raw`Mål $A$ uten last, $r_i$ med seriemotstand på inngangen, $r_o$ med last på utgangen. $r_o$ kan være noen få til noen titalls ohm. Da må $R_L$ være liten, og signalet lite, for å unngå klipping.`,
      },
    ],
    board: [
      String.raw`Kretsen med komponentnavn, $V_B$, $V_E$ og strømmene`,
      String.raw`Figur av kilde med $R_K$, buffer og last, uten og med buffer`,
      String.raw`Småsignalskjema med $r_\pi$ fra base til emitter, $\beta i_b$ fra kollektor (jord) til emitter og $R_E$`,
      String.raw`$v_B$ og $v_E$ i samme tidsdiagram: like store, 0,7 V fra hverandre, i fase`,
      String.raw`Testoppsett for $r_o$: nullstilt kilde og $v_x$ på emitteren`,
    ],
    formulas: [
      { name: 'Arbeidspunkt', tex: String.raw`V_E=V_B-V_{BE},\qquad I_E=\frac{V_E}{R_E}` },
      { name: 'Forsterkning uten last', tex: String.raw`A=\frac{(1+\beta)R_E}{r_\pi+(1+\beta)R_E}\approx 1` },
      { name: 'Inngangsmotstand', tex: String.raw`r_i=R_1\parallel R_2\parallel\left[r_\pi+(1+\beta)R_E\right]` },
      { name: 'Utgangsmotstand', tex: String.raw`r_o=R_E\parallel\frac{r_\pi+R_1\parallel R_2\parallel R_s}{1+\beta}` },
      { name: 'Utgangsmotstand med ideell kilde', tex: String.raw`r_o\approx\frac{r_\pi}{1+\beta}\approx\frac{1}{g_m}=\frac{V_T}{I_C}` },
      { name: 'Største utsving nedover med last', tex: String.raw`\hat v_{ned}=I_E(R_E\parallel R_L)`, extra: true },
    ],
    pitfalls: [
      String.raw`Å si at kretsen er unyttig fordi $A\approx 1$. Den gir strøm- og effektforsterkning.`,
      String.raw`Å si at den inverterer. Emitteren følger basen, i fase.`,
      String.raw`Å glemme at $r_o$ avhenger av kildens motstand $R_s$.`,
      String.raw`Å nullstille $\beta i_b$ når $r_o$ skal finnes. Testspenningen gir en $i_b$.`,
      String.raw`Å velge $V_B=V_{CC}/2$ uten å tenke på at utgangen er 0,7 V lavere, og at lasten kan begrense.`,
    ],
    questions: [
      {
        id: 'hvorfor-buffer',
        q: String.raw`Emitterfølgeren har spenningsforsterkning omtrent 1. Hva er vitsen med en slik krets?`,
        a: String.raw`Fordi en kilde med indre motstand mister spenning når den belastes. Bufferen trekker nesten ingen strøm fra kilden og leverer strømmen til lasten selv. Spenningen er den samme, men effekten er mye større.`,
      },
      {
        id: 'hvorfor-under-1',
        q: String.raw`Hvorfor er spenningsforsterkningen litt mindre enn 1?`,
        a: String.raw`Litt av inngangsspenningen må ligge over $r_\pi$ for at det skal gå signalstrøm. Forholdet er $r_\pi$ mot $(1+\beta)R_E$, altså omtrent $1/g_m$ mot $R_E$. Større $I_E$ eller større $R_E$ gir en forsterkning nærmere 1.`,
      },
      {
        id: 'motstandstransformasjon',
        q: String.raw`Hvorfor blir inngangsmotstanden så høy, og hva begrenser den i praksis?`,
        a: String.raw`Emittermotstanden fører $(1+\beta)$ ganger basestrømmen. Spenningen over den er derfor $(1+\beta)R_Ei_b$. Fra basen ser den ut som $(1+\beta)R_E$. I praksis er det ofte spenningsdeleren som begrenser.`,
      },
      {
        id: 'ro-utledning',
        q: String.raw`Hvordan ville du gått fram for å finne utgangsmotstanden analytisk?`,
        a: String.raw`Nullstill signalkilden, men behold $R_s$. Sett $v_x$ på emitteren. Da går $v_x/(r_\pi+R_1\parallel R_2\parallel R_s)$ inn i basen, og den styrte kilden tar $\beta$ ganger det samme. Sammen med $R_E$ gir det uttrykket for $r_o$.`,
      },
      {
        id: 'kollektormotstand',
        q: String.raw`Hva skjer om du setter inn en motstand mellom $V_{CC}$ og kollektoren?`,
        a: String.raw`Spenningsforsterkningen fra base til emitter endres nesten ikke så lenge transistoren er i aktivt område. Men $V_C$ synker, så utsvinget oppover blir mindre. Motstanden kan begrense strømmen ved feil, men hjelper ellers ikke.`,
      },
      {
        id: 'tung-last',
        q: String.raw`Hva skjer med forsterkning, inngangsmotstand og utsving når lasten er tung, for eksempel 100 Ω?`,
        a: String.raw`$A$ og $r_i$ synker, fordi $R_E$ byttes ut med $R_E\parallel R_L$. Det verste er ofte klipping: oppover kan transistoren levere mye strøm, men nedover er grensen $I_E(R_E\parallel R_L)$. De negative halvperiodene klipper.`,
      },
      {
        id: 'forbedre',
        q: String.raw`Hvordan kan du endre emitterfølgeren for å få lavere $r_o$, høyere $r_i$ eller større utsving?`,
        a: String.raw`Større arbeidsstrøm gir lavere $r_o$ og mer utsving med last. Høyere motstander i spenningsdeleren gir høyere $r_i$, på bekostning av stabiliteten. Man kan også bruke to transistorer etter hverandre (Darlington) eller bytte $R_E$ med en strømkilde.`,
      },
      {
        id: 'mot-sourcefolger',
        q: String.raw`Hvordan skiller emitterfølgeren seg fra en sourcefølger med MOSFET?`,
        a: String.raw`Virkemåten er den samme. Sourcefølgeren har nesten uendelig inngangsmotstand, for gaten trekker ikke strøm. Emitterfølgeren har større $g_m$ ved samme strøm, så den har lavere $r_o$ og forsterkning nærmere 1. Nivåskiftet er ca. 0,7 V mot $V_{GS}$ på et par volt.`,
      },
      {
        id: 'forvrengning',
        q: String.raw`Hvorfor forvrenger emitterfølgeren lite?`,
        a: String.raw`Hele utgangssignalet kobles tilbake til emitteren, så $v_{be}$ er bare en liten rest. Selv om $i_C$ er eksponentiell i $v_{BE}$, blir utslagene i $v_{be}$ så små at den virker lineær, helt til den klipper.`,
      },
      {
        id: 'frekvens',
        q: String.raw`Hva bestemmer nedre knekkfrekvens, og hvilken av kondensatorene må være størst?`,
        a: String.raw`Inngangskondensatoren ser $R_s+r_i$, og utgangskondensatoren ser $r_o+R_L$. Siden $R_L$ ofte er liten, må utgangskondensatoren gjerne være størst. I D5 skulle dette måles som nedre 3 dB-frekvens.`,
      },
    ],
    chapters: ['bjt', 'smasignal', 'forsterkere', 'mosfet'],
    videos: ['t1-8', 't1-11', 't2-4', 't2-6', 't2-7', 't3-1', 't3-3', 't4-2'],
  },
  {
    id: '3',
    title: 'Enkel fellesemitter med én basemotstand',
    area: 'transistor',
    prompt: String.raw`Forklar formålet med kretsen og hvordan den virker. Begynn gjerne med hva et arbeidspunkt er, og hvorfor det er viktig.`,
    figureText: String.raw`En NPN-transistor med emitteren rett i jord. En motstand $R_B$ fra $V_{CC}$ til basen og en motstand $R_C$ fra $V_{CC}$ til kollektoren. Inngangen går gjennom en kondensator til basen. Utgangen tas fra kollektoren gjennom en kondensator. Det er verken spenningsdeler eller emittermotstand. Figuren har ikke komponentnavn.`,
    given: String.raw`Fellesemitter med NPN-transistor og emitteren rett i jord. $\beta=I_C/I_B$, $r_\pi$ er småsignalmotstanden fra base til emitter, $g_m$ transkonduktansen, og $A$ forsterkningen fra inngang til utgang.`,
    short: String.raw`Den enkleste inverterende forsterkeren: stor forsterkning, $A=-\beta R_C/r_\pi$, men arbeidspunktet følger $\beta$ og temperaturen.`,
    outline: [
      {
        title: 'Formål',
        body: String.raw`Kretsen er en fellesemitter som forsterker små vekselspenninger. Den inverterer. Dette er utgangspunktet som de bedre kretsene er bygd på.`,
      },
      {
        title: 'Hvorfor biasmotstand',
        body: String.raw`Uten $R_B$ ville et lite signal rundt 0 V aldri åpnet base–emitter-overgangen. $R_B$ gir en konstant basestrøm, så transistoren ligger i aktivt område, og signalet blir små variasjoner rundt den.`,
      },
      {
        title: 'Arbeidspunktet',
        body: String.raw`Likestrømmer og likespenninger uten signal: $I_B=(V_{CC}-0{,}7)/R_B$, $I_C=\beta I_B$ og $V_C=V_{CC}-I_CR_C$. Her er $V_C=V_{CE}$. Nedre grense er $V_{CE,sat}\approx 0{,}2$ V og øvre er $V_{CC}$, så midten er ca. $V_{CC}/2$.`,
      },
      {
        title: 'Virkemåten for signalet',
        body: String.raw`Øker $v_1$, øker $v_{BE}$, $i_B$ og $i_C$. Spenningsfallet over $R_C$ øker, så $v_C$ synker. Kondensatoren på utgangen tar bort likespenningen.`,
      },
      {
        title: 'Småsignal',
        body: String.raw`Tegn $R_B$ og $r_\pi$ i parallell på inngangen, $\beta i_b$ og $R_C$ på utgangen. Da er $i_b=v_1/r_\pi$ og $v_2=-\beta i_bR_C$. Les av $A$, $r_i$ og $r_o$.`,
      },
      {
        title: 'Kritisk blikk',
        body: String.raw`$I_C$ er proporsjonal med $\beta$, som varierer mye mellom eksemplarer og med temperaturen. Arbeidspunktet kan havne i metning med en annen transistor. Forsterkningen varierer også, $r_i$ er lav, og signalet forvrenges fordi $i_C$ er eksponentiell i $v_{BE}$.`,
      },
      {
        title: 'Forbedring',
        body: String.raw`Spenningsdeler og $R_E$ gir stabilt arbeidspunkt (tema 1). Avkobling av $R_E$ gir stor forsterkning likevel. En emitterfølger etter gir lav utgangsmotstand.`,
      },
      {
        title: 'Måling',
        body: String.raw`Finn $\beta$ ved å måle $V_B$ og $V_C$ og regne ut strømmene. Mål $A$ med en sinus på noen millivolt, $r_i$ med seriemotstand og $r_o$ med last.`,
      },
    ],
    board: [
      String.raw`Kretsen med $R_B$, $R_C$, $I_B$, $I_C$, $V_B$ og $V_C$`,
      String.raw`Utgangskarakteristikk ($I_C$ mot $V_{CE}$) med lastlinje og arbeidspunkt`,
      String.raw`Samme figur med to verdier av $\beta$, så man ser at punktet flytter seg mot metning`,
      String.raw`Småsignalskjema med $R_B$, $r_\pi$, $\beta i_b$ og $R_C$`,
      String.raw`Utgang som klipper i topp og bunn`,
    ],
    formulas: [
      { name: 'Basestrøm', tex: String.raw`I_B=\frac{V_{CC}-V_{BE}}{R_B}` },
      { name: 'Arbeidspunkt', tex: String.raw`I_C=\beta I_B,\qquad V_C=V_{CC}-\beta I_BR_C` },
      { name: 'Småsignalmotstand', tex: String.raw`r_\pi=\frac{V_T}{I_B}=\frac{\beta V_T}{I_C}` },
      { name: 'Forsterkning uten last', tex: String.raw`A=-\beta\frac{R_C}{r_\pi}=-g_mR_C` },
      { name: 'Forsterkning fra likespenningen', tex: String.raw`\lvert A\rvert=\frac{I_CR_C}{V_T}=\frac{V_{CC}-V_C}{V_T}` },
      { name: 'Inngangsmotstand', tex: String.raw`r_i=R_B\parallel r_\pi\approx r_\pi` },
      { name: 'Utgangsmotstand', tex: String.raw`r_o=R_C` },
    ],
    pitfalls: [
      String.raw`Å tegne inn spenningsdeler eller $R_E$. De finnes ikke i denne kretsen.`,
      String.raw`Å si at arbeidspunktet er stabilt fordi $I_B$ er det. $I_C$ og $V_C$ følger $\beta$.`,
      String.raw`Å glemme at $V_{CC}$ er signaljord, så $R_B$ og $R_C$ går til jord i småsignalskjemaet.`,
      String.raw`Å si at større $R_C$ bare er bra. Den flytter arbeidspunktet mot metning og øker $r_o$.`,
      String.raw`Å bruke $I_C=\beta I_B$ når transistoren er i metning.`,
    ],
    questions: [
      {
        id: 'hvorfor-rb',
        q: String.raw`Hva hadde skjedd om du fjernet $R_B$?`,
        a: String.raw`Da går det ingen likestrøm i basen, transistoren er sperret og $V_C=V_{CC}$. Et lite signal åpner ikke overgangen. Et stort signal slipper i beste fall bare toppene gjennom, og forvrengningen blir enorm.`,
      },
      {
        id: 'dobbel-beta',
        q: String.raw`Kretsen er innstilt med $V_C=V_{CC}/2$. Hva skjer hvis du bytter til en transistor med dobbelt så stor $\beta$?`,
        a: String.raw`$I_B$ er den samme, så $I_C$ dobles og spenningsfallet over $R_C$ dobles. Lå $V_C$ på $V_{CC}/2$, går transistoren i metning. Da virker ikke forsterkeren.`,
      },
      {
        id: 'temperatur',
        q: String.raw`Hva skjer med arbeidspunktet når transistoren blir varm?`,
        a: String.raw`$\beta$ øker, og $V_{BE}$ synker litt. $I_C$ øker, og $V_C$ synker mot metning. Ingenting i kretsen motvirker det, for det finnes ingen $R_E$ som gir tilbakekobling.`,
      },
      {
        id: 'storre-rc',
        q: String.raw`Hva skjer med forsterkning, utsving og utgangsmotstand om du øker $R_C$?`,
        a: String.raw`Forsterkningen øker, siden $A=-g_mR_C$. Men $V_C$ synker når $I_C$ er den samme, så utgangen klipper nedover tidligere. Utgangsmotstanden øker like mye som $R_C$.`,
      },
      {
        id: 'finn-beta',
        q: String.raw`Hvordan ville du målt $\beta$ til transistoren i denne kretsen?`,
        a: String.raw`Mål $V_B$ og $V_C$ uten signal. $I_B=(V_{CC}-V_B)/R_B$, $I_C=(V_{CC}-V_C)/R_C$, og $\beta=I_C/I_B$. I Øving 9 ga det ca. 320 for en BC547.`,
      },
      {
        id: 'maks-inn',
        q: String.raw`Hvor stort inngangssignal tåler kretsen før det blir synlig forvrengning, og før den klipper?`,
        a: String.raw`Den eksponentielle kurven gir synlig forvrengning allerede når $v_{be}$ nærmer seg 10 mV. Utgangen klipper når den når $V_{CE,sat}$ eller $V_{CC}$. Med $A$ rundt 100 er det noen få titalls millivolt inn.`,
      },
      {
        id: 'fordobling-vcc',
        q: String.raw`Hvorfor kan du få større forsterkning med høyere $V_{CC}$?`,
        a: String.raw`Forsterkningen er likespenningen over $R_C$ delt på $V_T$. Høyere $V_{CC}$ gir plass til mer likespenning over $R_C$ uten at transistoren går i metning.`,
      },
      {
        id: 'ri-maling',
        q: String.raw`Hvordan måler du inngangsmotstanden?`,
        a: String.raw`Sett en kjent motstand $R'$ i serie med inngangen, med kondensatoren fortsatt på plass. Mål $V_s$ før og $V_i$ etter, og bruk $r_i=R'V_i/(V_s-V_i)$. Velg $R'$ på samme størrelse som $r_i$, altså et par kΩ.`,
      },
      {
        id: 'last-rc',
        q: String.raw`Hva skjer med utgangssignalet om du kobler på en last som er like stor som $R_C$?`,
        a: String.raw`Utgangen halveres, for lasten og $r_o=R_C$ danner en spenningsdeler. Det er det samme som at $R_C$ byttes ut med $R_C\parallel R_L$ i uttrykket for $A$.`,
      },
      {
        id: 'nar-brukbar',
        q: String.raw`Arbeidspunktet i denne kretsen er ustabilt. Når kan du bruke den likevel?`,
        a: String.raw`Når kravene er små, transistoren er valgt ut og temperaturen er stabil, eller når man bare vil vise prinsippet. Skal den produseres i antall, bør man bruke spenningsdeler og $R_E$.`,
      },
    ],
    chapters: ['bjt', 'smasignal', 'forsterkere'],
    videos: ['t1-3', 't1-4', 't1-5', 't1-6', 't1-8', 't1-11', 't2-2', 't2-3', 't2-4', 't2-5', 't2-6', 't2-7', 't3-1', 't3-2'],
  },
  {
    id: '16',
    title: 'En mulig operasjonsforsterker',
    area: 'transistor',
    prompt: String.raw`Tegn et kretsskjema som kan fungere som operasjonsforsterker, og forklar virkemåten.`,
    figureText: String.raw`Opampsymbolet: en trekant med ikke-inverterende inngang $v^+$, inverterende inngang $v^-$, utgang $v_D^+$ og forsyningene $V^+$ og $V^-$.`,
    given: String.raw`En mulig opamp: differensialpar $Q_1$, $Q_2$ med strømkilde $I_0$, strømspeil $Q_3$, $Q_4$ som last, og sourcefølger $Q_5$ med $R_S$. Den enkleste varianten har motstander $R_D$ i stedet for speilet og ingen følger. $A$ er forsterkningen i åpen sløyfe, og $V_t$ er terskelspenningen.`,
    short: String.raw`En strømkilde og et differensialpar med strømspeil som last gir forsterkning av forskjellen, og en sourcefølger gir lav utgangsmotstand.`,
    outline: [
      {
        title: 'Hva den skal gjøre',
        body: String.raw`En opamp gir $v_o=A(v^+-v^-)$ med stor $A$, høy $R_i$ og lav $R_o$, og den skal ikke reagere på det inngangene har felles. Den brukes nesten alltid med negativ tilbakekobling.`,
      },
      {
        title: 'Enkleste variant',
        body: String.raw`Tegn differensialpar med $R_D$ og strømkilde $I_0$. Utgangen tas fra drain på $Q_2$. Signalet på gaten til $Q_1$ er da $v^+$, og på $Q_2$ er det $v^-$. Dette er Øving 11. Symbolet i oppgaven har nettopp $v_D^+$ på utgangen.`,
      },
      {
        title: 'Virkemåten',
        body: String.raw`$i_{D1}+i_{D2}=I_0$. Øker $v^+$, tar $Q_1$ mer strøm og $Q_2$ mindre. Mindre strøm gjennom $R_D$ på $Q_2$-siden gir høyere $v_D^+$. Er inngangene like, er strømmene like, uansett fellesnivå.`,
      },
      {
        title: 'Svakheter',
        body: String.raw`Forsterkningen er liten ($g_mR_D/2$), $R_o=R_D$ er høy, og arbeidspunktet på utgangen er ikke nøyaktig 0 V. Men $R_i$ er høy, siden gatene ikke trekker strøm.`,
      },
      {
        title: 'Aktiv last',
        body: String.raw`Bytt $R_D$ med et PMOS-speil $Q_3$, $Q_4$. Speilet kopierer signalet fra $Q_1$, så begge halvdeler bidrar, og lasten blir $r_{o2}\parallel r_{o4}$. Forsterkningen blir mye større, men ytre last tar den bort.`,
      },
      {
        title: 'Buffer',
        body: String.raw`Legg til sourcefølger $Q_5$ med $R_S$. Den belaster ikke differensialtrinnet, skifter nivået ned med $V_{GS}$ og gir lav utgangsmotstand. Dette er Øving 12 og et utgangspunkt for D6.`,
      },
      {
        title: 'Strømkilden',
        body: String.raw`En NMOS med fast $V_{GS}$ fra en justerbar spenningsdeler, i aktivt område. Den gir konstant $I_0$ uansett fellesnivå og brukes til å stille inn arbeidspunktet.`,
      },
      {
        title: 'Bruk med tilbakekobling',
        body: String.raw`Tegn en inverterende kobling. Forklar at avvik som offset, forvrengning og usikker $A$ dempes av sløyfeforsterkningen. Nevn klipping og at lasten påvirker.`,
      },
    ],
    board: [
      String.raw`Differensialpar med $Q_1$, $Q_2$, strømkilde og $R_D$, merket $v^+$, $v^-$ og $v_D^+$`,
      String.raw`Samme krets med speil $Q_3$, $Q_4$ og følger $Q_5$ med $R_S$`,
      String.raw`Strømkilden som NMOS med spenningsdeler og potensiometer`,
      String.raw`Overføringskarakteristikk $v_o$ mot $v^+-v^-$ med helning $A$ og metning mot forsyningene`,
      String.raw`Inverterende kobling med $R_1$ og $R_2$`,
    ],
    formulas: [
      { name: 'Strømsummen', tex: String.raw`i_{D1}+i_{D2}=I_0` },
      { name: 'Med motstandslast, én side', tex: String.raw`A=\frac{g_mR_D}{2}` },
      { name: 'Med speillast', tex: String.raw`A\approx g_m\left(r_{o2}\parallel r_{o4}\right)` },
      { name: 'Sourcefølger', tex: String.raw`A_5=\frac{g_{m5}R_S}{1+g_{m5}R_S}\approx 1,\qquad R_o\approx R_S\parallel\frac{1}{g_{m5}}`, extra: true },
      { name: 'Aktivt område (NMOS)', tex: String.raw`V_{GS}>V_t,\qquad V_{DS}>V_{GS}-V_t` },
      { name: 'Inverterende kobling', tex: String.raw`\frac{v_2}{v_1}=-\frac{R_2}{R_1+\frac{R_1+R_2}{A}}` },
    ],
    pitfalls: [
      String.raw`Å bytte om inngangene. Utgang på drain til $Q_2$ gir $v^+$ på gaten til $Q_1$.`,
      String.raw`Å tegne speilet med diodekoblingen på utgangssiden. Den skal sitte på siden uten utgang, over $Q_1$.`,
      String.raw`Å glemme strømkilden eller å tegne en motstand i stedet uten å kunne forklare hva man taper.`,
      String.raw`Å si at differensialtrinnet alene er en god opamp. $R_o$ er høy.`,
      String.raw`Å glemme likespenningsskiftet i sourcefølgeren.`,
    ],
    questions: [
      {
        id: 'hvilken-utgang',
        q: String.raw`$v^+$ er på gaten til $Q_1$. Hvorfor tas signalet videre fra drain på $Q_2$ og ikke fra $Q_1$?`,
        a: String.raw`Øker $v^+$, øker strømmen i $Q_1$, og drain på $Q_1$ synker. Den er inverterende i forhold til $v^+$. Strømmen i $Q_2$ synker tilsvarende, og drain på $Q_2$ stiger. Derfor er $Q_2$-siden riktig utgang.`,
      },
      {
        id: 'hvorfor-stromkilde',
        q: String.raw`Hvorfor brukes en strømkilde $I_0$ og ikke en motstand under differensialparet?`,
        a: String.raw`Da er summen av strømmene uavhengig av fellesnivået, og bare forskjellen på inngangene gir utslag. En motstand ville gitt strøm som følger fellesnivået og dårligere fellesmodusundertrykkelse.`,
      },
      {
        id: 'hvorfor-hoy-ri',
        q: String.raw`Hvorfor har kretsen høy inngangsmotstand?`,
        a: String.raw`Gatene er isolert, så det går nesten ingen strøm inn. Motstandene som lager arbeidspunktet, er utenfor inngangen. Med bipolare transistorer ville inngangsmotstanden vært $2r_\pi$ i stedet.`,
      },
      {
        id: 'sette-null',
        q: String.raw`Hvordan stiller du inn kretsen så du får 0 V ut når inngangene er like?`,
        a: String.raw`Juster $I_0$ slik at utgangsnoden får rett spenning. Med $R_D$ er det $V^+=R_DI_0/2$. Med følger må drain på $Q_2$ ligge $V_{GS5}$ over null. I praksis blir det rest-offset fordi transistorene er ulike.`,
      },
      {
        id: 'trenger-buffer',
        q: String.raw`Når trenger du bufferen $Q_5$, $R_S$, og når klarer du deg uten?`,
        a: String.raw`Hvis lasten (og tilbakekoblingsmotstandene) er mye større enn utgangsmotstanden i forsterkertrinnet, trengs den ikke. Ellers faller forsterkningen. I Øving 12 var den nødvendig for å få $-10$ med 10 kΩ i tilbakekoblingen.`,
      },
      {
        id: 'ekstra-trinn',
        q: String.raw`Hva ville du lagt til i kretsen for å få en bedre opamp?`,
        a: String.raw`Et forsterkertrinn til for større $A$, et utgangstrinn som kan både levere og trekke strøm, en bedre strømkilde og bedre tilpassede transistorer. I D6 er poenget å vise hvor god eller dårlig løsningen er, ikke å lage den beste.`,
      },
      {
        id: 'bipolar',
        q: String.raw`Kan du bygge kretsen med BJT-er i stedet, og hva endrer seg?`,
        a: String.raw`Ja. NPN-par med PNP-speil og emitterfølger på utgangen. $g_m$ er større, så forsterkningen blir større, men inngangene trekker basestrøm, så $R_i$ er endelig.`,
      },
      {
        id: 'begrensninger',
        q: String.raw`Hva begrenser hvor langt opp og ned utgangen kan svinge?`,
        a: String.raw`Alle transistorene må være i aktivt område. Nedover må $Q_2$ holde seg aktiv, altså $v_D>v^--V_t$, og oppover må $Q_4$ holde seg aktiv. Med følger er også lasten en grense når utgangen skal trekkes ned.`,
      },
      {
        id: 'prinsipp-tilbakekobling',
        q: String.raw`Kretsen brukes i en inverterende kobling med $R_1$ inn og $R_2$ i tilbakekoblingen. Hvorfor er det greit at $A$ er ukjent og varierer?`,
        a: String.raw`Med negativ tilbakekobling bestemmes forsterkningen av $R_2/R_1$ så lenge sløyfeforsterkningen $T=AR_1/(R_1+R_2)$ er mye større enn 1. Avviket er ca. $1/T$, så man trenger ikke å vite $A$ nøyaktig, bare at den er stor.`,
      },
    ],
    chapters: ['opamp', 'differensial', 'mosfet'],
    videos: ['t4-1', 't4-2', 't4-3', 't4-4', 't5-1', 't5-2', 't5-3'],
  },
  {
    id: '17',
    title: 'Differensialforsterker med motstandslast og aktiv last',
    area: 'transistor',
    prompt: String.raw`Forklar hva som skiller de to forsterkerne, og hvorfor den til høyre kan gi større forsterkning.`,
    figureText: String.raw`To NMOS-differensialpar $Q_1$, $Q_2$ med felles source til strømkilden $I_0$ mot $V^-$. $v^+$ er på gaten til $Q_1$ og $v^-$ på gaten til $Q_2$. Til venstre: motstander $R_D$ fra $V^+$ til hver drain, med utgangene $v_D^-$ på $Q_1$ og $v_D^+$ på $Q_2$. Til høyre: PMOS-ene $Q_3$ og $Q_4$ fra $V^+$. Gatene er koblet sammen, $Q_3$ er diodekoblet (gate til drain på $Q_1$-siden), og utgangen $v_D^+$ tas mellom $Q_4$ og $Q_2$.`,
    given: String.raw`To differensialforsterkere med NMOS-par og strømkilde $I_0$. Til venstre er lasten motstander $R_D$, til høyre et strømspeil $Q_3$, $Q_4$. $v_d=v^+-v^-$ er differensialsignalet, $g_m$ transkonduktansen, og $r_{o2}$ og $r_{o4}$ er småsignalmotstanden mellom drain og source i $Q_2$ og $Q_4$.`,
    short: String.raw`Motstandene er byttet med et strømspeil: signalet fra begge grener summeres i utgangen, og lasten blir stor for signal uten stort likespenningsfall.`,
    outline: [
      {
        title: 'Felles for begge',
        body: String.raw`Begge har $Q_1$, $Q_2$ og strømkilde $I_0$. $i_{D1}+i_{D2}=I_0$, og differansen på inngangene styrer fordelingen. $v_d=v^+-v^-$. Like inngangssignaler gir lite utslag.`,
      },
      {
        title: 'Krets til venstre',
        body: String.raw`Motstandene $R_D$ gjør strømendringene om til spenning. Ved småsignal er source virtuell jord, så hver side ser $v_d/2$. Tar vi ut $v_D^+$ alene, er forsterkningen $g_mR_D/2$. Tas begge utgangene, er den $g_mR_D$.`,
      },
      {
        title: 'Hvorfor ikke bare stor RD',
        body: String.raw`Motstanden må føre $I_0/2$ likestrøm. Større $R_D$ gir større likespenningsfall, og $Q_2$ går ut av aktivt område. Forsterkningen er høyst $I_DR_D/V_{ov}$, så den begrenses av forsyningen.`,
      },
      {
        title: 'Krets til høyre',
        body: String.raw`$Q_3$ er diodekoblet og stiller inn $V_{SG}$ for strømmen den får. $Q_4$ får samme $V_{SG}$ og speiler strømmen. Signalstrømmen i $Q_1$ speiles til utgangen og summeres med signalet i $Q_2$: hele $g_mv_d$ brukes.`,
      },
      {
        title: 'Hvorfor større forsterkning',
        body: String.raw`To grunner: vi får en faktor to fra speilet, og lasten er $r_{o2}\parallel r_{o4}$ i stedet for $R_D$. En transistor i aktivt område fører mye likestrøm med lite spenningsfall, men er nesten flat i karakteristikken og har stor småsignalmotstand.`,
      },
      {
        title: 'Pris',
        body: String.raw`Utgangsmotstanden er høy, så ytre last og tilbakekobling tar bort forsterkningen. Arbeidspunktet på utgangen er følsomt for ubalanse. Og alle fire transistorer må ligge i aktivt område.`,
      },
      {
        title: 'Målt i øvingene',
        body: String.raw`Øving 12: ca. 17 med $R_D$ og ca. 100 med speil, uten last. I en inverterende kobling uten buffer ble åpen sløyfe målt til ca. 3,5. Da bidrar både lasten og et forskjøvet arbeidspunkt.`,
      },
    ],
    board: [
      String.raw`De to kretsene ved siden av hverandre, med retning på signalstrømmene`,
      String.raw`Karakteristikken $i_D$ mot $v_{DS}$ med lastlinje for $R_D$, og med strømkildelast i stedet`,
      String.raw`Strømmene ved $v_d$: $+g_mv_d/2$ i $Q_1$, speilet i $Q_4$, $-g_mv_d/2$ i $Q_2$`,
      String.raw`Overføringskarakteristikk med bratt midtparti for aktiv last`,
    ],
    formulas: [
      { name: 'Enkeltsidig med motstandslast', tex: String.raw`A=\frac{g_mR_D}{2}` },
      { name: 'Differensielt med motstandslast', tex: String.raw`A_d=g_mR_D` },
      { name: 'Grensen for motstandslast', tex: String.raw`A=\frac{I_DR_D}{V_{ov}},\qquad V_{ov}=V_{GS}-V_t`, extra: true },
      { name: 'Med aktiv last', tex: String.raw`A\approx g_m\left(r_{o2}\parallel r_{o4}\right)` },
      { name: 'Utgangsmotstand', tex: String.raw`r_{o,\,RD}=R_D,\qquad r_{o,\,speil}=r_{o2}\parallel r_{o4}` },
      { name: 'Småsignalmotstand', tex: String.raw`r_o\approx\frac{1}{\lambda I_D}`, extra: true },
    ],
    pitfalls: [
      String.raw`Å glemme faktoren $1/2$ når utgangen tas fra én side.`,
      String.raw`Å si at lasten er «uendelig». Den er $r_{o2}\parallel r_{o4}$ og blir mindre med ytre last.`,
      String.raw`Å si at gevinsten bare er en faktor to fra speilet.`,
      String.raw`Å si at høyere $R_D$ alltid hjelper. Likespenningsfallet begrenser.`,
      String.raw`Å bruke tiden på et fullt småsignalskjema for aktiv last. Det blir ikke etterspurt. Forklar signalstrømmene og hvordan forsterkningen måles.`,
    ],
    questions: [
      {
        id: 'virtuell-jord',
        q: String.raw`Hvorfor er punktet der $Q_1$ og $Q_2$ har felles source en virtuell jord for differensialsignal?`,
        a: String.raw`For et rent differensialsignal øker den ene strømmen like mye som den andre minker. Strømkilden merker ingen endring, og spenningen på source-noden står i ro. Derfor kan vi regne på halvkretsene hver for seg.`,
      },
      {
        id: 'speil-virker',
        q: String.raw`I kretsen til høyre: Hvordan «vet» $Q_4$ at strømmen i $Q_1$ har økt?`,
        a: String.raw`$Q_3$ må føre samme strøm som $Q_1$, så $v_{SG3}$ øker litt. Gatene til $Q_3$ og $Q_4$ er koblet sammen, så $Q_4$ får samme $v_{SG}$ og vil føre samme strøm.`,
      },
      {
        id: 'to-fordeler',
        q: String.raw`Hva er det som gir kretsen til høyre større forsterkning enn den til venstre?`,
        a: String.raw`Speilet gir bidrag fra begge grener, så signalstrømmen er $g_mv_d$ og ikke $g_mv_d/2$. Og lasten er stor for signal, $r_{o2}\parallel r_{o4}$, uten at likespenningsfallet er stort.`,
      },
      {
        id: 'hvorfor-ikke-rd',
        q: String.raw`Hvorfor kan du ikke bare øke $R_D$ i kretsen til venstre for å få like stor forsterkning?`,
        a: String.raw`Da øker likespenningsfallet over $R_D$, og utgangen nærmer seg nedre grense der $Q_2$ forlater aktivt område. Forsterkningen er $I_DR_D/V_{ov}$, og $I_DR_D$ kan ikke være større enn det forsyningen gir.`,
      },
      {
        id: 'last-pavirkning',
        q: String.raw`Kretsen til høyre har forsterkning ca. 100 uten last. Hva skjer når du kobler en last på 10 kΩ til utgangen $v_D^+$?`,
        a: String.raw`Lasten ligger i parallell med $r_{o2}\parallel r_{o4}$, så forsterkningen synker. Lasten kan også trekke likestrøm og flytte arbeidspunktet. I Øving 12 ble åpen sløyfe målt til ca. 3,5 i stedet for ca. 100 med 10 kΩ i tilbakekoblingen. En sourcefølger på utgangen løser det.`,
      },
      {
        id: 'maling',
        q: String.raw`Hvordan ville du målt forsterkningen til kretsen til høyre?`,
        a: String.raw`Jord $v^-$, legg en sinus på noen millivolt på $v^+$, juster $I_0$ så utgangen ligger midt i området, og mål forholdet mellom amplitudene uten annen last enn proben. Er forsterkningen stor, må signalet være svært lite for å unngå klipping.`,
      },
      {
        id: 'ubalanse',
        q: String.raw`Hva skjer på utgangen hvis $Q_1$ og $Q_2$ er litt ulike?`,
        a: String.raw`Da er strømmene ulike ved $v_d=0$, og vi får offset på utgangen. Med aktiv last og stor forsterkning kan utgangen gå helt ut mot en av grensene. Derfor justerer man, og derfor velger man like transistorer.`,
      },
      {
        id: 'bjt-aktiv',
        q: String.raw`Hva endrer seg om transistorene i kretsen til høyre er bipolare?`,
        a: String.raw`Prinsippet er likt. $g_m$ er større ved samme strøm, og småsignalmotstanden mellom kollektor og emitter er gjerne større, så forsterkningen blir større. Men inngangene trekker basestrøm.`,
      },
      {
        id: 'fellesmodus',
        q: String.raw`Hva skjer med et signal som er likt på begge innganger?`,
        a: String.raw`Source-noden følger med, og begge strømmene endrer seg like lite. Med ideell strømkilde er utslaget null. Med en reell strømkilde er det lite, men ikke null, fordi strømmen øker litt når spenningen over kilden øker.`,
      },
    ],
    chapters: ['differensial', 'mosfet', 'opamp'],
    videos: ['t4-1', 't4-4', 't5-1', 't5-2', 't5-3'],
  },
  {
    id: '18',
    title: 'Differensialtrinn med sourcefølger Q5 og RS',
    area: 'transistor',
    prompt: String.raw`Forklar hvordan kretsen virker, og hva $Q_5$ og $R_S$ er til.`,
    figureText: String.raw`Differensialpar $Q_1$, $Q_2$ (NMOS) med strømkilde $I_0$ til $V^-$, og speil $Q_3$ (diodekoblet, over $Q_1$), $Q_4$ (PMOS) fra $V^+$. $v^+$ er på gaten til $Q_1$ og $v^-$ på $Q_2$. Noden mellom $Q_4$ og $Q_2$ går til gaten på NMOS $Q_5$. Drain på $Q_5$ er $V^+$, source går til $R_S$ ned til $V^-$. Utgangen $v_o$ tas fra source på $Q_5$.`,
    given: String.raw`Differensialpar $Q_1$, $Q_2$ med strømspeil $Q_3$, $Q_4$ som last, og sourcefølger $Q_5$ med $R_S$ på utgangen. $V_{GS5}$ er gate–source-spenningen til $Q_5$, og $r_{o2}$ og $r_{o4}$ er småsignalmotstanden mellom drain og source i $Q_2$ og $Q_4$. Forsyningen er for eksempel $\pm5$ V.`,
    short: String.raw`Differensialtrinnet gir stor spenningsforsterkning, og sourcefølgeren $Q_5$ med $R_S$ er en buffer som isolerer den fra lasten og gir lav utgangsmotstand.`,
    outline: [
      {
        title: 'Formål',
        body: String.raw`Hele kretsen er en enkel opamp. Første trinn forsterker $v^+-v^-$. Andre trinn er en buffer.`,
      },
      {
        title: 'Første trinn',
        body: String.raw`$i_{D1}+i_{D2}=I_0$. Speilet summerer signalet fra begge sider, og lasten er $r_{o2}\parallel r_{o4}$. $v^+$ opp gir utgangsnoden opp, altså ikke-inverterende.`,
      },
      {
        title: 'Hvorfor en buffer',
        body: String.raw`Uten $Q_5$ ligger lasten rett på $r_{o2}\parallel r_{o4}$ og forsterkningen kollapser. I Øving 12 falt den fra ca. 100 til ca. 3,5 med 10 kΩ i tilbakekoblingen. Gaten til $Q_5$ trekker nesten ingen strøm, så trinnet beholder forsterkningen sin.`,
      },
      {
        title: 'Q5 som sourcefølger',
        body: String.raw`Drain er på $V^+$, og source følger gaten: $v_o=v_{G5}-V_{GS5}$. Forsterkningen er litt under 1, og $r_o\approx R_S\parallel 1/g_{m5}$. Den gir altså ikke spenning, men strøm.`,
      },
      {
        title: 'Formålet med RS',
        body: String.raw`$R_S$ gir $Q_5$ en arbeidsstrøm, $I_{D5}=(v_o-V^-)/R_S$, og trekker strøm fra lasten når utgangen skal ned. Uten $R_S$ er det ingen vei for strømmen. Mindre $R_S$ gir mer strøm, lavere $r_o$ og bedre utsving, men høyere effektforbruk.`,
      },
      {
        title: 'Arbeidspunkt',
        body: String.raw`$v_o$ skal være ca. 0 V. Da er gaten til $Q_5$ på $V_{GS5}$. Følgeren skifter nivået ned, så noden mellom $Q_4$ og $Q_2$ må ligge høyere enn 0 V. $I_0$ justeres til det stemmer.`,
      },
      {
        title: 'Begrensning',
        body: String.raw`Utgangen er skjev: $Q_5$ leverer mye strøm oppover, men nedover er det bare $R_S$. Med liten last klipper de negative halvperiodene. Mindre $R_S$ hjelper, men koster strøm.`,
      },
    ],
    board: [
      String.raw`Hele kretsen med nivåer: $V^+$, $V^-$, $v_{G5}$ og $v_o$`,
      String.raw`Blokkskjema: differensialtrinn, buffer, last`,
      String.raw`Småsignal for $Q_5$: $g_mv_{gs}$, $R_S$ og $1/g_m$ som utgangsmotstand`,
      String.raw`Utgang med last: klipping nederst`,
    ],
    formulas: [
      { name: 'Første trinn', tex: String.raw`A_1\approx g_m\left(r_{o2}\parallel r_{o4}\right)` },
      { name: 'Sourcefølger', tex: String.raw`A_5=\frac{g_{m5}R_S}{1+g_{m5}R_S}\approx 1` },
      { name: 'Utgangsmotstand', tex: String.raw`r_o\approx R_S\parallel\frac{1}{g_{m5}}` },
      { name: 'Nivåskift', tex: String.raw`v_o=v_{G5}-V_{GS5}` },
      { name: 'Arbeidsstrøm i Q5 ved null ut', tex: String.raw`I_{D5}=\frac{v_o-V^-}{R_S}=\frac{\lvert V^-\rvert}{R_S}` },
      { name: 'Nedre grense med last', tex: String.raw`v_{o,min}=V^-\frac{R_L}{R_L+R_S}`, extra: true },
    ],
    pitfalls: [
      String.raw`Å si at $Q_5$ gir spenningsforsterkning. Den følger.`,
      String.raw`Å glemme $V_{GS5}$ når arbeidspunktet skal settes.`,
      String.raw`Å tro at $R_S$ bare er en last. Den gir arbeidsstrøm og nedtrekk.`,
      String.raw`Å si at buffer løser alt. Den har egen strøm- og spenningsgrense.`,
      String.raw`Å forveksle $R_S$ med en motstand i halen på differensialparet. Der er det strømkilden $I_0$.`,
    ],
    questions: [
      {
        id: 'hvorfor-q5',
        q: String.raw`Hva hadde skjedd om du fjernet $Q_5$ og tok utgangen rett fra noden mellom $Q_4$ og $Q_2$?`,
        a: String.raw`Forsterkningen er stor uten last, men utgangsmotstanden er $r_{o2}\parallel r_{o4}$, så forsterkningen faller mye med en lavohmig last. Tilbakekoblingen i en inverterende kobling er også en last.`,
      },
      {
        id: 'hvorfor-sf',
        q: String.raw`Hvorfor er $Q_5$ en sourcefølger og ikke en fellessource?`,
        a: String.raw`Vi trenger strøm og lav utgangsmotstand, ikke mer spenningsforsterkning. En fellessource ville hatt høy utgangsmotstand. Følgeren har nesten uendelig inngangsmotstand og isolerer trinnet foran.`,
      },
      {
        id: 'rs-verdi',
        q: String.raw`Hvordan velger du $R_S$, og hva er ulempen med å gjøre den liten?`,
        a: String.raw`Etter hvor mye strøm lasten trenger. Mindre $R_S$ gir mer arbeidsstrøm, større $g_m$ og bedre utsving nedover, men mer effekttap. I Øving 12 ble 1 kΩ brukt, som med 5 V gir ca. 5 mA.`,
      },
      {
        id: 'apen-sloyfe',
        q: String.raw`Hva gjør bufferen $Q_5$, $R_S$ med forsterkningen i åpen sløyfe, uten last og med last?`,
        a: String.raw`Uten last er den litt lavere, for følgeren har forsterkning litt under 1. Med last er den mye større enn uten buffer, for trinnet foran blir ikke belastet.`,
      },
      {
        id: 'klipp',
        q: String.raw`Med tung last $R_L$ klipper de negative halvperiodene først. Hvorfor?`,
        a: String.raw`Nedover kan ikke $Q_5$ trekke strøm. Lasten må gi strømmen gjennom $R_S$, og når $Q_5$ sperrer er $v_o=V^-R_L/(R_L+R_S)$. Oppover leverer $Q_5$ det den må, så der er grensen høyere.`,
      },
      {
        id: 'arbeidspunkt-vo',
        q: String.raw`Hvordan ville du stilt inn kretsen så $v_o=0$ når inngangene er like?`,
        a: String.raw`Juster $I_0$ med potensiometeret til noden ved $Q_4$ er $V_{GS5}$ over null. Uten last gir speilet omtrent $V^+-V_{SG3}$ på noden. Det stemmer omtrent med $V_{GS5}$ når forsyningen er $\pm5$ V.`,
      },
      {
        id: 'tilbakekobling',
        q: String.raw`Kretsen skal brukes som opamp i en inverterende kobling. Hvor i kretsen tar du ut tilbakekoblingen, og til hvilken inngang går den?`,
        a: String.raw`Fra $v_o$, ikke fra noden mellom $Q_4$ og $Q_2$. Da er også følgerens avvik innenfor sløyfa og dempes. $v_o$ går til $v^-$ gjennom $R_2$, for utgangen er ikke-inverterende fra $v^+$.`,
      },
      {
        id: 'bedre-utgang',
        q: String.raw`Hvordan ville du forbedret utgangstrinnet $Q_5$, $R_S$?`,
        a: String.raw`Bytt $R_S$ med en strømkilde, eller bruk et trinn med én transistor som leverer og én som trekker strøm. Mindre $R_S$ hjelper også, men gir større tomgangsstrøm.`,
      },
      {
        id: 'maal-ro',
        q: String.raw`Hvordan måler du utgangsmotstanden til kretsen?`,
        a: String.raw`Mål $V_o$ uten last, så $V_L$ med kjent last, for liten amplitude så det ikke klipper. $r_o=R_L(V_o-V_L)/V_L$. Den er liten, så $R_L$ må også være liten for å gi en målbar forskjell.`,
      },
    ],
    chapters: ['differensial', 'mosfet', 'opamp'],
    videos: ['t4-1', 't4-2', 't4-3', 't5-1', 't5-2', 't5-3'],
  },
  {
    id: '19',
    title: 'Bipolar differensialforsterker som opamp',
    area: 'transistor',
    prompt: String.raw`Forklar hvordan krets A virker. Hvordan vil du måle inngangs- og utgangsmotstand? Drøft om krets A kan brukes som opamp i en krets med negativ tilbakekobling, krets B.`,
    figureText: String.raw`Krets A: to NPN-transistorer med sammenkoblede emittere til strømkilde $I_0$ ned til $V^-$. Basen på den venstre er $v^+$, basen på den høyre er $v^-$. To PNP-transistorer fra $V^+$ danner strømspeil: basene er koblet sammen, og på venstre side er basen koblet til kollektoren. Utgangen $v_C^+$ tas fra kollektorene på høyre side. Krets B: inverterende opampkobling med $R_1$ fra $v_1$ til $v^-$, $R_2$ fra utgang til $v^-$, $v^+$ i jord og utgang $v_2$.`,
    given: String.raw`Krets A er en differensialforsterker med NPN-par, strømkilde $I_0$ og PNP-strømspeil som last. I krets B er krets A brukt som opamp i en inverterende kobling. $A$ er forsterkningen i åpen sløyfe, og $r_i$ og $r_o$ er inngangs- og utgangsmotstanden til krets A. $r_\pi$ er småsignalmotstanden fra base til emitter.`,
    short: String.raw`BJT-paret har stor $g_m$ og høy forsterkning uten last, men inngangsmotstanden er endelig og utgangsmotstanden er høy, så tilbakekoblingen demper feil bare når lasten er høy nok.`,
    outline: [
      {
        title: 'Krets A',
        body: String.raw`Et differensialpar i bipolar teknologi med PNP-speil som aktiv last. $i_{C1}+i_{C2}\approx I_0$. Speilet kopierer strømmen fra venstre side til utgangen, så begge halvdeler bidrar. $v_C^+$ er ikke-inverterende med hensyn på $v^+$.`,
      },
      {
        title: 'Forsterkning',
        body: String.raw`$g_m=I_C/V_T$ med $I_C=I_0/2$, og $A\approx g_m(r_{o2}\parallel r_{o4})$. Målt i Øving 11 med motstandslast: ca. 86, mot ca. 17 for MOSFET.`,
      },
      {
        title: 'Inngangsmotstand',
        body: String.raw`Den er ikke uendelig, for basene trekker strøm: ca. $2r_\pi$ differensielt. Det betyr at kilden må levere både signalstrøm og litt likestrøm, og at likestrøm i kildens motstand gir offset.`,
      },
      {
        title: 'Måle inngangsmotstand',
        body: String.raw`Sett en kjent motstand $R'$ i serie med inngangen, og mål spenningen før og etter. $r_i=R'V_i/(V_s-V_i)$. Basen må ha en likestrømsvei, så en koblingskondensator alene går ikke. Basestrømmen gjennom $R'$ gir offset. Sett derfor en like stor motstand til jord på den andre inngangen, med en stor kondensator i parallell, så den er jordet for signalet. Bruk noen få millivolt, så paret er lineært.`,
      },
      {
        title: 'Måle utgangsmotstand',
        body: String.raw`Mål $V_o$ uten last og $V_L$ med kjent last, $r_o=R_L(V_o-V_L)/V_L$. Koble lasten gjennom en kondensator, så arbeidspunktet på utgangen ikke flyttes. $r_o$ er stor, gjerne ti kΩ eller mer, så målelasten må være like stor, og probens motstand må tas med. Still først utgangen midt i området: med så stor forsterkning driver selv liten offset den i metning.`,
      },
      {
        title: 'Som opamp i krets B',
        body: String.raw`Idealkravene er stor $A$, høy $R_i$ og lav $R_o$. Krets A oppfyller bare det første, og bare uten last. Setter man inn $R_1$ og $R_2$, belaster de utgangen, og $A$ faller.`,
      },
      {
        title: 'Forsterkningen i krets B',
        body: String.raw`$\frac{v_2}{v_1}=-\frac{R_2}{R_1+\frac{R_1+R_2}{A}}$. Er sløyfeforsterkningen $AR_1/(R_1+R_2)$ stor, blir det ca. $-R_2/R_1$. Den effektive $A$ må regnes med lasten. Offset og forvrengning inne i forsterkeren dempes på samme måte.`,
      },
      {
        title: 'Råd til designet',
        body: String.raw`Velg $R_1$ og $R_2$ så store at de ikke laster ned utgangen, men ikke så store at basestrømmene gir stor offset og $r_i$ betyr noe. Best er å legge til en buffer. Da er oppgaven løst for utgangen, men inngangsstrømmen består.`,
      },
    ],
    board: [
      String.raw`Krets A med strømmer og fortegn, og markering av $v_C^+$`,
      String.raw`Oppsett for inngangsmotstand med $R'$, $V_s$ og $V_i$`,
      String.raw`Oppsett for utgangsmotstand med $R_L$, kondensator, $V_o$ og $V_L$`,
      String.raw`Krets B, med $R_o$ og $R_i$ tegnet i modellen av opampen`,
      String.raw`Skisse av $v_2/v_1$ mot $A$: nærmer seg $-R_2/R_1$`,
    ],
    formulas: [
      { name: 'Transkonduktans', tex: String.raw`g_m=\frac{I_C}{V_T},\qquad I_C=\frac{I_0}{2}` },
      { name: 'Åpen sløyfe uten last', tex: String.raw`A\approx g_m\left(r_{o2}\parallel r_{o4}\right)` },
      { name: 'Inngangsmotstand, differensielt', tex: String.raw`r_i\approx 2r_\pi=\frac{2\beta V_T}{I_C}`, extra: true },
      { name: 'Måling av inngangsmotstand', tex: String.raw`r_i=\frac{V_i}{V_s-V_i}\,R'` },
      { name: 'Måling av utgangsmotstand', tex: String.raw`r_o=\frac{V_o-V_L}{V_L}\,R_L` },
      { name: 'Lukket sløyfe', tex: String.raw`\frac{v_2}{v_1}=-\frac{R_2}{R_1+\frac{R_1+R_2}{A}}` },
      { name: 'Effektiv A med last', tex: String.raw`A'=A\,\frac{R_L}{R_L+r_o}`, extra: true },
    ],
    pitfalls: [
      String.raw`Å bruke tiden på småsignalskjema eller uttrykk for $r_i$ og $r_o$ i krets A. Det er målemetoden som etterspørres. Kjenn likevel den generelle framgangsmåten med testkilde.`,
      String.raw`Å si at inngangsmotstanden er uendelig, som for MOSFET. Basestrømmen er ikke null.`,
      String.raw`Å bruke seriekondensator på inngangen når basestrømmen mangler en annen vei. Da har basen ingen likestrømsvei.`,
      String.raw`Å glemme at tilbakekoblingen selv er en last for utgangen.`,
      String.raw`Å regne med $A$ fra en måling uten last når den er belastet.`,
      String.raw`Å si at negativ tilbakekobling fjerner offset. Den demper den.`,
    ],
    questions: [
      {
        id: 'hvorfor-bjt',
        q: String.raw`Hvorfor kan krets A gi større forsterkning enn samme krets med MOSFET-er?`,
        a: String.raw`Ved samme strøm er $g_m=I_C/V_T$ større enn $2I_D/V_{ov}$. Og småsignalmotstanden mellom kollektor og emitter er enda høyere enn mellom drain og source. Det siste er hovedgrunnen med aktiv last. Med motstandslast er det $g_m$ som avgjør: ca. 86 mot 17 i Øving 11.`,
      },
      {
        id: 'ri-endelig',
        q: String.raw`Hvorfor er inngangsmotstanden i krets A endelig, når den er nesten uendelig med MOSFET-er?`,
        a: String.raw`Basen trenger strøm for å drive kollektorstrømmen, og hver inngang ser $r_\pi$. Differensielt er det $2r_\pi$. En gate er isolert og trekker ikke likestrøm.`,
      },
      {
        id: 'maal-ri',
        q: String.raw`Hvordan måler du inngangsmotstanden til krets A?`,
        a: String.raw`Sett en kjent motstand $R'$ i serie, mål amplitudene før og etter, og bruk spenningsdeling. Velg $R'$ av samme størrelse som forventet $r_i$, signaljord den andre inngangen, og hold amplituden liten. Basestrømmen i $R'$ gir offset, så balanser med like stor likestrømsmotstand på den andre inngangen.`,
      },
      {
        id: 'maal-ro',
        q: String.raw`Hvordan måler du utgangsmotstanden til krets A, og hva må du passe på?`,
        a: String.raw`Mål uten last og med kjent last, og bruk $r_o=R_L(V_o-V_L)/V_L$. Lasten bør være like stor som forventet $r_o$ og kobles gjennom en kondensator, så arbeidspunktet ikke endres. Proben belaster også.`,
      },
      {
        id: 'lukket-sloyfe',
        q: String.raw`Hva blir forsterkningen i krets B når $A$ er liten?`,
        a: String.raw`Formelen gir $-R_2/(R_1+(R_1+R_2)/A)$, altså lavere enn $-R_2/R_1$. I Øving 12 ga MOSFET-utgaven ca. $-2$ i stedet for $-10$, fordi den effektive $A$ var ca. 3,5 med lasten påkoblet.`,
      },
      {
        id: 'hvorfor-belaster',
        q: String.raw`Hvorfor belaster $R_2$ i krets B utgangen på krets A?`,
        a: String.raw`Utgangen ser $R_2$ i serie med $R_1\parallel r_i$. Er $r_o$ stor, blir dette en spenningsdeler med $r_o$. $A$ blir redusert, og arbeidspunktet kan flytte seg.`,
      },
      {
        id: 'offset-sloyfe',
        q: String.raw`Hva gjør tilbakekoblingen i krets B med offset og forvrengning?`,
        a: String.raw`Feil som lages inne i forsterkeren, dempes med omtrent $1+T$, der $T=AR_1/(R_1+R_2)$. Feil som kommer inn på inngangen, for eksempel basestrøm i motstandene, dempes ikke på samme måte.`,
      },
      {
        id: 'utsving',
        q: String.raw`Hvor langt ned kan utgangen på krets A gå når inngangene ligger på 0 V?`,
        a: String.raw`Ikke lenger enn at den nedre transistoren holder seg i aktivt område. Med inngangene på 0 V er emitteren på ca. $-0{,}7$ V, og kollektoren kan gå til ca. $-0{,}5$ V. Oppover er grensen $V^+-V_{CE,sat}$.`,
      },
      {
        id: 'forbedre-b',
        q: String.raw`Hvordan kan du gjøre krets A bedre egnet som opamp?`,
        a: String.raw`Legg en buffer på utgangen, så lasten ikke ser $r_o$. Bruk MOSFET på inngangen om basestrømmen er et problem, eller et forsterkertrinn til for mer $A$. Da bør man også passe på stabiliteten.`,
      },
      {
        id: 'generell-ri-ro',
        q: String.raw`Hvordan finner du inngangs- og utgangsmotstanden til en forsterker ved regning?`,
        a: String.raw`Tegn småsignalskjemaet. $r_i$: testspenning $v_x$ på inngangen, finn $i_x$, ta forholdet. $r_o$: nullstill signalkilden, fjern lasten, sett $v_x$ på utgangen. De styrte kildene blir stående i begge tilfellene.`,
      },
    ],
    chapters: ['differensial', 'opamp', 'smasignal'],
    videos: ['t4-1', 't4-3', 't4-4', 't5-1', 't5-2', 't5-3'],
  },
  {
    id: '21',
    title: 'Forsterkermodellen med Ri, Ro og f(v1)',
    area: 'transistor',
    prompt: String.raw`Hva er dette en modell av? Forklar hva hvert element gjør og hva det betyr for bruken.`,
    figureText: String.raw`Et totport. Til venstre er inngangen med spenningen $v_1$ over motstanden $R_i$. Til høyre er en spenningsstyrt spenningskilde $f(v_1)$ i serie med $R_o$ til utgangen $v_2$. Inngang og utgang er ellers skilt, uten kobling i modellen.`,
    given: String.raw`Modell av en spenningsforsterker. En kilde $v_s$ med indre motstand $R_s$ kobles til inngangen, og en last $R_L$ til utgangen. I lineært område er $f(v_1)=Av_1$.`,
    short: String.raw`En modell av en spenningsforsterker: $R_i$ er inngangsmotstanden, $f(v_1)$ er den styrte kilden og $R_o$ er utgangsmotstanden. Sammen forteller de hvor mye av signalet som går tapt mot kilde og last.`,
    outline: [
      {
        title: 'Hva modellen er',
        body: String.raw`En forsterker sett utenfra. Den beskriver hva som skjer på klemmene, ikke hva som er inni. Den kan være en transistorforsterker, en opamp eller en kjede av trinn.`,
      },
      {
        title: 'Ri',
        body: String.raw`Motstanden signalkilden ser. Med kildemotstand $R_s$ blir $v_1=v_s\frac{R_i}{R_s+R_i}$. Høy $R_i$ gir lite tap. Finnes analytisk med testspenning på inngangen, og måles med seriemotstand $R'$.`,
      },
      {
        title: 'f(v1)',
        body: String.raw`En styrt spenningskilde: spenningen avhenger av $v_1$. I lineært område er $f(v_1)=Av_1$. Utenfor flater kurven ut mot forsyningene, altså klipper. Funksjonen kan også ha offset $V_0$ og krumming, som gir forvrengning.`,
      },
      {
        title: 'Ro',
        body: String.raw`Thévenin-motstanden utgangen ser ut som. Med last $R_L$ blir $v_2=f(v_1)\frac{R_L}{R_o+R_L}$. Lav $R_o$ gir lite tap. Måles ved å sammenligne utgangen med og uten last.`,
      },
      {
        title: 'Hele kjeden',
        body: String.raw`Sett sammen: $\frac{v_2}{v_s}=\frac{R_i}{R_s+R_i}\,A\,\frac{R_L}{R_o+R_L}$. Derfor kan to gode forsterkere gi mindre enn produktet av forsterkningene når de kobles sammen.`,
      },
      {
        title: 'Eksempler',
        body: String.raw`Enkel fellesemitter: $R_i=R_B\parallel r_\pi$, $R_o=R_C$, $A=-\beta R_C/r_\pi$. Emitterfølger: høy $R_i$, lav $R_o$, $A\approx 1$. Opamp: $R_i$ veldig stor, $R_o$ liten, $A$ veldig stor.`,
      },
      {
        title: 'Hva modellen ikke sier',
        body: String.raw`Frekvensgangen og tidsforsinkelsen mangler. Modellen er enveis, altså påvirker ikke lasten inngangen. For en emitterfølger er det ikke helt riktig, for $r_i$ avhenger av lasten. Og den gjelder bare så lenge arbeidspunktet er som antatt.`,
      },
    ],
    board: [
      String.raw`Modellen med kilde $R_s$ på venstre side og $R_L$ på høyre side`,
      String.raw`Spenningsdelingene på inngang og utgang`,
      String.raw`Kurven $f(v_1)$: lineær midt, flat på endene`,
      String.raw`Tabell: modellverdier for fellesemitter, emitterfølger og opamp`,
      String.raw`Måleoppsett for $R_i$ og $R_o$`,
    ],
    formulas: [
      { name: 'Utgangsspenning', tex: String.raw`v_2=f(v_1)\frac{R_L}{R_o+R_L}` },
      { name: 'Lineært område', tex: String.raw`f(v_1)=A\,v_1` },
      { name: 'Fra kilde til last', tex: String.raw`\frac{v_2}{v_s}=\frac{R_i}{R_s+R_i}\cdot A\cdot\frac{R_L}{R_o+R_L}` },
      { name: 'Måling av Ri', tex: String.raw`R_i=\frac{V_i}{V_s-V_i}\,R'` },
      { name: 'Måling av Ro', tex: String.raw`R_o=\frac{V_o-V_L}{V_L}\,R_L` },
      { name: 'Ideell spenningsforsterker', tex: String.raw`R_i\to\infty,\qquad R_o\to 0` },
    ],
    pitfalls: [
      String.raw`Å si at $f(v_1)$ er en konstant. Det er en funksjon av $v_1$ og kan være ulineær.`,
      String.raw`Å glemme at $A$ er uten last. Med last må man multiplisere med spenningsdelingen.`,
      String.raw`Å si at $v_1$ er kildens spenning. Den er det som er igjen etter $R_s$ og $R_i$.`,
      String.raw`Å tro at modellen gjelder ved alle frekvenser og alle utslag.`,
    ],
    questions: [
      {
        id: 'ideell',
        q: String.raw`Hva er $R_i$ og $R_o$ i en ideell spenningsforsterker, og hvorfor?`,
        a: String.raw`$R_i=\infty$ og $R_o=0$. Da ser kilden ingen last, og lasten får hele spenningen. Forsterkeren oppfører seg likt uansett $R_s$ og $R_L$.`,
      },
      {
        id: 'ri-lav',
        q: String.raw`Hva skjer med signalet fra kilde til utgang om $R_i$ er lav i forhold til $R_s$?`,
        a: String.raw`Da går en del av kildespenningen tapt over $R_s$, og $v_1$ blir mindre enn $v_s$. Forsterkningen fra kilde til utgang blir mindre, selv om $A$ er den samme. Løsningen er høyere $R_i$, for eksempel med en emitterfølger foran.`,
      },
      {
        id: 'ro-hoy',
        q: String.raw`Hva skjer med utgangsspenningen om $R_o$ er høy og lasten $R_L$ er lav?`,
        a: String.raw`Da deles spenningen mellom $R_o$ og $R_L$, og mindre kommer ut. Er $R_L=R_o$, er utgangen halvert. En buffer med lav $R_o$ på utgangen løser det.`,
      },
      {
        id: 'f-ulineaer',
        q: String.raw`Hvordan ser $f(v_1)$ ut for en virkelig forsterker?`,
        a: String.raw`Den er nesten rett nær $v_1=0$, krummer når utslaget øker og flater ut når utgangen nærmer seg forsyningene. Den kan også være forskjøvet, altså ha offset. Helningen i arbeidspunktet er $A$.`,
      },
      {
        id: 'maal-modellen',
        q: String.raw`Hvordan ville du funnet $A$, $R_i$ og $R_o$ ved måling?`,
        a: String.raw`$A$: legg på en liten sinus og mål ut og inn uten last, $A=V_2/V_1$.

$R_i$: sett en kjent motstand $R'$ i serie med inngangen. Mål $V_s$ før og $V_i$ etter den, $R_i=R'\,V_i/(V_s-V_i)$.

$R_o$: mål utgangen uten last, $V_o$, og med kjent last $R_L$, $V_L$. Da er $R_o=R_L(V_o-V_L)/V_L$.

Hold signalet så lite at forsterkeren er lineær.`,
      },
      {
        id: 'kaskade',
        q: String.raw`Hva blir den samlede forsterkningen når du kobler to slike forsterkere etter hverandre?`,
        a: String.raw`$R_i$ i trinn 2 er last for trinn 1. Derfor er den samlede forsterkningen $A_1A_2\frac{R_{i2}}{R_{o1}+R_{i2}}$ og mindre enn $A_1A_2$. En buffer mellom gjør tapet lite.`,
      },
      {
        id: 'kobling-opamp',
        q: String.raw`Hvordan passer en opamp inn i modellen?`,
        a: String.raw`$v_1=v^+-v^-$, $f(v_1)=Av_1$ begrenset til forsyningene, $R_i$ svært stor og $R_o$ lav. I D6 bruker man akkurat denne modellen. Med negativ tilbakekobling blir avvikene dempet.`,
      },
      {
        id: 'frekvensavhengig',
        q: String.raw`Hvorfor er modellen ikke gyldig ved høye frekvenser?`,
        a: String.raw`Kapasitansene i transistorene er ikke med, så $A$ ville vært $A(s)$, og $R_i$, $R_o$ ville vært impedanser. Koblingskondensatorer gir dessuten nedre knekkfrekvens. Modellen gjelder i passbåndet.`,
      },
      {
        id: 'effekt',
        q: String.raw`Får lasten størst effekt når den får størst spenning?`,
        a: String.raw`Nei. Størst spenning fås når $R_L\gg R_o$. Størst effekt med fast kilde fås når $R_L=R_o$, men da er halve spenningen borte. I forsterkere vil man vanligvis ha spenningstilpasning.`,
      },
      {
        id: 'enveis',
        q: String.raw`Modellen har ingen kobling fra utgangen tilbake til inngangen. Når stemmer ikke det?`,
        a: String.raw`Når utgangen virker tilbake på inngangen, for eksempel via kapasitans eller ved emitterfølgeren, der $r_i$ avhenger av lasten. Da må man ta med lasten når man finner $R_i$, og kilden når man finner $R_o$.`,
      },
    ],
    chapters: ['smasignal', 'forsterkere', 'opamp'],
    videos: ['t1-1', 't2-7', 't3-1', 't3-2', 't4-2', 't4-3'],
  },
]

import type { Chapter } from '../types'

const md = String.raw

export const systemChapters: Chapter[] = [
  {
    id: 'laplace',
    title: 'Laplace og systemfunksjonen',
    area: 'system',
    summary: 'Gå fra kretsskjema til systemfunksjon, og bruk den til å finne sprangresponsen.',
    sources: ['Nilsson & Riedel 12.1–12.8 og 13.1–13.4', 'Øving 13', 'Videomodul KS1'],
    sections: [
      {
        id: 'transform',
        title: 'Fra differensialligning til algebra',
        body: md`Laplace-transformen beskriver et tidsforløp med den komplekse variabelen $s=\sigma+j\omega$. For et kausalt signal bruker vi integralet fra $0^-$, slik at en eventuell impuls ved null inkluderes.
$$F(s)=\mathcal L\{f(t)\}=\int_{0^-}^{\infty}f(t)e^{-st}\,dt,\qquad \mathcal L\{f'(t)\}=sF(s)-f(0^-).$$

Når systemet starter i ro, svarer derivasjon til multiplikasjon med $s$. En lineær differensialligning med konstante koeffisienter blir dermed en algebraisk ligning i $s$. Tilstanden rett før inngangen påtrykkes, kommer inn gjennom initialleddene. Systemfunksjonen beskriver responsen med null initialbetingelser.`,
      },
      {
        id: 'impedanser',
        title: 'Impedanser og spenningsdeling',
        body: md`For spolen gir $v_L=L\,di_L/dt$ uttrykket $V_L=sLI_L-Li_L(0^-)$. For kondensatoren gir $i_C=C\,dv_C/dt$ uttrykket $I_C=sCV_C-Cv_C(0^-)$. Fra hvile får vi dermed impedansene
$$Z_R=R,\qquad Z_L=sL,\qquad Z_C=\frac1{sC}.$$

Bruk Kirchhoffs lover som i en resistiv krets. I serie summeres impedansene. I parallell summeres admittansene $Y=1/Z$. For en ubelastet utgang i en spenningsdeler får vi
$$H(s)=\frac{V_2(s)}{V_1(s)}=\frac{Z_{\mathrm{ut}}}{Z_{\mathrm{serie}}+Z_{\mathrm{ut}}}.$$

Les først hvilke komponenter utgangspilen faktisk spenner over. Bruk knutepunktanalyse når kretsen har flere greiner eller tilbakekobling.`,
      },
      {
        id: 'invers',
        title: 'Sprang, delbrøker og invers Laplace',
        body: md`Et enhetssprang $u(t)$ har transform $1/s$. Gang derfor $H(s)$ med $1/s$ og kall resultatet $G(s)$. Faktoriser nevneren for å finne hvilke delbrøker du trenger. Et enkelt ledd $A/(s-p)$ gir $Au(t)e^{pt}$. En dobbeltpol kan også gi et ledd $B/(s-p)^2$, som blir $Bu(t)te^{pt}$.

For et komplekskonjugert par kan du samle de to delbrøkene over en reell nevner. Fullfør kvadratet og splitt telleren i et ledd proporsjonalt med $s+\alpha$ og et konstantledd.
$$\mathcal L\{u(t)e^{-\alpha t}\cos(\beta t)\}=\frac{s+\alpha}{(s+\alpha)^2+\beta^2},\qquad \mathcal L\{u(t)e^{-\alpha t}\sin(\beta t)\}=\frac{\beta}{(s+\alpha)^2+\beta^2}.$$

En ukansellert enkel pol ved $s=0$ i $G(s)$ gir et konstant nivå etter spranget. Se etter kanselleringer før du begynner med delbrøker.`,
      },
      {
        id: 'grenseverdier',
        title: 'Start- og sluttverdi',
        body: md`For et ordinært kausalt signal med endelig høyregrense gir startverditeoremet $g(0^+)=\lim_{s\to\infty}sG(s)$. Sluttverditeoremet gir $g(\infty)=\lim_{s\to0}sG(s)$ når alle polene i det reduserte $sG(s)$ ligger strengt i venstre halvplan. For et enhetssprang blir dermed startverdien høyfrekvensgrensen til $H$, og sluttverdien blir $H(0)$ for et stabilt system.

Kontroller med kretsen. Ved et endelig spenningssprang fra hvile starter kondensatoren med null spenning og spolen med null strøm. Da kan de erstattes med henholdsvis kortslutning og brudd akkurat ved $0^+$. Ved stabil likestrøm er kondensatoren åpen og spolen kortsluttet. Ved lagret energi før spranget bruker du den faktiske initialspenningen og initialstrømmen.`,
      },
      {
        id: 'orden-en',
        title: 'Førsteordens RC-krets',
        body: md`I en serie-RC-krets gir spenningsdeling ut over $C$ et lavpass og ut over $R$ et høypass. Tidskonstanten er $\tau=RC$ og felles pol er $-1/\tau$.
$$H_{\mathrm{LP}}(s)=\frac{1/\tau}{s+1/\tau},\qquad H_{\mathrm{HP}}(s)=\frac{s}{s+1/\tau}=1-H_{\mathrm{LP}}(s).$$

Ved delbrøker får lavpasset $G_{\mathrm{LP}}=1/s-1/(s+1/\tau)$. Dermed bygger $g_{\mathrm{LP}}(t)=u(t)(1-e^{-t/\tau})$ seg opp mot én. For høypass kanselleres $s$ i telleren mot sprangets $1/s$. Da hopper $g_{\mathrm{HP}}(t)=u(t)e^{-t/\tau}$ til én og avtar mot null. Etter én tidskonstant har det avtagende leddet falt til $1/e$ av startverdien.`,
      },
      {
        id: 'gjensidig-induktans',
        title: 'Gjensidig induktans',
        body: md`Nilsson & Riedel 6.4 står på lista, men har ingen øving, video i Canvas eller samtaletema i 2026. Kjenn prinsippet. To spoler som deler magnetfelt, induserer spenning i hverandre:
$$v_1=L_1\frac{di_1}{dt}\pm M\frac{di_2}{dt},\qquad v_2=L_2\frac{di_2}{dt}\pm M\frac{di_1}{dt}.$$

Fortegnet følger prikkregelen: går strømmen inn i prikken på den ene spolen, er den induserte spenningen positiv ved prikken på den andre.`,
      },
    ],
  },
  {
    id: 'orden2',
    title: 'Andreordens systemer og demping',
    area: 'system',
    summary: 'Bruk normalformen til å lese av demping, poler og typiske sprangresponser.',
    sources: ['Notat: Sprangrespons til 2. ordens lineære system', 'Nilsson & Riedel 13.1–13.4', 'Øving 13–14', 'Videomodul KS2'],
    sections: [
      {
        id: 'normalform',
        title: 'Normalform fra serie-RLC',
        body: md`Seriestrømmen er inngangsspenningen delt på $R+sL+1/(sC)$. Normaliser ved å gange teller og nevner med $s/L$. Den felles nevneren for spenningsutgangene i tema 5–8 er
$$D(s)=s^2+\frac RL s+\frac1{LC}=s^2+2\zeta\omega_0s+\omega_0^2,\qquad \omega_0=\frac1{\sqrt{LC}}.$$

Sammenligning av koeffisientene gir $\alpha=\zeta\omega_0=R/(2L)$ og $\zeta=(R/2)\sqrt{C/L}$. $\omega_0$ er den udempede egenvinkelfrekvensen, og $\zeta$ er dimensjonsløs. Uttaket bestemmer telleren, mens hele strømveien bestemmer nevneren. For de fire uttakene er det ingen pol-nullpunkt-kansellering ved positive $R,L,C$.`,
      },
      {
        id: 'dempingstilfeller',
        title: 'Tre dempingstilfeller',
        body: md`Løs $D(s)=0$. For $\omega_0>0$ og positiv demping får vi
$$p_{1,2}=-\zeta\omega_0\pm\omega_0\sqrt{\zeta^2-1}.$$

- **Underkritisk, $0<\zeta<1$.** Polene er $-\alpha\pm j\beta$, der $\beta=\omega_0\sqrt{1-\zeta^2}$. De naturlige leddene er sinus og cosinus med vinkelfrekvens $\beta$, begge dempet av $e^{-\alpha t}$.
- **Kritisk, $\zeta=1$.** En dobbeltpol ved $-\omega_0$ gir leddene $e^{-\omega_0t}$ og $te^{-\omega_0t}$. Responsen ringer ikke.
- **Overkritisk, $\zeta>1$.** To ulike negative reelle poler gir to avtagende eksponentialledd. Det langsomste leddet dominerer sent hvis det er til stede. Ved fast $\omega_0$ nærmer den langsomme polen seg origo når dempingen øker mye.

Ved $\zeta=0$ ligger polene på imaginæraksen. Den ideelle naturlige svingningen dør da ikke ut.`,
      },
      {
        id: 'sprang',
        title: 'Utled og skisser sprangresponsen',
        body: md`For et andreordens lavpass med enhetsforsterkning ved DC skriver du
$$G_{\mathrm{LP}}(s)=\frac{\omega_0^2}{sD(s)}=\frac1s-\frac{s+2\alpha}{D(s)}.$$

Det første leddet setter sluttverdien. Skriv den andre telleren som $(s+\alpha)+\alpha$ og bruk tabell når $D(s)=(s+\alpha)^2+\beta^2$. For underkritisk demping får du
$$g_{\mathrm{LP}}(t)=u(t)\left[1-e^{-\alpha t}\left(\cos(\beta t)+\frac{\alpha}{\beta}\sin(\beta t)\right)\right].$$

Den samme parentesen kan skrives $(\omega_0/\beta)\cos(\beta t-\varphi)$ med $\varphi=\arcsin\zeta$. For kritisk demping gir dobbeltpolen $g_{\mathrm{LP}}(t)=u(t)[1-(1+\omega_0t)e^{-\omega_0t}]$. For overkritisk demping bruker du to reelle delbrøker. I begge de siste tilfellene går dette lavpasset monotont mot én. På tavla holder det å vise delingen, nevne riktig type tidsledd og skissere start, slutt og eventuell ringing.`,
      },
      {
        id: 'motstand',
        title: 'Hva gjør motstanden?',
        body: md`I serie-RLC gir større $R$ større $\alpha=R/(2L)$. Ved samme strøm blir tapet $i^2R$ større. Kritisk demping inntreffer ved $R=2\sqrt{L/C}$.

Med $R$ i serie foran $L$ og $C$ i parallell gir admittansen $1/(sL)+sC$ systemfunksjonen
$$H(s)=\frac1{1+R(1/(sL)+sC)}=\frac{s/(RC)}{s^2+s/(RC)+1/(LC)}.$$

Her er $\alpha=1/(2RC)$ og $\zeta=(1/(2R))\sqrt{L/C}$. Nullstill den ideelle spenningskilden for å se hvorfor. Da ligger $R$ parallelt med $L,C$, og energitapet ved samme spenning er $v^2/R$. Større $R$ gir mindre demping, smalere båndpass og større $Q=R\sqrt{C/L}$. Ved fast $L,C$ følger det komplekse polparet en sirkel med radius $\omega_0$ i begge topologiene.`,
      },
      {
        id: 'sammenligning',
        title: 'Fire utganger med samme nevner',
        body: md`Tabellen gjelder det ubelastede serie-RLC-nettet, med positiv $R$ og enhetssprang fra hvile. Alle radene har nevner $D(s)$.

| Filter | Utgang | Teller | Endelige nullpunkter | $g(0^+)$ | $g(\infty)$ |
| --- | --- | --- | --- | --- | --- |
| Lavpass (LP) | $C$ | $\omega_0^2$ | Ingen | 0 | 1 |
| Båndpass (BP) | $R$ | $2\alpha s$ | $0$ | 0 | 0 |
| Båndstopp (BS) | $L+C$ | $s^2+\omega_0^2$ | $\pm j\omega_0$ | 1 | 1 |
| Høypass (HP) | $L$ | $s^2$ | $0$ (dobbelt) | 1 | 0 |

For båndpasset gir $G(s)=2\alpha/D(s)$ en dempet sinus ved underkritisk demping. Kirchhoffs spenningslov gir $H_{\mathrm{BS}}=1-H_{\mathrm{BP}}$, så $g_{\mathrm{BS}}=u-g_{\mathrm{BP}}$. For høypass gir $G(s)=s/D(s)$ et hopp og deretter et avtagende forløp. Siden $G(0)=0$, må høypassets positive og negative sprangarealer oppheve hverandre.`,
      },
    ],
  },
  {
    id: 'poler',
    title: 'Poler, nullpunkter og frekvensrespons',
    area: 'system',
    summary: 'Les tidsforløp og filteregenskaper fra kretsen, faktorene i systemfunksjonen og Bode-diagrammet.',
    sources: ['Understanding Poles and Zeros (MIT)', 'Nilsson & Riedel 12.8 og 13.4', 'Øving 14', 'Videomodul KS2'],
    sections: [
      {
        id: 'faktorer',
        title: 'Faktorer og stabilitet',
        body: md`Forkort felles faktorer før du leser av overføringsfunksjonen. Røttene i den reduserte telleren er nullpunkter $z_i$, og røttene i den reduserte nevneren er poler $p_k$:
$$H(s)=K\frac{\prod_i(s-z_i)}{\prod_k(s-p_k)}.$$

Et kausalt system er stabilt når alle polene ligger i venstre halvplan. Da dør egensvingningene ut, og en begrenset inngang gir en begrenset utgang. En pol med positiv realdel gir et voksende tidsledd. En enkel pol på imaginæraksen gir en svingning som aldri dør ut. Passive kretser med motstand er stabile.`,
      },
      {
        id: 'tidsrespons',
        title: 'Hva polene og nullpunktene gjør i tid',
        body: md`Fra en enkel pol $p=\sigma+j\omega_p$ får du et tidsledd med faktor $e^{\sigma t}$ og svingefrekvens $\lvert\omega_p\rvert$. For systemer med reelle koeffisienter gir det konjugerte paret en reell kombinasjon av sinus og cosinus. Avstanden til imaginæraksen bestemmer hvor raskt en stabil svingning avtar.

Telleren påvirker hvor mye hver svingemåte bidrar, gjennom koeffisientene i delbrøkoppspaltingen. Del deretter på $s$ for å studere spranget. Et nullpunkt i origo kan kansellere sprangets $1/s$ og fjerne konstantleddet. Ved like teller- og nevnergrader gir forholdet mellom ledende koeffisienter et direkteledd, som gir et hopp ved sprang og en deltaimpuls ved impulsinngang.`,
      },
      {
        id: 'geometri',
        title: 'Frekvensrespons fra avstander og vinkler',
        body: md`For et stabilt system gir $H(j\omega)$ den komplekse forsterkningen av en sinus etter at transienten har dødd ut. Hver faktor $j\omega-z_i$ er en vektor fra nullpunktet til evalueringspunktet på imaginæraksen. Det samme gjelder polfaktorene.
$$\lvert H(j\omega)\rvert=\lvert K\rvert\frac{\prod_i\lvert j\omega-z_i\rvert}{\prod_k\lvert j\omega-p_k\rvert}.$$

Fasen er vinkelen til $K$ pluss summen av nullpunktvektorenes vinkler, minus summen av polvektorenes vinkler. Et nullpunkt på imaginæraksen gir null respons ved akkurat den frekvensen. En nær pol trekker ofte amplituden opp, men toppens plassering følger hele avstandsforholdet. For $H=Ks/D(s)$ får du topp ved $\omega_0=\sqrt{\alpha^2+\beta^2}$, mens ringingen skjer ved $\beta$.`,
      },
      {
        id: 'bode',
        title: 'Amplitude, dB og Bode',
        body: md`Et Bode-diagram viser amplitude i dB og fase som funksjon av frekvens på logaritmisk akse. Bruk $20\log_{10}\lvert H(j\omega)\rvert$. Ved like referanseimpedanser er dette også $10\log_{10}$ av effektforholdet. Et nivå på $-3\,\mathrm{dB}$ relativt til toppen betyr omtrent $1/\sqrt2$ av toppamplituden.

Et nullpunkt i origo bidrar med $+20\,\mathrm{dB/dekade}$. En pol i origo gir $-20\,\mathrm{dB/dekade}$. En reell pol utenfor origo bidrar asymptotisk med $-20\,\mathrm{dB/dekade}$ over knekkfrekvensen. På samme måte bidrar et komplekst polpar med $-40\,\mathrm{dB/dekade}$ langt over parets egenfrekvens. Bode-asymptotene gir ytterhelningene. Bruk den faktiske amplituden for topp, null og grensefrekvenser.

For normalisert lavpass er den inverse kvadrerte amplituden $1+(4\zeta^2-2)x^2+x^4$, der $x=\omega/\omega_0$. Minimer uttrykket for å finne en eventuell resonanstopp. Ved $0<\zeta<1/\sqrt2$ ligger toppen ved $\omega_0\sqrt{1-2\zeta^2}$. Ved $\zeta=1/\sqrt2$ forsvinner $x^2$-leddet, som gir maksimalt flat Butterworth-respons ved DC.`,
      },
      {
        id: 'filter-fra-krets',
        title: 'Les filtertypen fra kretsen',
        body: md`Start med $\omega\to0$ og $\omega\to\infty$. Spolen blir henholdsvis kortslutning og stor impedans. Kondensatoren går fra stor impedans til kortslutning. Finn hvor signalet havner i hver grense. Kontroller deretter en eventuell resonans eller kansellering mellom grensene.

| Filtertype | Lav frekvens | Høy frekvens | Sjekk mellom grensene |
| --- | --- | --- | --- |
| Lavpass | Slipper gjennom | Demper | Se etter eventuell resonanstopp |
| Høypass | Demper | Slipper gjennom | Tell nullpunkter i origo for å finne lavfrekvenshelningen |
| Båndpass | Demper | Demper | Se etter topp mellom grensene |
| Båndstopp | Slipper gjennom | Slipper gjennom | Vis hvorfor komponentbidragene kansellerer i et område eller ved en frekvens |

I serie-RLC kansellerer $Z_L+Z_C$ ved $\omega_0$. Over $R$ gir det topp, mens over $L+C$ gir det null. De to grenser alene kan si lite om formen i midten, og en krets kan også ha ulik forsterkning i begge yttergrensene uten et stoppbånd.`,
      },
    ],
  },
  {
    id: 'impuls',
    title: 'Impulsrespons, sprangrespons og LTI-systemer',
    area: 'system',
    summary: 'Bruk impulsresponsen til å koble tidsrespons, systemfunksjon og respons på en vilkårlig inngang.',
    sources: ['Notat om lineære systemer', 'Oversikt over begreper i ESDA', 'Nilsson & Riedel 12.2–12.5 og 13.4', 'Øving 14', 'Videomodul KS1–KS2'],
    sections: [
      {
        id: 'lti',
        title: 'Linearitet og tidsinvarians',
        body: md`For et lineært system summeres og skaleres responser på samme måte som inngangene. Tidsinvarians betyr at en forsinkelse av inngangen gir den samme forsinkelsen av utgangen. Vi bruker systemet fra hvile, slik at responsen kommer fra inngangen. Et kausalt system reagerer først når inngangen kommer.

En ideell enhetsimpuls $\delta(t)$ har areal én og virker ved $t=0$. Du kan tenke på den som grensen av en puls som blir smalere mens arealet holdes fast. Utgangen for denne inngangen er impulsresponsen $h(t)$.`,
      },
      {
        id: 'sammenheng',
        title: 'Fra impuls til sprang og tilbake',
        body: md`Enhetsspranget er integralet av enhetsimpulsen. For et LTI-system kan responsen på spranget derfor finnes ved å integrere impulsresponsen. Omvendt gir derivasjon av sprangresponsen impulsresponsen, med eventuelle hopp regnet som impulser.
$$g(t)=\int_{-\infty}^{t} h(\tau)\,d\tau,\qquad h(t)=\frac{dg(t)}{dt}.$$

Siden $\mathcal L\{\delta(t)\}=1$ og $\mathcal L\{u(t)\}=1/s$, følger også
$$\mathcal L\{h(t)\}=H(s),\qquad G(s)=\frac{H(s)}s,\qquad H(s)=sG(s).$$

Hvis systemet er stabilt, er samlet fortegnet areal under $h$, inklusive impulser, lik $H(0)$. Dette er også det endelige nivået i $g$.`,
      },
      {
        id: 'direkteledd',
        title: 'Direkteledd og deltaimpuls',
        body: md`For en rasjonal systemfunksjon med tellergrad høyst lik nevnergraden kan du skrive $H(s)=d+H_{\mathrm{sp}}(s)$, der $d=\lim_{s\to\infty}H(s)$ og $H_{\mathrm{sp}}$ har lavere tellergrad enn nevnergrad. Da blir
$$h(t)=d\delta(t)+\mathcal L^{-1}\{H_{\mathrm{sp}}(s)\}.$$

Det samme sees ved å derivere $g(t)=u(t)f(t)$, der $f$ er glatt fra høyre. Da er $h(t)=f(0^+)\delta(t)+u(t)f'(t)$. Deltaens vekt kommer fra hoppet i $g$. Deriverer du bare for $t>0$, får du bare den ordinære delen.

I et RC-høypass er $g(t)=u(t)e^{-t/\tau}$. Derfor er $h(t)=\delta(t)-u(t)e^{-t/\tau}/\tau$. Deltaimpulsen har areal én, og den negative halen har areal minus én, i samsvar med at høypasset sperrer DC.`,
      },
      {
        id: 'konvolusjon',
        title: 'Fra impulsrespons til vilkårlig respons',
        body: md`Dekomponer inngangen som en sum av vektede og forskjøvede impulser, uttrykt som et integral. Tidsinvarians gir responsen $h(t-\tau)$ fra en impuls ved $\tau$, og linearitet gir integralet av de vektede responsene.
$$y(t)=(x*h)(t)=\int_{-\infty}^{\infty}x(\tau)h(t-\tau)\,d\tau,\qquad Y(s)=X(s)H(s).$$

For et stabilt system gir Fourier-transform av $h$ frekvensresponsen $H(j\omega)$. Hvis $h(t)=\delta(t)$, får du $H(j\omega)=1$ ved alle frekvenser og $y(t)=x(t)$.`,
      },
    ],
  },
]

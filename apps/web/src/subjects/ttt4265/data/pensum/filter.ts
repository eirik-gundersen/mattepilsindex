import type { Chapter } from '../types'

export const filterChapters: Chapter[] = [
  {
    id: 'signaler',
    title: 'Signaler og lineære systemer',
    area: 'filter',
    summary: 'Bygg opp signaler fra impulser eller harmoniske, og finn responsen i tid eller frekvens.',
    sources: ['Nilsson & Riedel 16.1–16.9 og 17.1–17.8', 'Notat om lineære systemer', 'Øving 15', 'Videomodul F2'],
    sections: [
      {
        id: 'lti',
        title: 'Linearitet og tidsinvarians',
        body: String.raw`La $\mathcal H$ betegne systemet. Linearitet betyr at $\mathcal H\{ax_1+bx_2\}=a\mathcal H\{x_1\}+b\mathcal H\{x_2\}$. Tidsinvarians betyr at en forskyvning på $\tau$ av inngangen gir samme forskyvning av utgangen. For en krets tar vi her responsen fra null initialtilstand.

Komplekse eksponentialer er egenfunksjoner til LTI-systemer. En sinus i stasjonær tilstand beholder derfor frekvensen, men kan få annen amplitude og fase. Et RLC-filter med konstante komponentverdier er et eksempel.`,
      },
      {
        id: 'impuls',
        title: 'Deltapuls, konvolusjon og kausalitet',
        body: String.raw`Deltapulsen $\delta(t)$ har enhetsareal og null bidrag utenfor $t=0$. Under et integral plukker $\delta(t-\tau)$ ut verdien ved $\tau=t$. Derfor kan vi skrive inngangen som en kontinuerlig sum av vektede impulser.

$$x(t)=\int_{-\infty}^{\infty} x(\tau)\delta(t-\tau)\,d\tau$$

Kall responsen på $\delta(t)$ for $h(t)$. Tidsinvarians gir responsen $h(t-\tau)$ på en forskjøvet impuls, og linearitet lar oss summere alle bidragene.

$$y(t)=(x*h)(t)=\int_{-\infty}^{\infty} x(\tau)h(t-\tau)\,d\tau$$

For å skissere konvolusjonen speiler du $h$ i integrasjonsvariabelen, forskyver den med $t$, multipliserer med $x$ og finner arealet. Et kausalt LTI-system har $h(t)=0$ for $t<0$. Da bidrar bare $\tau\le t$, slik at responsen bestemmes av nåværende og tidligere inngang. Sprangresponsen er $\int_{-\infty}^{t}h(v)\,dv$.`,
      },
      {
        id: 'fourierrekke',
        title: 'Fourierrekke og linjespekter',
        body: String.raw`For et periodisk signal med periode $T$ og grunnfrekvens $f_1=1/T$ bruker vi komplekse eksponentialer. Integrer over én periode etter å ha multiplisert med motsatt rotasjon. Ortogonaliteten gjør at bare koeffisienten for den valgte frekvensen blir igjen.

$$x(t)=\sum_{k\in\mathbb Z}X_ke^{j2\pi kf_1t},\qquad X_k=\frac1T\int_0^T x(t)e^{-j2\pi kf_1t}\,dt$$

DC er $X_0$. Reelle signaler har $X_{-k}=\overline{X_k}$. En cosinus med toppamplitude $A$ og null fase har to linjer med vekt $A/2$ hver. For en pulsrekke med nivå $A$ i første halvperiode og null i andre er $X_0=A/2$. For $k\ne0$ gir integrasjon over den høye halvdelen $X_k=A(1-(-1)^k)/(j2\pi k)$. Dermed står de odde sinusleddene igjen, med toppamplitude $2A/(\pi k)$ for positive $k$.`,
      },
      {
        id: 'fouriertransform',
        title: 'Fouriertransform og dilatasjon',
        body: String.raw`Når vi lar perioden rundt en enkelt puls vokse, blir avstanden $1/T$ mellom harmoniske mindre. Med spektralvektene skrevet som en frekvenstetthet ganger $1/T$ går rekken over i et integral. Med frekvens i Hz bruker vi paret

$$X(f)=\int_{-\infty}^{\infty}x(t)e^{-j2\pi ft}\,dt,\qquad x(t)=\int_{-\infty}^{\infty}X(f)e^{j2\pi ft}\,df.$$

Spekteret $X(f)$ gir amplitude via $\lvert X(f)\rvert$ og fase via $\arg X(f)$. For reelt $x$ er $X(-f)=\overline{X(f)}$. Summer av toner kan representeres ved deltapulser i frekvens også når frekvensene er inkommensurable og summen mangler en felles periode.

En sentrert, rektangulær puls med bredde $T$ og høyde én gir $T\,\mathrm{sinc}(fT)$ ved integrasjon, der $\mathrm{sinc}(v)=\sin(\pi v)/(\pi v)$ og $\mathrm{sinc}(0)=1$. Ved å sette $u=at$ i integralet får vi dilatasjonsregelen $x(at)\leftrightarrow X(f/a)/\lvert a\rvert$ for $a\ne0$. En smalere puls får dermed et bredere spektrum.`,
      },
      {
        id: 'filtrering',
        title: 'Filtrering i frekvensdomenet',
        body: String.raw`Sett konvolusjonen inn i Fourierintegralet og bruk $v=t-\tau$. Den ene integrasjonen gir $X(f)$ og den andre gir $\mathcal F\{h\}(f)$.

$$Y(f)=H(j2\pi f)X(f),\qquad H(j2\pi f)=\mathcal F\{h\}(f)$$

For en stabil, kausal krets kan du bruke $s=j2\pi f$ i systemfunksjonen $H(s)$ fordi imaginæraksen ligger i konvergensområdet. For et periodisk signal gjør du samme operasjon linje for linje. Multipliser størrelsen og adder fasen. I firkantsignaleksemplet beholder et RLC-lavpass med $H(0)=1$ middelverdien, mens det ofte demper harmoniske over knekkfrekvensen. En resonanstopp kan forsterke en linje nær egenfrekvensen.`,
      },
    ],
  },
  {
    id: 'filtre',
    title: 'Ideelle og aktive filter',
    area: 'filter',
    summary: 'Gå fra krav til passbånd og demping via poler til en krets med opamp, motstander og kondensatorer.',
    sources: ['Øving 15', 'D7', 'D8', 'Teknisk notat: Design av en digital støygenerator', 'Videomodul KS3'],
    sections: [
      {
        id: 'ideal',
        title: 'Ideelt lavpass og høypass',
        body: String.raw`Et ideelt lavpass med båndbredde $B$ har respons én for $\lvert f\rvert<B$ og null for $\lvert f\rvert>B$. Det ideelle høypasset bytter om de to områdene. Invers transform av lavpasset gir

$$h_{\mathrm{LP}}(t)=\int_{-B}^B e^{j2\pi ft}\,df=\frac{\sin(2\pi Bt)}{\pi t}=2B\,\mathrm{sinc}(2Bt).$$

Fra $H_{\mathrm{HP}}=1-H_{\mathrm{LP}}$ følger $h_{\mathrm{HP}}(t)=\delta(t)-h_{\mathrm{LP}}(t)$. Begge krever framtidige inngangsverdier fordi impulsresponsen har en uendelig hale for negativ tid. Selv en forsinkelse kan bare flytte halen et endelig stykke. I praksis angir vi et overgangsbånd mellom passbånd og sperrebånd.`,
      },
      {
        id: 'butterworth',
        title: 'Butterworth, orden og polplassering',
        body: String.raw`For lavpass av orden $n$ er amplitudekvadratet $1/(1+(f/f_c)^{2n})$. Rundt null er det første avviket fra én av orden $2n$, som gir maksimal flathet. Ved $f_c$ er effekten halvert og amplituden $1/\sqrt 2$. Langt over knekken faller amplituden med omtrent $20n$ dB per dekade. Når $n$ vokser, nærmer amplituderesponsen seg idealet unna knekkfrekvensen. Fasens frekvensavhengighet, gruppeforsinkelsen og tiden brukt på innsvingen har betydning for bølgeformen.

Kravet til amplitudekvadratet bestemmer polene til produktet $H(s)H(-s)$. For lavpass velger vi de $n$ polene i venstre halvplan. De ligger jevnt fordelt på en halvsirkel med radius $\omega_c=2\pi f_c$, med vinkler $\theta_k=\pi/2+(2k-1)\pi/(2n)$ for $k=1,\ldots,n$. Et konjugert par med vinkel $\theta$ får nevner

$$s^2+2\zeta\omega_cs+\omega_c^2,\qquad \zeta=-\cos\theta,\qquad Q=\frac{1}{2\zeta}.$$

Hvert par blir ett andreordenstrinn. Odde orden gir også en reell pol ved $-\omega_c$. Ved fjerde orden er de to dempingsforholdene omtrent 0,383 og 0,924. Med $H_{\mathrm{LP}}(\omega_c^2/s)$ får vi et høypass med samme knekkfrekvens og $n$ nullpunkter i origo.`,
      },
      {
        id: 'sallen-key',
        title: 'Sallen-Key lavpass og høypass',
        body: String.raw`En Sallen-Key-krets bruker en RC-kjede sammen med en opamp i ikke-inverterende kobling. I lavpassvarianten med spenningsfølger går to like motstander $R$ fra inngangen til opampens plussinngang via et mellompunkt. $C_g$ går fra plussinngangen til jord, og $C_f$ går fra mellompunktet til utgangen. Sett utgangen lik spenningen på plussinngangen og skriv strømloven i de to RC-nodene. Det gir

$$H_{\mathrm{LP}}(s)=\frac{1}{1+2RC_gs+R^2C_fC_gs^2},\qquad \omega_0=\frac{1}{R\sqrt{C_fC_g}},\qquad Q=\frac12\sqrt{\frac{C_f}{C_g}}.$$

I den duale høypassvarianten går to like kondensatorer $C$ i serie, $R_g$ fra plussinngangen til jord og $R_f$ fra mellompunktet til utgangen. Med spenningsfølger gir nodeanalysen

$$H_{\mathrm{HP}}(s)=\frac{R_fR_gC^2s^2}{1+2R_fCs+R_fR_gC^2s^2},\qquad \omega_0=\frac{1}{C\sqrt{R_fR_g}},\qquad Q=\frac12\sqrt{\frac{R_g}{R_f}}.$$

Produktet av komponentverdier setter egenfrekvensen, og forholdet setter $Q$. For et trinn med vilkårlig $Q$ kan $-3$ dB-punktet avvike fra egenfrekvensen. Ved kaskadering multipliseres de enkelte trinnresponsene. Kontroller at hvert trinn tåler signalnivået sitt, særlig trinnet med høy $Q$.`,
      },
      {
        id: 'bandpass',
        title: 'Deliyannis-Friend, Q og båndbredde',
        body: String.raw`I D8 mates bredbåndet støysignal til et smalt analogt båndpass slik at signalet får en hørbar tone rundt $f_0$. For et andreordens båndpass med toppforsterkning i absoluttverdi $H_0$ kan vi skrive

$$H(s)=-H_0\frac{(\omega_0/Q)s}{s^2+(\omega_0/Q)s+\omega_0^2}.$$

Ved $\omega_0$ opphever de reelle nevnerleddene hverandre. Ved halv effekt skal størrelsen av den reelle delen være lik størrelsen av den imaginære delen, eller $\lvert\omega_0^2-\omega^2\rvert=\omega\omega_0/Q$. De to positive løsningene gir $f_0=\sqrt{f_Lf_H}$ og $f_H-f_L=f_0/Q$. D8 foreslår minst $Q=10$ for å få et smalt bånd.

I Deliyannis-Friend-kretsen kobles plussinngangen til jord. Kursnotatets rettelse plasserer tilbakekoblingen på den inverterende inngangen. Med $R_1$ fra kilden til RC-noden, $R_2$ fra noden til jord, én $C$ fra noden til minusinngangen, en lik $C$ fra noden til utgangen, og $R_3$ fra utgangen til minusinngangen, kan vi bruke virtuell jord. Kall RC-noden $v$. Strømloven ved minusinngangen gir $v=-v_o/(sCR_3)$. Sett det inn i strømloven ved RC-noden. Ved å matche nevneren og tellerleddet med standardformen får vi

$$\omega_0^2=\frac{1/R_1+1/R_2}{C^2R_3},\qquad \frac{\omega_0}{Q}=\frac{2}{CR_3},\qquad H_0=\frac{R_3}{2R_1}.$$

Velg $C$, beregn $R_3$ fra båndbredden og $R_1$ fra toppforsterkningen. Finn deretter $R_2$ fra egenfrekvensen. Sjekk at $R_2$ blir positiv, som i denne koblingen krever $H_0<2Q^2$.`,
      },
      {
        id: 'arbeidsflyt',
        title: 'Fra krav til måling',
        body: String.raw`1. Angi hvilke frekvenser som skal passere, hvor mye de kan endres, og hvor mye uønskede frekvenser skal dempes. Velg lavpass, høypass eller båndpass.
2. Velg en responsform og finn laveste orden som møter kravene. Butterworth passer når flat amplitude er viktig.
3. Faktoriser systemfunksjonen i første- og andreordenstrinn. Finn egenfrekvens, $Q$ og forsterkning per trinn.
4. Velg topologi. Match nevnerkoeffisienter og teller med kretsens systemfunksjon. Velg tilgjengelige komponentverdier, og beregn responsen på nytt.
5. Mål amplituden og fasen med et frekvenssveip, og sjekk oversving og innsvigning i tid. Ta høyde for opampens båndbredde, signalnivå, last og komponenttoleranser.`,
      },
    ],
  },
  {
    id: 'sampling',
    title: 'Punktprøving og anti-alias-filter',
    area: 'filter',
    summary: 'Forklar spektrumkopiene ved punktprøving og dimensjoner et analogt lavpass foran ADC-en.',
    sources: ['D7', 'Nilsson & Riedel 17.1–17.8', 'Notat om lineære systemer', 'Videomodul F2', 'Videomodul KS3'],
    sections: [
      {
        id: 'punktproving',
        title: 'Punktprøving og kopier av spekteret',
        body: String.raw`Med periode $T_s=1/f_s$ får vi prøvene $x[n]=x(nT_s)$. Ideell punktprøving i kontinuerlig tid kan modelleres ved å multiplisere inngangen med et tog av deltapulser. Transformen til toget er et nytt tog med avstand $f_s$ mellom pulsene og vekt $f_s$ per puls.

$$x_s(t)=x(t)\sum_{k\in\mathbb Z}\delta(t-kT_s),\qquad X_s(f)=f_s\sum_{k\in\mathbb Z}X(f-kf_s)$$

Multiplikasjon i tid gir konvolusjon i frekvens. Hver frekvensimpuls forskyver en kopi av inngangsspekteret. Ligger inngangen i $[-B,B]$, gir $f_s>2B$ et mellomrom mellom kopiene. Da kan den sentrale kopien isoleres ved ideell rekonstruksjon. $f_s/2$ kalles Nyquist-frekvensen.`,
      },
      {
        id: 'aliasing',
        title: 'Aliasing som innfolding',
        body: String.raw`Hvis spektrumkopiene overlapper, summeres de der de overlapper. Prøvene kan derfor ikke skille mellom bidrag fra forskjellige analoge frekvenser som havner på samme diskrete frekvens. For en cosinus ved $f$ mellom $f_s/2$ og $f_s$ ligger den innfoldede tonen ved $f_s-f$.

$$\cos(2\pi(f_s-f)nT_s)=\cos(2\pi n-2\pi fnT_s)=\cos(2\pi fnT_s)$$

For frekvenser lenger unna kan vi først flytte frekvensen med et helt multiplum av $f_s$ inn i intervallet $[-f_s/2,f_s/2]$. For en reell tone gir negativ frekvens en tilsvarende positiv spektrallinje. Et digitalt filter kan fjerne frekvenser utenfor det ønskede digitale båndet, men behandler innfoldede toner i passbåndet som andre bidrag ved samme frekvens.`,
      },
      {
        id: 'adc',
        title: 'Fra analogt signal til kode',
        body: String.raw`Kjeden er analog kilde, analogt anti-alias-filter og så ADC. Filteret gir en praktisk båndbegrensning ved å dempe de høye frekvensene. En sample-and-hold kan holde prøvespenningen stabil mens omformeren velger en kode. Kvantiseringen fordeler måleområdet på $2^N$ koder for $N$ bit.

For et ideelt uniformt trinn $\Delta$ har avrundingsfeilen størrelse høyst $\Delta/2$ innenfor området uten overstyring. Modellerer vi feilen som uniformt fordelt og ukorrelert med signalet, får vi varians $\Delta^2/12$. Svake eller periodiske signaler kan gi strukturert kvantiseringsfeil. Flere bit gir finere nivåer, mens større $f_s$ kan gi rom for et slakere analogt filter ved samme nyttebånd.`,
      },
      {
        id: 'd7',
        title: 'D7 fra dempingskrav til kaskade',
        body: String.raw`D7 krever minst 10 dB demping ved $f_s/2$ og knekkfrekvens $f_c\ge0{,}75f_s/2$. Bruk et Butterworth-lavpass og prøv laveste lovlige $f_c$. Det gir størst mulig demping ved Nyquist-frekvensen for en gitt orden.

$$10\log_{10}\!\left(1+(4/3)^{2n}\right)\ge10\quad\Longleftrightarrow\quad n\ge\frac{\ln9}{2\ln(4/3)}\approx3{,}82.$$

Tredje orden gir omtrent 8,2 dB. Fjerde orden gir omtrent 10,4 dB og er den laveste ordenen som møter begge kravene. Del polene i to konjugerte par og realiser dem med to Sallen-Key-trinn. Begge har egenfrekvens $f_c$, men de har forskjellige $Q$-verdier og dermed forskjellige komponentforhold. Verifiser hele kaskaden med sveip og sjekk dempingen ved $f_s/2$. Prøv også en tone like over $f_s/2$ og se etter en svakere innfoldet tone med filteret på plass.`,
      },
    ],
  },
  {
    id: 'sekvensiell',
    title: 'Vipper, registre og digital støy',
    area: 'digital',
    summary: 'Bygg synkron hukommelse og bruk den til skifting, klokkedeling, knapperegistrering og støygenerering.',
    sources: ['Øving 16', 'Øving 17', 'D8', 'Teknisk notat: Design av en digital støygenerator', 'Videomodul D1'],
    sections: [
      {
        id: 'vipper',
        title: 'Kombinatorisk og sekvensiell logikk',
        body: String.raw`Kombinatorisk logikk beregner utgangen fra dagens innganger, etter en kort forplantningsforsinkelse. Eksempler er adderere og multipleksere. Sekvensiell logikk har en lagret tilstand, slik at samme inngang kan gi forskjellig resultat til forskjellig tid.

En positivt flankestyrt D-vippe tar inn verdien på $D$ ved stigende flanke. Etter vippens forplantningsforsinkelse finnes verdien på $Q$. Mellom flankene beholdes tilstanden. Skriver vi $Q^+=D$, er $Q^+$ tilstanden etter flanken. Et register bruker flere vipper med felles klokke. En multiplekser kan gi registeret lastesignal ved å velge mellom nye data og tilbakekoblet $Q$.`,
      },
      {
        id: 'skiftregister',
        title: 'SIPO og skifting i begge retninger',
        body: String.raw`I et register med seriell inngang og parallelle utganger (SIPO) flyttes alle bit én plass ved hver flanke. Sett for eksempel $D_0=X$ og $D_i=Q_{i-1}$ for $i\ge1$. Etter fire flanker inneholder et firebits register de fire nyeste prøvene. Siden vippene leser verdiene fra før flanken, flyttes en bit bare én plass per flanke.

I et bidireksjonelt skiftregister velger en multiplekser foran hver vippe mellom naboen på venstre og høyre side. Ett felles retningssignal styrer valget. I endene gir vi den rette multiplekserinngangen en ny seriell bit eller en definert fyllverdi.`,
      },
      {
        id: 'klokke',
        title: 'Preskalerer og synkron oppdatering',
        body: String.raw`En vippe med $D=\overline Q$ veksler tilstand på hver stigende flanke. Utgangen får periode $2T_{\mathrm{clk}}$. En teller modulo $M$ kan gi én puls hver $M$-te flanke, med pulsrate $f_{\mathrm{clk}}/M$.

I en synkron teller bruker alle vippene samme klokke. I en asynkron rippelteller kan utgangen fra én vippe klokke den neste, slik at bitene endres etter tur og en dekoder kort kan se en mellomkode. På FPGA er det ofte enklere å beholde felles klokke og bruke en énperiodepuls som klokkegodkjenning. En asynkron reset kan derimot påvirke tilstanden uavhengig av klokkeflanken.`,
      },
      {
        id: 'knapper',
        title: 'Knappeprell og flankedeteksjon',
        body: String.raw`En mekanisk knapp kan skifte nivå flere ganger når kontakten slutter eller bryter. Signalet kan også endres nær en klokkeflanke. Før knappen vanligvis gjennom to synkroniseringsvipper for å redusere risikoen for at metastabilitet forplanter seg. En prelldemper kan så kreve at nivået er stabilt et gitt antall perioder før det godtas.

Lagre to påfølgende prøver av det rensede nivået $S$ og bruk $K[n]=S[n]\overline{S[n-1]}$. $K$ er høy i én periode ved overgang fra lav til høy, null mens knappen holdes inne og null ved slipp. Dermed kan en tilstandsmaskin telle trykk selv med en rask klokke. Kontroller både nedtrykk og slipp med et tidsdiagram.`,
      },
      {
        id: 'lfsr',
        title: 'LFSR, pseudotilfeldig støy og FPGA',
        body: String.raw`Et lineært tilbakekoblet skiftregister bruker XOR av valgte registerbiter som ny seriell inngang. Med $m$ vipper, egnede uttak og en startverdi ulik null kan perioden bli $2^m-1$ klokketikk. Nulltilstanden er låst fordi XOR av nuller gir null. For eksempel kan tre vipper med $Q_2^+=Q_0\oplus Q_1$, $Q_1^+=Q_2$ og $Q_0^+=Q_1$ besøke alle sju ikke-nulltilstandene.

En lang sekvens gir tettliggende spektrallinjer. Det analoge signalet fra en pinne som holder hvert bitnivå i én klokkeperiode har også en sinc-formet spektral konvolutt fra de rektangulære pulsene. Signalet kan fremstå som bredbåndet støy i et begrenset frekvensområde. I D8 brukes et smalt båndpass til å velge frekvensområdet som høres.

På en FPGA implementeres kombinatoriske funksjoner typisk i oppslagstabeller og lagring i vipper. Konfigurerbar ruting kobler dem sammen. For støygeneratoren trengs en definert startverdi, skiftregister, XOR-tilbakekobling og en egnet oppdateringsrate. Undersøk periodisiteten i tid og spekteret før og etter båndpasset.`,
      },
    ],
  },
  {
    id: 'tilstandsmaskiner',
    title: 'Tilstandsmaskiner',
    area: 'digital',
    summary: 'Oversett mellom funksjonsbeskrivelse, tilstandsdiagram og logikk, og sjekk at maskinen tåler praktiske innganger og klokketider.',
    sources: ['Øving 16', 'Øving 17', 'Videomodul D1'],
    sections: [
      {
        id: 'moore-mealy',
        title: 'Moore og Mealy',
        body: String.raw`Tilstanden oppsummerer den delen av tidligere innganger som trengs for å bestemme fremtidig oppførsel. Ved en klokkeflanke lagrer registeret $Q^+=F(Q,X)$. I en Moore-maskin er $Z=G(Q)$, og utgangen skrives i tilstandssirkelen. I en Mealy-maskin er $Z=G(Q,X)$, og pilene merkes med vilkår og utgang.

Mealy kan gi utslag på inngangen før neste klokkeflanke. Moore-utgangen følger den lagrede tilstanden etter flanken. Kombinatorisk dekoding kan gi korte pulser når flere tilstandsbiter endres med ulik forsinkelse. En registrert utgang kan brukes der mottakeren trenger en puls uten slike overganger.`,
      },
      {
        id: 'fra-krets',
        title: 'Fra brusautomatens krets til diagram',
        body: String.raw`Start fra D-inngangene og følg portene tilbake til inngangen og vippeutgangene. I brusautomaten fra samtaletema 15 gir det $D_A=X\overline Q_A Q_B$, $D_B=\overline Q_A(X\oplus Q_B)$ og $Z=Q_A\overline Q_B$. Bruk vippene fra før flanken i begge uttrykk, slik at neste tilstand er $D_A D_B$.

| Nåtilstand $Q_AQ_B$ | Neste ved $X=0$ | Neste ved $X=1$ | $Z$ |
| --- | --- | --- | --- |
| 00 | 00 | 01 | 0 |
| 01 | 01 | 10 | 0 |
| 10 | 00 | 00 | 1 |
| 11 | 00 | 00 | 0 |

Tegn én pil for hvert tilfelle, eventuelt én felles pil når begge innganger gir samme neste tilstand. Fra 00 kan du sette inn to myntpulser med en pause imellom. Første puls lagres som 01. Andre puls gir én periode i 10, der brusen leveres. En mynt i denne perioden ignoreres, og 11 går trygt til 00 på neste flanke.`,
      },
      {
        id: 'fra-diagram',
        title: 'Fra sekvensdiagram til krets',
        body: String.raw`Gi hver tilstand en kode. Binær koding krever minst $\lceil\log_2 N\rceil$ vipper for $N$ tilstander. Alternativt kan én bit per tilstand forenkle kombinatorisk logikk på en FPGA. Lag overgangstabellen for alle kombinasjoner av tilstand og inngang. Hver neste-tilstandsbit blir en egen sannhetstabell for én D-inngang.

For 101-detektoren koder vi A, B, C og D som 00, 01, 10 og 11. Disse representerer endelsene tom, 1, 10 og 101.

| Nåtilstand | Neste ved $X=0$ | Neste ved $X=1$ | $Z$ |
| --- | --- | --- | --- |
| A | A | B | 0 |
| B | C | B | 0 |
| C | A | D | 0 |
| D | C | B | 1 |

Lav bit følger $X$. Høy bit settes fra B og D ved null, eller fra C ved én. Dekod D på utgangen.

$$D_0=X,\qquad D_1=Q_0\overline X+Q_1\overline Q_0 X,\qquad Z=Q_1Q_0.$$

Start i A og følg $10101$ for å sjekke overlapp. Et alternativ er å lagre tre prøver i et skiftregister og dekode 101 direkte.`,
      },
      {
        id: 'kodelas',
        title: 'Øving 17 med koden ABBA',
        body: String.raw`Tastaturdelen gjør hvert gyldige trykk til en énperiodepuls. Maskinen lagrer hvor mange siffer som er riktig tastet så langt. Fem tilstander krever tre bit ved binær koding. Bruk en multiplekser foran registeret til å velge mellom egen tilstand, neste tall og null. La $I=\overline{A+B+C+D}$ bety ingen knapp, og $E_A=A\overline B\overline C\overline D$ bety bare A. Definer $E_B=\overline A B\overline C\overline D$ tilsvarende.

| Tilstand | Neste ved ingen knapp | Videre ved riktig knapp | Neste ved øvrige trykk |
| --- | --- | --- | --- |
| 0 | 0 | 1 ved $E_A$ | 0 |
| 1 | 1 | 2 ved $E_B$ | 0 |
| 2 | 2 | 3 ved $E_B$ | 0 |
| 3 | 3 | 4 ved $E_A$ | 0 |
| 4 | 4 | Ingen | 0 |

Beregn valget som «behold» ved $I$, «øk med én» ved riktig knapp i tilstand 0–3 og «gå til null» ellers. Låsutgangen $L$ er lav i tilstand 4, så låsen holder åpent til neste trykk. Samtidige pulser gir nullstilling etter tabellen. Test også pauser midt i koden, to separate B-trykk og avbrudd etter delvis riktig kode.`,
      },
      {
        id: 'timing',
        title: 'Klokketider og ubrukte koder',
        body: String.raw`Setup-tid er tiden databiten må være stabil før flanken. Hold-tid er tiden den må være stabil etter. Mellom to vipper med ideelt felles klokkesignal må maksimal forsinkelse tilfredsstille

$$T_{\mathrm{clk}}\ge t_{\mathrm{clk}\to Q,\max}+t_{\mathrm{logikk},\max}+t_{\mathrm{setup}}.$$

Den lengste banen gir en grense for maksimal klokkefrekvens. Minste forsinkelse må samtidig møte $t_{\mathrm{clk}\to Q,\min}+t_{\mathrm{logikk},\min}\ge t_{\mathrm{hold}}$. En langsommere klokke gir mer tid til setup, mens hold avhenger av oppførselen rundt samme flanke. Klokkeskjevhet og jitter må med i en fysisk tidsanalyse.

Angi resettilstand og oppførsel fra ubrukte bitkoder. For kodelåsen kan 101, 110 og 111 gi låst utgang og retur til 000 på neste flanke. Hvis slike koder behandles som frie verdier bare for å forenkle logikken, må du sjekke hva den ferdige kretsen faktisk gjør når en ubrukt kode oppstår.`,
      },
    ],
  },
]

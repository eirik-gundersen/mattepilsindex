import type { Topic } from '../types'

const topic: Topic = {
  id: '5',
  title: 'Samlebåndsprosessorer',
  short: 'Instruksjoner overlapper i et samlebånd, og prosessoren håndterer farer, unntak og avbrudd mens den utnytter parallellitet.',
  goals: [
    {
      id: 'T5.1',
      title: 'Femstegs samlebånd',
      items: [
        'Sammenlikne enkelt-, fler- og samlebåndsprosessorer og forklare virkningen av oppfylling og ubalanserte steg.',
        'Tegne og forklare datastien og kontrollen i femstegsmodellen.',
        'Skille avhengigheter fra farer og analysere hvordan unngåelse, videresending, stans og prediksjon virker.',
      ],
    },
    {
      id: 'T5.2',
      title: 'Unntak og avbrudd',
      items: [
        'Forklare unntak, avbrudd og presis tilstand, og beskrive hvordan den sikres ved utføring i og ut av rekkefølge.',
      ],
    },
    {
      id: 'T5.3',
      title: 'Prosessorer med høyere ytelse',
      items: [
        'Forklare parallellitet i tid og rom, og avveiningene ved statisk og dynamisk utstedelse av flere instruksjoner.',
        'Klassifisere RAW, WAR og WAW og forklare registeromdøping, utføring ut av rekkefølge og spekulasjon.',
      ],
    },
  ],
  notes: String.raw`
## Fem steg og kontrollsignaler

| Steg | Hva instruksjonen gjør |
|---|---|
| IF | Henter instruksjonen med PC som adresse og beregner normalt neste PC som PC + 4. |
| ID | Dekoder instruksjonen, leser registerfila, danner umiddelbarverdien og lager kontrollsignalene. |
| EX | ALU-en regner ut resultat eller minneadresse. For en betinget gren kan dette steget regne ut mål og teste betingelsen. |
| MEM | Lese- og skriveinstruksjoner aksesserer dataminnet. Noen datastier tar også den endelige grenavgjørelsen her. |
| WB | Skriver ALU-resultatet eller lest minneverdi til destinasjonsregisteret hvis RegWrite er 1. |

Samlebåndsregistrene IF/ID, ID/EX, EX/MEM og MEM/WB skiller stegene. Instruksjon og PC går fra IF til ID. Operander, umiddelbarverdi og registernumre følger instruksjonen videre etter behov. For eksempel går adressen og verdien som skal lagres til MEM, mens destinasjonsnummeret og resultatet følger en registerskrivende instruksjon helt til WB. Kontrollsignalene følger samme instruksjon. ALUSrc brukes i EX, MemRead og MemWrite i MEM, og RegWrite og MemtoReg i WB. En store i WB har RegWrite = 0, slik at valget MemtoReg kan være vilkårlig. Finn først **hvilken instruksjon som er i hvert steg** i sykelen oppgaven viser. Bruk figurens plassering for grenavgjørelsen og signalnavnene.

En enkeltsykelprosessor gir hele instruksjonen én lang sykel dimensjonert etter lengste datasti. En flersykelprosessor deler arbeidet i kortere sykler og kan gjenbruke maskinvare mellom stegene. Et samlebånd kjører ulike instruksjoner i ulike steg samtidig. Etter oppfylling kan ett resultat bli ferdig per sykel i et ideelt ettbredt samlebånd. Klokkeperioden begrenses av det tregeste steget og registeroverhead. Ujevne steg gir lite gevinst ved oppdeling, og korte programmer merker kostnaden ved oppfylling. For én instruksjon er latensen fem perioder i femstegsmodellen.

## Farer, videresending og stans

En **avhengighet** følger av instruksjonene. En **fare** oppstår når tidsplanen og maskinvaren kan gi feil verdi, feil instruksjon eller en ressurskonflikt. En strukturfare oppstår for eksempel når IF og MEM trenger samme enkeltportminne samtidig. Separate instruksjons- og datahurtigbuffere kan unngå konflikten. En datafare skyldes operandtiming, og en kontrollfare skyldes usikker neste PC. Uavhengige instruksjoner kan flyttes inn mellom en produsent og bruker dersom programmet beholder samme resultat og oppførsel.

En ALU-verdi er klar ved slutten av EX. Ved **videresending** (forwarding) velger en multiplekser foran ALU-en verdien fra EX/MEM eller MEM/WB. Videresendingsenheten sammenlikner kilderegisteret til instruksjonen i EX med destinasjonene til eldre, registerskrivende instruksjoner. Den ignorerer x0 og velger den yngste matchende produsenten. Hver ALU-inngang har eget valg. Når WB skriver tidlig og ID leser sent i samme sykel, kan ID få den nye verdien direkte fra registerfila.

Ved **les-bruk** (load-use) er lastverdien først klar ved slutten av MEM. En umiddelbart etterfølgende ALU-instruksjon trenger den i EX i samme sykel. Faredeteksjonsenheten oppdager dette mens lasten er i EX og brukeren i ID. Ved neste flanke fryser den PC og IF/ID og sender en boble til ID/EX ved å nullstille kontrollene som gir sideeffekter. Lasten går videre, og i neste sykel etter boblen kan MEM/WB levere verdien til EX.

${'```'}
Sykel                 1   2   3   4   5   6   7   8
lw x5, 0(x2)         IF  ID  EX MEM  WB
add x6, x5, x3           IF  ID  ID  EX MEM  WB
sub x7, x6, x4               IF  IF  ID  EX MEM  WB
Boble                            EX MEM  WB
${'```'}

ID og IF er holdt igjen i sykel 4. Add får lasten videresendt i sykel 5, og sub får ALU-resultatet videresendt i sykel 6. Tre instruksjoner bruker $3+4+1=8$ sykler.

## Kontrollfarer og syklustelling

Stans ved gren holder igjen henting til neste PC er kjent. Ved prediksjon hentes instruksjoner langs antatt vei. En statisk strategi er å anta at grenen faller gjennom. En dynamisk prediktor bruker historikk. En 2-bits metningssteller har to tilstander for hver retning, slik at ett avvik fra en sterk prediksjon lar retningen stå. Ved feil prediksjon tømmes yngre instruksjoner på feil sti, og IF starter på riktig adresse. Med avgjørelse i EX, én instruksjon per steg og feil sti i IF og ID, koster feilen to sykler.

Tell dynamiske instruksjoner på riktig sti, med alle løkkeiterasjoner. Bruk (N+4) når hver instruksjon tar fem steg, én ny kan starte per sykel og du teller fra første IF til siste WB. Legg til tapte sykler for stans og feilprediksjoner. Tegn en tidslinje hvis hendelser overlapper eller oppgaven avgrenser start og slutt annerledes. Tre iterasjoner med fire instruksjoner, én les-bruk-stans per iterasjon og to feilprediksjoner med to sykler hver gir $12+4+3+4=23$ sykler. Femstegsmodellen tar med MEM og WB i tidslinjen også når en instruksjon passerer stegene uten å endre tilstand.

## Presise unntak og avbrudd

Et synkront **unntak** skyldes instruksjonen, for eksempel en ulovlig instruksjon eller sidefeil. Et **avbrudd** kommer asynkront, for eksempel fra en I/O-enhet. Ved et presist unntak har alle eldre instruksjoner fullført, mens den feilende og yngre instruksjoner er uten arkitektonisk effekt. I femstegsmodellen fullfører eldre instruksjoner, mens kontrollen stopper sideeffekter fra den feilende og tømmer de yngre. Hvis en eldre og en yngre instruksjon melder feil samtidig, må den eldste behandles først. Et presist avbrudd tas ved en instruksjonsgrense. I RISC-Vs supervisormodus lagres returpunktet i SEPC og årsaken i SCAUSE før kontroll går til operativsystemets håndterer. Et reparerbart sideunntak kan etterfølges av ny utføring av den samme instruksjonen.

## Høyere instruksjonsgjennomstrømning

Et dypere samlebånd utnytter parallellitet i tid. En superskalar prosessor kan utstede flere instruksjoner per sykel ved hjelp av flere utføringsressurser, altså parallellitet i rom. Ved statisk flerutstedelse pakker kompilatoren instruksjoner som kan gå samtidig. Dette forenkler maskinvaren, men kompilatoren må planlegge for forhold som først blir kjent under kjøring, for eksempel cachebom. Ved dynamisk planlegging kan maskinvaren la en yngre, klar instruksjon passere en eldre som venter på en operand eller en ressurs.

| Avhengighet | Yngre instruksjon | Betydning |
|---|---|---|
| RAW | Leser etter eldre skriving | Ekte dataflyt. Leseren trenger produsentens verdi. |
| WAR | Skriver etter eldre lesing | Navneavhengighet. Leseren trenger den gamle verdien. |
| WAW | Skriver etter eldre skriving | Navneavhengighet. Den yngste verdien skal bli stående. |

**Registeromdøping** (register renaming) knytter arkitekturregistre til fysiske registre. Hver skriving får ny fysisk destinasjon. En instruksjon slår opp kildene i gjeldende kart før den oppdaterer kartet med sin nye destinasjon. En eldre leser kan da beholde den gamle fysiske kilden mens en yngre instruksjon skriver til et nytt register. WAR og WAW forsvinner, mens RAW følger den fysiske verdien fra produsent til bruker.

Ved **spekulasjon** utføres instruksjoner før det er bekreftet at de hører til riktig sti. En omordningsbuffer (reorder buffer, ROB) holder instruksjonene i programrekkefølge frem til de får gjøre resultatene arkitektonisk gjeldende (commit). Utføringen kan bli ferdig i en annen rekkefølge. Ved feilprediksjon forkastes resultatene på feil sti og registerkartet gjenopprettes. Et unntak blir synlig når den feilende instruksjonen når hodet av bufferen. Slik kan maskinen gi operativsystemet en presis tilstand.

Eksamensoppgaver å øve på er k26 oppgave 5 for syklustelling, d25 oppgave 6 for kontroll og videresending og 8.1 for registeromdøping, k25 oppgave 3 og d24 oppgave 4 for avhengigheter og farer.
`,
  formulas: [
    { name: 'Minimum klokkeperiode', tex: String.raw`T_{\mathrm{klokke}}=\max_i(T_i)+T_{\mathrm{reg}}` },
    { name: 'Sykler for et ettbredt samlebånd med k steg', tex: String.raw`C=N+k-1+C_{\mathrm{tap}}` },
    { name: 'CPI med stans, når oppfylling kan neglisjeres', tex: String.raw`\mathrm{CPI}=\mathrm{CPI}_{\mathrm{basis}}+\frac{C_{\mathrm{tap}}}{N}` },
    { name: 'Ekstra CPI fra feilprediksjon', tex: String.raw`\Delta\mathrm{CPI}=f_{\mathrm{gren}}\,p_{\mathrm{feil}\mid\mathrm{gren}}\,C_{\mathrm{straff}}` },
    { name: 'Kjøretid og speedup', tex: String.raw`T=N\cdot\mathrm{CPI}\cdot T_{\mathrm{klokke}},\qquad S=\frac{T_{\text{før}}}{T_{\text{etter}}}` },
  ],
  pitfalls: [
    'Tell dynamiske instruksjoner og oppfylling én gang for hele kjøringen, og bruk tidspunktet for grenavgjørelse i den gitte datastien (k26 5.3–5.4).',
    'Skille mellom prosentvis reduksjon i kjøretid og prosentvis økning i ytelse (k26 5.5).',
    'Knytt hvert kontrollsignal til instruksjonen og steget i den viste sykelen. Et signal som kan utløse en tilstandsendring, må ha en bestemt verdi (d25 6.1–6.2).',
    'Sjekk om WB skriver før ID leser i samme sykel, og om modellen har videresending. Uten den kan et for tidlig registeroppslag gi gammel verdi (k25 3.2–3.3).',
    'Ved spørsmål om dataavhengigheter: oppgi produsent, bruker og register, og sjekk overgangen mellom løkkeiterasjoner. Bruk maskinens timing først når du skal avgjøre om avhengigheten gir en fare (d24 4.1).',
    'Omdøping gir nye navn til skrivinger og løser WAR og WAW. En RAW-bruker må fortsatt vente på verdien fra sin produsent (d25 8.1).',
  ],
  questions: [
    { id: 'steg', q: String.raw`I hvilke steg beregner en lw adresse, leser fra minnet og oppdaterer registerfila?`, a: String.raw`EX beregner adressen, MEM leser verdien og WB skriver den til destinasjonsregisteret.` },
    { id: 'periode', q: String.raw`Fem steg tar 140, 110, 180, 160 og 90 ps. Hvert samlebåndsregister gir 20 ps overhead per sykel. Hva blir klokkeperioden og latensen til én instruksjon?`, a: String.raw`Perioden er $180+20=200$ ps. Én instruksjon gjennom fem steg tar $5\cdot200=1000$ ps.` },
    { id: 'kontroll', q: String.raw`Hvilke verdier skal RegWrite, MemRead og MemWrite ha for en sw? Når brukes de?`, a: String.raw`MemRead = 0 og MemWrite = 1 i MEM. RegWrite = 0 i WB.` },
    { id: 'struktur', q: String.raw`Hva slags fare oppstår når IF og MEM samtidig trenger ett felles minne med én port?`, a: String.raw`En strukturfare. Begge trenger samme ressurs i samme sykel. Separate instruksjons- og dataporter kan fjerne konflikten.` },
    { id: 'forward', q: String.raw`En add skriver x11, og neste sub trenger x11 i EX. Hvor hentes verdien med videresending?`, a: String.raw`Fra EX/MEM. Add produserte verdien i EX i forrige sykel, og multiplekseren foran ALU-en velger denne framfor verdien fra registerfila.` },
    { id: 'load-use', q: String.raw`En lw skriver x12, og instruksjonen rett etter trenger x12 i EX. Hvorfor trengs én stans med vanlig videresending?`, a: String.raw`Lastverdien kommer ved slutten av MEM. Brukeren ville trengt den i EX allerede i samme sykel. Frys IF og ID én sykel, sett inn boble i EX og videresend deretter fra MEM/WB.` },
    { id: 'wb-id', q: String.raw`Uten videresending eller automatisk stans, med WB-skriving før ID-lesing i samme sykel, hvor mange uavhengige instruksjoner må stå mellom en add og dens bruker?`, a: String.raw`To. Add er i WB i sykel 5. Med to mellomliggende instruksjoner er brukeren nummer fire, med IF i sykel 4 og ID i sykel 5.` },
    { id: 'lokke', q: String.raw`En løkke har fem instruksjoner per iterasjon og kjører seks ganger. Hver iterasjon har én les-bruk-stans. Siste instruksjon i løkka er en gren, som hopper fem ganger. Med prediksjon om fall gjennom, grenavgjørelse i EX og to tapte sykler per feilprediksjon, hvor mange sykler går fra første IF til siste WB i et femstegs samlebånd?`, a: String.raw`$5\cdot6+4+6+5\cdot2=50$ sykler.` },
    { id: 'cpi-gren', q: String.raw`Se bort fra oppfylling. Basis-CPI er 1. 25 % av instruksjonene er grener, 12 % av grenene feilpredikeres og hver feil koster 2 sykler. Hva blir CPI?`, a: String.raw`$1+0{,}25\cdot0{,}12\cdot2=1{,}06$.` },
    { id: 'prediksjon', q: String.raw`En gren går stort sett samme vei med ett enkelt avvik. Hvorfor er en 2-bits prediktor ofte bedre enn en 1-bits prediktor her?`, a: String.raw`Fra sterk tilstand endrer det ene avviket bare styrken. En 1-bits prediktor skifter retning ved avviket og kan bomme igjen når grenen går tilbake til vanlig retning.` },
    { id: 'presis', q: String.raw`En ulovlig instruksjon er i ID. Hva må skje med instruksjonene rundt den for å levere et presist unntak?`, a: String.raw`Fullfør eldre instruksjoner. Hindre sideeffekter fra den ulovlige instruksjonen, tøm yngre instruksjoner, lagre PC og årsak, og gå til håndtereren.` },
    { id: 'avbrudd', q: String.raw`En I/O-enhet melder at den er ferdig, mens en lw ved en annen anledning utløser en sidefeil. Klassifiser de to hendelsene.`, a: String.raw`I/O-hendelsen er et asynkront avbrudd. Sidefeilen er et synkront unntak knyttet til lw.` },
    { id: 'renaming', q: String.raw`En instruksjon leser x8 og den neste skriver x8. Hvilken avhengighet er dette, og hva gjør registeromdøping?`, a: String.raw`WAR. Den eldre leseren beholder sin fysiske kilde. Den yngre skrivingen får en ny fysisk destinasjon, så den kan utføres før den eldre lesingen.` },
    { id: 'rob', q: String.raw`En yngre add er ferdig før en eldre lw som venter på minnet. Hvordan kan en ROB sikre presist unntak hvis lasten feiler?`, a: String.raw`Add-resultatet holdes spekulativt. Når lasten kommer først i ROB og melder feil, tas unntaket og den yngre instruksjonen forkastes før den får gjøre resultatet arkitektonisk gjeldende.` },
    { id: 'speedup', q: String.raw`En omstokking gir 36 sykler i stedet for 45 ved samme klokkeperiode. Hva er speedup og prosentvis ytelsesøkning?`, a: String.raw`$45/36=1{,}25$. Ytelsen øker med 25 %, og kjøretiden synker med $9/45=20$ %.` },
  ],
  chapters: ['P&H 4.6–4.9', 'P&H 4.10–4.11', 'P&H 4.15–4.16'],
  lectures: ['F7 Samlebåndsprosessorer', 'F8 Datafarer, kontrollfarer og avbrudd', 'F9 Høyytelsesprosessorer og minnehierarki', 'F13 Ønskereprise'],
  exercises: ['Teoretisk øving 5'],
  bookProblems: ['4.16', '4.17', '4.18', '4.22', '4.23', '4.24', '4.25', '4.27', '4.28.1', '4.28.2', '4.30', '4.31'],
}

export default topic

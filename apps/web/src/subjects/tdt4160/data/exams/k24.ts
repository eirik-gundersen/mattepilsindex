import type { Exam } from '../types'

const exam: Exam = {
  id: 'k24',
  title: 'Kontinuasjonseksamen 2024',
  date: '2024-08-07',
  relevance: 2,
  about: '100 p: RISC-V, digitalteknikk, samlebånd, cache og akseleratorer.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098881',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098882',
  },
  sections: [
    {
      num: '1',
      title: 'RISC-V instruksjoner',
      context: String.raw`Startverdi i oppgave 1.2.

${'```'}
t4 = 0x10000000
${'```'}`,
      problems: [
        {
          id: '1.1',
          points: 5,
          topic: '2',
          kind: 'forklar',
          q: String.raw`Hva gjør instruksjonen add t3, t1, t2? Gjør alle nødvendige antagelser.`,
          answer: String.raw`Legger sammen verdiene i t1 og t2 og lagrer summen i t3.`,
          explain: String.raw`RISC-V skriver add med destinasjonen først og de to kildene etterpå. Resultatet lagres med registerets bitbredde.`,
        },
        {
          id: '1.2',
          points: 5,
          topic: '2',
          kind: 'forklar',
          q: String.raw`Hva gjør instruksjonen lw t5, 4(t4)? Verdien i t4 er 0x10000000. Gjør alle nødvendige antagelser.`,
          answer: String.raw`Laster det 32-bits ordet på adresse 0x10000004 fra minnet til t5.`,
          explain: String.raw`
1. Les grunnadressen i t4 og legg til konstanten 4. Minnet er byteadresserbart, så adressen blir 0x10000004.
2. Les ordet på den adressen. Det er ordets verdi som lagres i t5.

Det ble ikke delt ut en instruksjonssettspesifikasjon. I praksis ga faglærer full uttelling til kandidater som viste at de forstod forskjellen på adresse og verdi. Faktiske feil kunne gi trekk også når de lå utenfor det oppgaven spurte om.`,
        },
        {
          id: '1.3',
          points: 5,
          topic: '2',
          kind: 'forklar',
          q: String.raw`Hva gjør instruksjonen beq t3, t5, x? Gjør alle nødvendige antagelser.`,
          answer: String.raw`Anta at x er en merkelapp for en instruksjonsadresse. Hvis t3 og t5 har lik verdi, kjøres instruksjonen på adressen x som neste instruksjon. Ved ulike verdier fortsetter programmet på adressen til beq + 4.`,
          explain: String.raw`Sammenlikn først de to registerverdiene. Assembleren koder hoppmålet som avstanden fra beq til merkelappen. Ved ulikhet fortsetter utføringen fire byte videre, siden beq er 32 bit bred.`,
        },
      ],
    },
    {
      num: '2',
      title: 'Digitalteknikk',
      context: String.raw`Systemet består av en CPU, to uavhengige minneenheter (SRAM 1 og SRAM 2) og en LED. CPUen har et 8-bits register Adresse og et 2-bits register Les. Bit 0 er minst signifikant i begge registrene.

- Adresse[3:0] går til de fire adresseinngangene på SRAM 1. Les[0] styrer Enable på SRAM 1.
- Adresse[7:4] går til de fire adresseinngangene på SRAM 2. Les[1] styrer Enable på SRAM 2.
- Hvert minne svarer når dets Enable (1 bit) er logisk høy. Figuren lar implementasjonen av databussen være åpen.
- Adresse[7] og Adresse[3] går også til en AND-port med 1-bits utgang. Utgangen går gjennom en inverter til LEDens 1-bits styreinngang. LEDen lyser ved logisk høy inngang.

| Adresse | Verdi i SRAM 1 | Verdi i SRAM 2 |
|---|---|---|
| 0 | 14 | 58 |
| 1 | 22 | 61 |
| 2 | 43 | 68 |
| 3 | 8 | 96 |
| 4 | 60 | 65 |
| 5 | 96 | 82 |
| 6 | 64 | 12 |
| 7 | 46 | 45 |
| 8 | 81 | 61 |
| 9 | 91 | 17 |
| 10 | 71 | 52 |
| 11 | 33 | 99 |
| 12 | 57 | 36 |
| 13 | 35 | 31 |
| 14 | 68 | 13 |
| 15 | 59 | 94 |`,
      problems: [
        {
          id: '2.1',
          points: 8,
          topic: '3',
          kind: 'svar',
          q: String.raw`Fyll inn følgende tabell. Det blir gitt to poeng per riktig svar og 0 poeng for feil svar.`,
          fields: [
            { row: '00110011, les 01', label: 'Verdi på databussen (desimal)', answer: '8' },
            { row: '00110011, les 10', label: 'Verdi på databussen (desimal)', answer: '96' },
            { row: '01001100, les 10', label: 'Verdi på databussen (desimal)', answer: '65' },
            { row: '10011010, les 01', label: 'Verdi på databussen (desimal)', answer: '71' },
          ],
          explain: String.raw`
1. Les = 01 velger SRAM 1 og de fire lave adressebitene. Les = 10 velger SRAM 2 og de fire høye adressebitene.
2. For første og andre rad er de relevante bitene 0011 (adresse 3). Slå opp 8 i SRAM 1 og 96 i SRAM 2.
3. Tredje rad bruker 0100 (adresse 4) i SRAM 2. Fjerde rad bruker 1010 (adresse 10) i SRAM 1. Oppslagene gir 65 og 71.

Hver riktig rad gir to poeng.`,
        },
        {
          id: '2.2',
          points: 6,
          topic: '3',
          kind: 'forklar',
          q: String.raw`Hvordan ville du implementert databussen i dette systemet? Angi en fordel og en ulempe med implementasjonen din.`,
          answer: String.raw`**Delt buss:** La begge minnene bruke ett felles sett datalinjer med logikk som sikrer at maksimalt ett minne driver bussen om gangen. Fordelen er færre ledninger og eventuelt færre mottaksregistre. Ulempen er at bare én overføring kan skje om gangen, og Les = 11 må håndteres, for eksempel ved å gi ett av minnene prioritet.

**To uavhengige busser:** Gi hvert minne sine egne datalinjer inn til CPUen. Da kan begge svare ved Les = 11, med mulighet for høyere gjennomstrømning. Det krever flere ledninger og eventuelt flere registre.`,
          explain: String.raw`Velg én løsning og knytt fordelen og ulempen til om minnene kan overføre samtidig. Sensor godtar alle faglig begrunnede løsninger.`,
        },
        {
          id: '2.3',
          points: 6,
          topic: '3',
          kind: 'svar',
          q: String.raw`Når lyser LEDen?`,
          answer: String.raw`LEDen lyser når $\neg(a_7 \land a_3)=1$, der $a_i$ er bit $i$ i Adresse. Fra mest til minst signifikant bit er mønstrene 0XXX0XXX, 1XXX0XXX og 0XXX1XXX. X kan være 0 eller 1.`,
          explain: String.raw`Følg signalet gjennom AND-porten og inverteren. AND gir 1 bare når begge inngangene er 1. Inverteren gjør da LED-signalet til 0.

| a₇ | a₃ | AND | LED |
|---|---|---|---|
| 0 | 0 | 0 | 1 |
| 0 | 1 | 0 | 1 |
| 1 | 0 | 0 | 1 |
| 1 | 1 | 1 | 0 |`,
        },
      ],
    },
    {
      num: '3',
      title: 'Mikroarkitektur',
      context: String.raw`Figuren viser en samlebåndsarkitektur med fem steg. Mellom stegene ligger samlebåndsregistrene IF/ID, ID/EX, EX/MEM og MEM/WB i den rekkefølgen. IF bruker PC og instruksjonshurtigbufferet, ID leser registerfila, EX bruker ALU, MEM har datahurtigbufferet og WB skriver i registerfila. Registerfila i ID og WB er én fysisk registerfil. WB skriver i første halvdel av klokkesykelen, og ID leser i andre halvdel. Figuren er en skisse uten signalnavn, multipleksere eller instruksjonsfelt.

Anta følgende program. Registeret zero leses alltid som 0.

${'```'}
I1    addi t1, zero, 8
I2    addi t2, t1, 2
I3    addi t3, zero, 5
I4    addi t4, t3, 5
I5    add t5, t2, t4
${'```'}`,
      problems: [
        {
          id: '3.1',
          points: 5,
          topic: '5',
          kind: 'svar',
          q: String.raw`Hva skal registerverdiene være når programmet har kjørt? Vi gir 1 poeng for korrekt svar og 0 poeng for feil svar.`,
          fields: [
            { label: 't1', answer: '8' },
            { label: 't2', answer: '10' },
            { label: 't3', answer: '5' },
            { label: 't4', answer: '10' },
            { label: 't5', answer: '20' },
          ],
          explain: String.raw`I1 gir $0 + 8 = 8$ i t1, så I2 gir $8 + 2 = 10$ i t2. I3 gir $0 + 5 = 5$ i t3, så I4 gir $5 + 5 = 10$ i t4. I5 legger sammen t2 og t4 og gir $10 + 10 = 20$ i t5.`,
        },
        {
          id: '3.2',
          points: 5,
          topic: '5',
          kind: 'svar',
          q: String.raw`Hvilke avhengigheter har programmet?`,
          answer: String.raw`
- I2 er avhengig av I1 gjennom t1.
- I4 er avhengig av I3 gjennom t3.
- I5 er avhengig av I2 gjennom t2 og I4 gjennom t4. Dermed er I5 også indirekte avhengig av I1 og I3.`,
          explain: String.raw`Se på hvert register en instruksjon leser, og finn hvilken instruksjon som sist skrev det. Sensor ser etter avhengigheter i programmet. Om en avhengighet blir en datafare, avhenger av arkitekturen.`,
        },
        {
          id: '3.3',
          points: 10,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Hva må man gjøre i samlebåndsarkitekturen for å garantere at programmet utføres korrekt? Gi et eksempel på hvordan løsningen din vil fungere for de to første instruksjonene i programmet.`,
          answer: String.raw`Detekter datafarene og stans den avhengige instruksjonen til produsenten har skrevet den nye verdien til registerfila. For I1 og I2 må I2 vente to sykler. Da kan I2 lese t1 i ID i sykel 5, etter at I1 har skrevet t1 i WB i første halvdel av samme sykel.

| Instruksjon | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| I1 | IF | ID | EX | MEM | WB | | | |
| I2 | | IF | Venter | Venter | ID | EX | MEM | WB |`,
          explain: String.raw`Uten stans ville I2 lest t1 i sykel 3, før I1 skriver i sykel 5. Hold I2 tilbake til sykel 5. De to halvsyklene gjør skriving og lesing av t1 mulig i samme sykel. Med senere synlig skriving ville I2 måtte vente én sykel til.

Sensor vurderer 3.3 og 3.4 samlet når kandidaten har gitt en relevant forklaring under den andre deloppgaven.`,
        },
        {
          id: '3.4',
          points: 10,
          topic: '5',
          kind: 'forklar',
          q: String.raw`Velg en maskinvareteknikk som kan hjelpe samlebåndsarkitekturen over til å oppnå høyere ytelse og forklar kort hvordan den virker. Gi et eksempel på hvordan løsningen din vil fungere for de to første instruksjonene i programmet.`,
          answer: String.raw`Bruk videresending (forwarding). Resultatet fra I1 ligger i EX/MEM etter sykel 3. Når I2 trenger t1 i EX i sykel 4, velger en operandmuks den nye verdien fra EX/MEM. I2 kan da bruke t1 = 8 uten stans.

| Instruksjon | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| I1 | IF | ID | EX | MEM | WB | |
| I2 | | IF | ID | EX | MEM | WB |`,
          explain: String.raw`Videresendingslogikken sjekker om en eldre instruksjon i et senere steg er i ferd med å skrive til et av kilderegistrene til instruksjonen i EX. Den velger den nyeste tilgjengelige verdien. I2 leser t1 fra registerfila i sykel 3, men bruker I1-resultatet som ALU-operand i sykel 4. I1 skriver først til registerfila i sykel 5.

Videresending er teknikken sensorveiledningen sikter til. Andre faglig begrunnede ytelsesforbedringer godtas. Deloppgaven vurderes sammen med 3.3.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Minnesystemer',
      problems: [
        {
          id: '4.1',
          points: 4,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Hvorfor har datamaskiner et minnehierarki og hvorfor virker det?`,
          answer: String.raw`Et minnehierarki gir inntrykk av ett stort og raskt minne. Små, raske nivåer nær prosessoren holder data som sannsynligvis vil brukes snart, mens større og langsommere nivåer gir kapasitet.

Det virker fordi programmer ofte har lokalitet i tid, der samme adresse brukes flere ganger innen kort tid, og lokalitet i rom, der nærliggende adresser brukes kort tid etter hverandre.`,
          explain: String.raw`Sensor forventer en forklaring av begge lokalitetstypene i tillegg til formålet med hierarkiet.`,
        },
        {
          id: '4.2',
          points: 6,
          topic: '6',
          kind: 'svar',
          q: String.raw`Anta et system med ett nivå hurtigbuffer («cache») og hovedminne. Det tar en klokkesykel å hente data i hurtigbufferet og 20 klokkesykler å hente data i minnet. Program A har 90% treffprosent i hurtigbufferet og Program B har en treffprosent på 50%. Hva blir den gjennomsnittlige minneaksesstiden for Program A og B?`,
          fields: [
            { label: 'Program A (klokkesykler)', answer: '3' },
            { label: 'Program B (klokkesykler)', answer: '11' },
          ],
          explain: String.raw`
1. Treff koster 1 sykel. Ved bom sjekkes hurtigbufferet først, så koster det ytterligere 20 sykler å gå til hovedminnet. Totalt koster en bom 21 sykler.
2. Program A har 90 % treff og 10 % bom. Det gir $0{,}90 \cdot 1 + 0{,}10 \cdot 21 = 3$ sykler.
3. Program B har 50 % treff og 50 % bom. Det gir $0{,}50 \cdot 1 + 0{,}50 \cdot 21 = 11$ sykler.

Sensor gir redusert uttelling hvis man utelater den første hurtigbufferaksessen ved bom. Da får man feilaktig 2,9 og 10,5 sykler.`,
        },
        {
          id: '4.3',
          points: 5,
          topic: '6',
          kind: 'forklar',
          q: String.raw`Når trenger et hurtigbuffer en «replacement policy»? Beskriv en vanlig «replacement policy».`,
          answer: String.raw`En erstatningsstrategi trengs ved bom når den nye blokka kan plasseres i flere linjer og alle aktuelle linjer er opptatt. Det gjelder settassosiative og fullassosiative hurtigbuffere. I et direktetilordnet hurtigbuffer er plasseringen bestemt av adressen.

En vanlig strategi er Least Recently Used (LRU). Den kaster ut blokka som det har gått lengst tid siden sist ble aksessert, blant blokkene som kan erstattes.`,
          explain: String.raw`Finn først settet blokka kan legges i. Bruk en ledig linje hvis det finnes. Når settet er fullt, velger LRU den linjen som har eldst siste bruk.`,
        },
      ],
    },
    {
      num: '5',
      title: 'Akseleratorer',
      context: String.raw`Odd Rune har fått seg ny jobb og vil imponere sin nye arbeidsgiver. Han ser for seg å oppnå dette gjennom å akselerere bedriftens viktigste dataprogrammer, men det har gått over et halvt år siden han foreleste om akseleratorer. Han trenger derfor hjelp av deg.

| Enhet | Beregningsytelse | Eget minne | Båndbredde til eget minne |
|---|---|---|---|
| CPU | 2 GOps/s | 256 GB | 32 GB/s |
| Akselerator | 10 GOps/s | 40 GB | 512 GB/s |

CPUen og akseleratoren har hvert sitt dedikerte, ikke-koherente minne. Bussene til hvert sitt minne er toveis, og det går en toveis buss på 4 GB/s mellom CPUen og akseleratoren. En operasjon tilsvarer en instruksjon på CPUen. Akseleratoren implementerer operasjonene med spesialisert maskinvare og har fem ganger så høy beregningsytelse.

Datasettet ligger i CPU-minnet ved oppstart. Ved bruk av akseleratoren må datasettet først overføres til akseleratorminnet. Når datasettet er på plass, kan programmet starte. Etter beregningen må resultatet overføres til CPU-minnet.

| Parameter | Program C | Program D |
|---|---|---|
| Datasett | 8 GB | 2 GB |
| Operasjoner per byte | 10 Ops/B | 0,5 Ops/B |
| Størrelse på utdata | 1 GB | 1 GB |`,
      problems: [
        {
          id: '5.1',
          points: 10,
          topic: '7',
          kind: 'forklar',
          q: String.raw`Hvordan kan Odd Rune oppnå lavest mulig kjøretid på Program C? Gjør alle nødvendige antagelser.`,
          answer: String.raw`Kjør Program C på akseleratoren. Kjøretiden blir 10,25 s inkludert overføringer, mot 40 s på CPUen. Det gir omtrent 3,9 ganger så høy ytelse.`,
          explain: String.raw`
1. Programmet krever $8\,\text{GB} \cdot 10\,\text{Ops/B} = 80\,\text{GOps}$. Anta at lokal minneoverføring og beregning kan overlappe, at datasettet leses én gang, og at maksimale rater kan oppnås.
2. På CPUen tar lokal lesing $8/32 = 0{,}25$ s. Beregningen tar $80/2 = 40$ s, som bestemmer kjøretiden.
3. På akseleratoren tar lokal lesing $8/512 \approx 0{,}016$ s og beregningen $80/10 = 8$ s. Beregningen dominerer også om lokal skriving av utdata regnes med.
4. Bussen mellom CPU og akselerator er tregest. Kopiering inn tar $8/4 = 2$ s og kopiering ut $1/4 = 0{,}25$ s. Med separate kopieringsfaser blir tiden $2 + 8 + 0{,}25 = 10{,}25$ s.

Sensor godtar andre gode faglige resonnementer med begrunnede antakelser. Amdahls lov forklarer hvorfor den totale forbedringen er mindre enn fem ganger. Kopieringen får ingen del av ytelsesgevinsten for selve beregningen.`,
        },
        {
          id: '5.2',
          points: 10,
          topic: '7',
          kind: 'forklar',
          q: String.raw`Hvordan kan Odd Rune oppnå lavest mulig kjøretid på Program D? Gjør alle nødvendige antagelser.`,
          answer: String.raw`Kjør Program D på CPUen. Den bruker 0,50 s, mens akseleratoren bruker 0,85 s inkludert overføringer.`,
          explain: String.raw`
1. Programmet krever $2\,\text{GB} \cdot 0{,}5\,\text{Ops/B} = 1\,\text{GOp}$. Bruk samme antakelser om overlapp av lokal minneoverføring og beregning som i 5.1.
2. På CPUen tar lokal lesing $2/32 = 0{,}0625$ s og beregningen $1/2 = 0{,}50$ s. På akseleratoren tar lokal lesing $2/512 \approx 0{,}004$ s og beregningen $1/10 = 0{,}10$ s. Beregningen bestemmer tiden i begge tilfeller, også om lokal skriving av utdata regnes med.
3. Kopiering av datasett og resultat tar henholdsvis $2/4 = 0{,}50$ s og $1/4 = 0{,}25$ s over den tregeste bussen. Da blir totalen $0{,}50 + 0{,}10 + 0{,}25 = 0{,}85$ s på akseleratoren.

Program D har lavere operasjonsintensitet, så den sparte beregningstiden dekker ikke kopieringstiden. Sensor ser gjerne at kandidaten forklarer dette med Amdahls lov og godtar faglig begrunnede alternativer.`,
        },
      ],
    },
  ],
}

export default exam

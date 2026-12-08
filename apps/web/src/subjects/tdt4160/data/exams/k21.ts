import type { Exam } from '../types'

const ramContext = String.raw`Figuren under viser deler av buss for et mikroprosessorsystem. Det er to RAM-brikker (RAM 1 og RAM 2) og én sensor. RAM-brikkene og sensoren har et aktivt høyt (logisk 1) Chip Enable (CE)-signal. Det er fire adresselinjer (A[3:0]) og seksten datalinjer (D[15:0]) samt Read- og Write-signal som alle er koblet til mikroprosessorsystemet.

A0–A3 går til adresseinngangene på begge RAM-brikkene, til S0–S3 på begge 16-til-1-multiplekserne og til sensorens adressedekoder X. Adresseverdien j velger inngang ij. MUX 1 styrer CE på RAM 1, MUX 2 styrer CE på RAM 2, og X styrer CE på sensoren. Begge RAM-brikkene har Read og Write. Sensoren har Read.

| Enhet | Adresser (heksadesimal) | Datalinjer |
|---|---|---|
| RAM 1 | 0x7–0x9 | D[15:0] |
| RAM 2 | 0xA–0xF | D[7:0] |
| Sensor | 0x5 | D[7:0] |

Oppgave 1 gir til sammen 10 poeng for i og ii. I oppgave 2 er de fire kretsene i figuren koblet slik:

| Krets | Port | Inverterte innganger |
|---|---|---|
| A | AND | A3 og A1 |
| B | AND | A2 og A0 |
| C | NOR | A3 og A1 |
| D | NAND | A3 og A1 |`

const fsmContext = String.raw`Tilstandsmaskina har tre inngangssignal (i2, i1 og i0), én utgang (X) og én klokkeinngang (CLK). I deloppgave a lagrer to D-vipper Q1 og Q0. De har felles klokke og oppdateres samtidig. I uttrykkene under betyr ¬ NOT, ∧ AND og ∨ OR.

| Signal | Krets i deloppgave a |
|---|---|
| D0 | (¬Q1 ∧ ¬Q0 ∧ ¬i2 ∧ ¬i1 ∧ i0) ∨ (Q1 ∧ ¬Q0 ∧ i2 ∧ ¬i1 ∧ ¬i0) |
| D1 | (¬Q1 ∧ Q0 ∧ ¬i2 ∧ i1 ∧ ¬i0) ∨ (Q1 ∧ ¬Q0 ∧ i2 ∧ ¬i1 ∧ ¬i0) |
| X | Q1 ∨ Q0 |

I deloppgave b driver én D-vippe utgangen X. D-inngangen får (¬i2 ∧ ¬i1 ∧ i0) ∨ (i2 ∧ ¬i1 ∧ ¬i0) ∨ (¬i2 ∧ i1 ∧ ¬i0). Vippa tar inn verdien på klokkeflanken.`

const ijvmContext = String.raw`Bruk vedlagte IJVM-diagram og figurer, samt tilgjengelig informasjon i oppgaveteksten til å løse oppgavene. Tabellen under viser deler av control store for et fiktivt instruksjonssett. Bruk informasjonen som er gjort tilgjengelig til å svare på spørsmålene. Blanke felt er ikke nødvendige for å svare på spørsmålene.

| Control store-adresse | Next_Address | JAM | ALU | C | MEM | B-buss |
|---|---|---|---|---|---|---|
| 0 0100 1111 | 0 0000 0000 | 000 | 00111100 | 100000010 | 000 | 0001 |
| 0 0101 0000 | 0 0101 0001 | 000 | | | | |
| 0 0101 0001 | 0 0101 0010 | 000 | | | | |
| 0 0101 0010 | 0 0101 0011 | 000 | | | | |
| 0 0101 0011 | 0 0000 0000 | 000 | | | | |
| 0 0101 0100 | 0 0000 0000 | 000 | | | | |
| 0 0101 0101 | 0 0101 0110 | 000 | | | | |
| 0 0101 0110 | 0 0101 0111 | 000 | | | | |
| 0 0101 0111 | 0 0000 0000 | 000 | | | | |
| 0 0101 1000 | 0 0101 1001 | 001 | 00011000 | 000000000 | 000 | 1011 |
| 0 0101 1001 | 0 0000 0000 | 000 | 00111001 | 100000000 | 000 | 1100 |
| 0 0101 1010 | 0 0101 1011 | 000 | | | | |
| 0 0101 1011 | 0 0101 1101 | 000 | | | | |
| 0 0101 1100 | 0 0101 1101 | 000 | | | | |
| 0 0101 1101 | | 000 | | | | |
| 1 0101 1000 | 0 0000 0000 | 000 | | | | |
| 1 0101 1001 | 1 0101 1010 | 000 | | | | |
| 1 0101 1010 | 1 0101 1011 | 000 | | | | |
| 1 0101 1011 | 0 0000 0000 | 000 | | | | |
| 1 0101 1100 | 1 0101 1100 | 000 | | | | |

**IJVM-vedlegget.** Mikroprogramtelleren MPC velger ett av 512 ord à 36 bit i kontrollminnet. Ordet går til mikroinstruksjonsregisteret MIR. Instruksjonen starter på mikroadressen gitt av opCode, med høyeste bit lik 0. Adresse 0 er felles inngang for neste instruksjon.

| Felt (fra mest til minst signifikant) | Bredde | Betydning |
|---|---|---|
| Next_Address | 9 | Utgangspunkt for neste MPC |
| JAM | 3 | JMPC, JAMN, JAMZ. JMPC OR-er MBR inn i de åtte laveste bitene. JAMN og JAMZ OR-er henholdsvis N og Z inn i høyeste bit når de er aktivert. |
| ALU | 8 | SLL8, SRA1, F0, F1, ENA, ENB, INVA, INC. De to første bitene styrer skift etter ALU-en. |
| C | 9 | Skrivetillatelser i rekkefølgen H, OPC, TOS, CPP, LV, SP, PC, MDR, MAR |
| MEM | 3 | WRITE, READ, FETCH |
| B | 4 | Velger B-busskilde: 0=MDR, 1=PC, 2=MBR, 3=MBRU, 4=SP, 5=LV, 6=CPP, 7=TOS, 8=OPC, 9–15=ingen |

H driver A-inngangen til ALU-en. B-feltet dekodes til én kilde på B-bussen. ALU-en setter N og Z. Resultatet går gjennom skifteren til C-bussen, og alle registrene med C-bit lik 1 kan ta inn resultatet samtidig. MAR og MDR brukes til dataaksess, PC og MBR til instruksjonshenting. Ved fallende klokkeflanke lastes neste MIR, så settes styresignalene, H og B driver ALU-en, og skifterens resultat forplanter seg til C-bussen. Registrene lastes på stigende flanke.

| F0 F1 ENA ENB INVA INC | ALU-funksjon før skift |
|---|---|
| 011000 | A |
| 010100 | B |
| 011010 | ¬A |
| 101100 | ¬B |
| 111100 | A + B |
| 111101 | A + B + 1 |
| 111001 | A + 1 |
| 110101 | B + 1 |
| 111111 | B − A |
| 110110 | B − 1 |
| 111011 | −A |
| 001100 | A AND B |
| 011100 | A OR B |
| 010000 | 0 |
| 110001 | 1 |
| 110010 | −1 |

Oppgave 10 gir til sammen 6 poeng for i og ii.`

const mandaraxContext = String.raw`Tips: Les gjennom hele oppgaven før du starter.

Mandarax er en svært enkel prosessor. Mandarax har én «load», én «store», åtte ALU-instruksjoner og noen spesialinstruksjoner, inkludert NOP-instruksjonen og tre flytkontrollinstruksjoner (flow control instructions). Instruksjonsformatet for instruksjonene i instruksjonssettet er vedlagt. Alle registre og busser er 32-bit. Det er 32 generelle registre tilgjengelig. Prosessoren har en Harvard-arkitektur. Bruk vedlegg og tilgjengelig informasjon til å løse oppgaven.

I et forsøk på å skrive en prosedyre som legger sammen alle elementene i et array i minnet, er antall elementer gitt som parameter i register 8 (R8). Adressen til første element er gitt av innholdet i register 9 (R9). Ved retur skal resultatet ligge i register 10 (R10).

| Register | Startverdi |
|---|---|
| R0 | 0x0000 0000 |
| R1 | 0x0001 0001 |
| R8 | 0x0000 0004 |
| R9 | 0xFFFF 0000 |

| Adresse i dataminnet | Data |
|---|---|
| 0xFFFF 0000 | 0x00 00 00 01 |
| 0xFFFF 0001 | 0x00 00 00 02 |
| 0xFFFF 0002 | 0x00 00 00 03 |
| 0xFFFF 0003 | 0x00 00 00 04 |
| 0xFFFF 0004 | 0x00 00 00 00 |
| 0xFFFF 0005 | 0x00 00 00 05 |
| 0xFFFF 0007 | 0x00 00 00 06 |
| 0xFFFF 0008 | 0x00 00 00 07 |
| 0xFFFF 0009 | 0x00 00 00 08 |

Følgende pseudokode viser forsøket på å skrive denne prosedyren. Kodesnutten starter på adresse 0000 FFFF i programminnet.

${'```'}
0x0000 FFFF: DEC R8, R8
0x0001 0000: CP R10, R0
0x0001 0001: LOAD R16, R9
0x0001 0002: ADD R10, R10, R16
0x0001 0003: INC R9, R9
0x0001 0004: INC R8, R8
0x0001 0005: BZ R1
0x0001 0006: RT
${'```'}

**Instruksjonssettet i vedlegget.** LOAD Ri, Rj leser ordet på adressen i Rj inn i Ri. STORE Ri, Rj skriver Ri til adressen i Rj. ADD, NAND, OR og MUL bruker to kilderegistre, mens INV, INC og DEC bruker ett. Disse setter Z når resultatet er 0. CMP Ri, Rj setter Z ved likhet. CP Ri, Rj kopierer Rj til Ri. MOVC laster en konstant. NOP gjør ingenting. BZ Ri setter PC til Ri ved Z = 1, BNZ Ri ved Z = 0. RT returnerer til kalleren.

| Instruksjon | Bit 31–24 | Bit 23–16 | Bit 15–8 | Bit 7–0 |
|---|---|---|---|---|
| LOAD, STORE, CP | opCode | Ri | Rj | DC |
| ALU, to kilder | opCode | Ri | Rj | Rk |
| ALU, én kilde eller CMP | opCode | Ri | Rj | DC |
| NOP, RT | opCode | DC | DC | DC |
| MOVC | opCode | Ri | konstant (høy byte) | konstant (lav byte) |
| BZ, BNZ | opCode | Ri | DC | DC |

Oppgave 11 gir til sammen 20 poeng for i–iii.`

const exam: Exam = {
  id: 'k21',
  title: 'Kontinuasjonseksamen 2021',
  date: '2021-08-09',
  relevance: 3,
  about: 'Hjemmeeksamen: flervalg, utfylling, IJVM og Mandarax.',
  links: {
    questions: 'https://ntnu.instructure.com/courses/24542/files/1098896',
    solution: 'https://ntnu.instructure.com/courses/24542/files/1098897',
  },
  sections: [
    {
      num: '1',
      title: 'Kombinatorisk digital logikk',
      context: ramContext,
      problems: [
        {
          id: '1.i',
          topic: '3',
          kind: 'svar',
          q: String.raw`Angi hvilket 16-bit mønster som må påtrykkes datainngangene (i15 – i0) på MUX 1 for å oppfylle det ønskede adresseområdet for RAM 1 i adresserommet. Angi svaret på binær form i følgende rekkefølge i15i14i13…i2i1i0, f.eks. 0000000010101010. Angi bare verdier for et 16-bit ord, uten mellomrom.`,
          fields: [
            { label: 'MUX 1', answer: '0000001110000000' },
          ],
          explain: String.raw`Sett i7, i8 og i9 til 1 og alle andre innganger til 0. Da blir CE høy bare ved adressene 0x7, 0x8 og 0x9.`,
        },
        {
          id: '1.ii',
          topic: '3',
          kind: 'svar',
          q: String.raw`Angi hvilket 16-bit mønster som må påtrykkes datainngangene (i15 – i0) på MUX 2 for å oppfylle det ønskede adresseområdet for RAM 2 i adresserommet. Angi svaret på binær form i følgende rekkefølge i15i14i13…i2i1i0, f.eks. 0000000010101010. Angi bare verdier for et 16-bit ord, uten mellomrom.`,
          fields: [
            { label: 'MUX 2', answer: '1111110000000000' },
          ],
          explain: String.raw`0xA–0xF velger inngangene i10–i15. Sett disse til 1 og resten til 0.`,
        },
        {
          id: '2',
          points: 5,
          topic: '3',
          kind: 'flervalg',
          q: String.raw`Adressedekodingslogikken for sensoren er i boksen X. Sensoren skal ha adresse 0x5. Angi hvilken av de skisserte løsningene i figuren under som vil oppfylle kravet om adresse 0x5 for sensoren.`,
          choices: [
            { text: 'A oppfyller kravet om adresse 0x5 for sensoren', correct: true },
            { text: 'B oppfyller kravet om adresse 0x5 for sensoren', correct: false },
            { text: 'C oppfyller kravet om adresse 0x5 for sensoren', correct: false },
            { text: 'D oppfyller kravet om adresse 0x5 for sensoren', correct: false },
            { text: 'Ingen av løsningene oppfyller kravet om adresse 0x5 for sensoren', correct: false },
            { text: 'Alle alternativene oppfyller kravet om adresse 0x5 for sensoren', correct: false },
          ],
          answer: String.raw`A oppfyller kravet om adresse 0x5 for sensoren.`,
          explain: String.raw`0x5 er 0101, så CE må være ¬A3 ∧ A2 ∧ ¬A1 ∧ A0. Figuren viser dette som A. Løsningsforslagets svarlinje sier A og forklaringen har en bokstavfeil.`,
        },
        {
          id: '3',
          points: 5,
          topic: '3',
          kind: 'svar',
          q: String.raw`Hva er den totale mengden byte som er tilgjengelig for systemet (totalt antall byte som kan leses/skrives i RAM 1 og RAM 2 til sammen)?`,
          fields: [
            { label: 'Svar (byte)', answer: '12' },
          ],
          explain: String.raw`RAM 1 har tre adresser med to byte per adresse. RAM 2 har seks adresser med én byte per adresse. Summen er 3 × 2 + 6 × 1 = 12 byte.`,
        },
      ],
    },
    {
      num: '4',
      title: 'Sekvensiell digital logikk',
      context: fsmContext,
      problems: [
        {
          id: '4',
          points: 10,
          topic: '4',
          kind: 'svar',
          q: String.raw`Det påtrykkes en sekvens av fem trebits inngangssignal (i2,i1,i0): 000, 001, 010, 100 og 000 til slutt. Tilstandsmaskina er i tilstand 0 (Q1 = 0 og Q0 = 0) før første bitmønster i sekvensen. Hva slags bitsekvens vil tilstandsmaskina produsere på utgang X for denne gitte sekvensen av inngangssignal? Gå ut fra at alle tidskrav for klokke og forsinkelser er oppfylt.

Fyll inn sekvensen for X, første inngangsmønster lengst til venstre. Pass på å bare bruke «1» og «0» uten mellomrom (for eksempel slik: 01011).`,
          fields: [
            { label: 'X', answer: '01110' },
          ],
          explain: String.raw`Etter hver klokkeflanke blir Q1Q0 henholdsvis 00, 01, 10, 11 og 00. X er OR av de to tilstandsbitene.`,
        },
        {
          id: '5',
          points: 4,
          topic: '4',
          kind: 'svar',
          q: String.raw`Figuren viser et forsøk på å konstruere en alternativ innmat for tilstandsmaskinen. Hvilken sekvens av bit vil denne alternative kretsen produsere hvis samme sekvens som i forrige oppgave blir brukt (000, 001, 010, 100 og 000 til slutt)?

Fyll inn sekvensen for X, første inngangsmønster lengst til venstre. Pass på å bare bruke «1» og «0» uten mellomrom (for eksempel slik: 01011).`,
          fields: [
            { label: 'X', answer: '01110' },
          ],
          explain: String.raw`D-inngangen er 1 ved 001, 010 og 100. Etter hver klokkeflanke gjengir X verdien fra D.`,
        },
        {
          id: '6',
          points: 6,
          topic: '4',
          kind: 'forklar',
          q: String.raw`Er de to versjonene av innmat i deloppgave a og b kompatible (lik funksjonalitet)? Forklar hvorfor, eventuelt hvorfor ikke.`,
          answer: String.raw`Nei. Kretsene gir ulik utgang for enkelte inngangssekvenser.`,
          explain: String.raw`I a avhenger neste tilstand av både nåværende tilstand og inngang. I b beregnes D bare fra inngangene. Med sekvensen 000, 010, 001, 100, 000 gir a ut 00100 og b ut 01110.`,
        },
      ],
    },
    {
      num: '7',
      title: 'Mikroarkitektur (IJVM)',
      context: ijvmContext,
      problems: [
        {
          id: '7',
          points: 10,
          topic: '4',
          kind: 'svar',
          q: String.raw`Tre instruksjoner: INST1 med opCode 0x50, INST2 med opCode 0x55 og INST3 med opCode 0x5A er vist i tabellen. Finn antall mikroinstruksjoner som utgjør hver av disse instruksjonene.`,
          fields: [
            { label: 'INST1', answer: '4' },
            { label: 'INST2', answer: '3' },
            { label: 'INST3', answer: '3' },
          ],
          explain: String.raw`Start på opCode og følg Next_Address. INST1 går gjennom 0x050–0x053, INST2 gjennom 0x055–0x057, og INST3 gjennom 0x05A, 0x05B og 0x05D.`,
          outOfScope: 'IJVM og mikroprogrammert kontroll fra tidligere pensum.',
        },
        {
          id: '8',
          points: 8,
          topic: '4',
          kind: 'svar',
          q: String.raw`Instruksjonen INST4 har opCode 0x58. Denne instruksjonen har to alternative stier i mikroinstruksjonsprogrammet. Hva er antall instruksjoner i de to mulige programstiene?`,
          fields: [
            { label: 'Korteste sti', answer: '2' },
            { label: 'Lengste sti', answer: '4' },
          ],
          explain: String.raw`Korteste sti er 0x058 → 0x059 → 0x000, altså 2 før retur. Tabellen gir 0x058 → 0x159 → 0x15A → 0x15B → 0x000 på lengste sti. Det er 4 før retur fordi 0x15B også utføres.

Løsningsforslaget oppgir 3 for lengste sti.`,
          outOfScope: 'IJVM og mikroprogrammert kontroll fra tidligere pensum.',
        },
        {
          id: '9',
          points: 6,
          topic: '4',
          kind: 'forklar',
          q: String.raw`Instruksjonen INST4 har opCode 0x58. Hva må oppfylles for at INST4 skal ta lengste sti, og hva må være oppfylt for at INST4 skal ta korteste sti i mikroprogrammet? Forklar.`,
          answer: String.raw`H = 0 gir lengste sti. H ≠ 0 gir korteste sti.`,
          explain: String.raw`ALU-en velger A, altså H, på adresse 0x058. JAM = 001 aktiverer JAMZ. Når H = 0, settes Z og høyeste bit i neste mikroadresse settes til 1, så neste adresse blir 0x159. Ellers går den til 0x059, som øker H med 1 og returnerer til 0x000.`,
          outOfScope: 'IJVM og mikroprogrammert kontroll fra tidligere pensum.',
        },
        {
          id: '10.i',
          topic: '4',
          kind: 'forklar',
          q: String.raw`Forklar hva mikroinstruksjonen som ligger på control store-adresse 0 0100 1111 gjør. Hvilken ALU-funksjon brukes? Hvilket/hvilke register blir lest? Hvilket/hvilke register blir skrevet til?`,
          answer: String.raw`ALU-en summerer H og PC. Summen skrives til H og MDR.`,
          explain: String.raw`ALU = 00111100 gir A + B uten skift. H er fast A-kilde, B = 0001 velger PC, og C = 100000010 aktiverer skriving til H og MDR. MEM = 000 betyr ingen minneoperasjon.`,
          outOfScope: 'IJVM og mikroprogrammert kontroll fra tidligere pensum.',
        },
        {
          id: '10.ii',
          topic: '4',
          kind: 'forklar',
          q: String.raw`Hva vil skje hvis mikroinstruksjonen på control store-adresse 1 0101 1100 inngår i en instruksjon?`,
          answer: String.raw`Mikroprogrammet går i en evig løkke.`,
          explain: String.raw`Next_Address peker på samme mikroinstruksjon og JAM = 000. MPC får derfor samme adresse for hver sykel.`,
          outOfScope: 'IJVM og mikroprogrammert kontroll fra tidligere pensum.',
        },
      ],
    },
    {
      num: '11',
      title: 'ISA',
      context: mandaraxContext,
      problems: [
        {
          id: '11.i',
          topic: '2',
          kind: 'forklar',
          q: String.raw`Forklar hva hver instruksjon gjør samt resulterende registerverdier for ett pass gjennom kodesnutten.`,
          answer: String.raw`| Instruksjon | Resultat i første gjennomløp |
|---|---|
| DEC R8, R8 | R8 = 0x0000 0003 |
| CP R10, R0 | R10 = 0x0000 0000 |
| LOAD R16, R9 | R16 = 0x0000 0001, ordet ved adressen i R9 |
| ADD R10, R10, R16 | R10 = 0x0000 0001 |
| INC R9, R9 | R9 = 0xFFFF 0001 |
| INC R8, R8 | R8 = 0x0000 0004, Z = 0 |
| BZ R1 | Z = 0, så PC går videre til 0x0001 0006 |
| RT | PC gjenopprettes til returadressen |`,
          explain: String.raw`Den siste INC bestemmer Z før BZ. Dermed tar BZ ikke hoppet og rutinen returnerer med bare første element i R10.`,
          outOfScope: 'Bruker Mandarax-assembly og et eksplisitt Z-flagg.',
        },
        {
          id: '11.ii',
          topic: '2',
          kind: 'forklar',
          q: String.raw`Kodesnutten virker ikke helt som den skal. Hva er feil?`,
          answer: String.raw`R8 økes inne i løkka, og BZ hopper bare ved Z = 1. I det oppgitte eksempelet stopper løkka etter første element.`,
          explain: String.raw`R8 skal angi hvor mange elementer som gjenstår. Den første DEC reduserer antallet allerede før første lasting. Med nedtelling etter hver lasting skal løkka fortsette når det fortsatt er elementer igjen, altså ved Z = 0.`,
          outOfScope: 'Bruker Mandarax-assembly og et eksplisitt Z-flagg.',
        },
        {
          id: '11.iii',
          topic: '2',
          kind: 'forklar',
          q: String.raw`Foreslå hvordan man kan endre kodesnutten for å få en prosedyre som virker som skissert.`,
          answer: String.raw`Bytt den første DEC med NOP, erstatt INC R8, R8 inne i løkka med DEC R8, R8, og bytt BZ R1 med BNZ R1.`,
          explain: String.raw`NOP bevarer adressene. Løkka summerer ett element og trekker fra 1 for hver iterasjon. Med startverdi 4 blir R8 etter hver iterasjon 3, 2, 1, 0, og R10 blir til slutt 10. For å støtte et tomt array kan prosedyren også teste R8 før første LOAD og returnere summen 0 direkte. Løsningsforslaget godtar enhver fungerende retting.`,
          outOfScope: 'Bruker Mandarax-assembly og et eksplisitt Z-flagg.',
        },
      ],
    },
  ],
}

export default exam

// Typene for innholdet i TDT4160. Sidene og LLM-konteksten (../context.ts) leser de samme dataene.
//
// Tekstfelt merket «Md» er en liten markdown (se src/shared/components/Md.tsx):
//   - avsnitt skilles med tom linje
//   - «- » og «1. » er lister, «## » og «### » er overskrifter
//   - |tabeller| med skillelinje |---|---| under overskriftsraden
//   - **fet**, `kode` og $…$ / $$…$$ (KaTeX, på én linje)
//   - kodeblokker med ``` på egne linjer (assembly, adresseformat, tidslinjer); innholdet vises ordrett
// Skriv dem som String.raw`…`, så \ i KaTeX slipper å dobles. Inne i String.raw må ` skrives som \` og ${ som \${.

/** Temaene følger de detaljerte læringsutbyttebeskrivelsene i emnet: T1–T7. */
export type TopicId = '1' | '2' | '3' | '4' | '5' | '6' | '7'

/** Et kontrollspørsmål til et tema. `id` er stabil: den er nøkkelen egenvurderingen lagres på. */
export type Question = {
  /** Kort slug uten «/» og «.», unik innen temaet, f.eks. 'iron-law'. Endres aldri. */
  id: string
  /** Md. Skal kunne besvares uten å se resten av siden. */
  q: string
  /** Md. Kort og eksamensrettet: det sensor vil se. */
  a: string
}

export type Topic = {
  id: TopicId
  title: string
  /** Én setning: hva temaet handler om. */
  short: string
  /** Læringsutbyttet, med egne ord. `id` er 'T2.1' osv. */
  goals: { id: string; title: string; items: string[] }[]
  /** Md. Det viktigste i temaet, komprimert og eksamensrettet. Bruk ## for delene. */
  notes: string
  /** Formler uten $-tegn (KaTeX, vises sentrert). */
  formulas: { name: string; tex: string }[]
  /** Vanlige feil på eksamen. */
  pitfalls: string[]
  /** Kontrollspørsmål med svar. 10–16 per tema. */
  questions: Question[]
  /** Pensum i Patterson & Hennessy, f.eks. 'P&H 2.1–2.12'. */
  chapters: string[]
  /** Forelesninger, f.eks. 'F2 Instruksjonssett 1'. */
  lectures: string[]
  /** Øvinger, f.eks. 'Teoretisk øving 2'. */
  exercises: string[]
  /** Anbefalte oppgaver i boka, slik læringsutbyttedokumentet lister dem, f.eks. '2.4', '2.12'. */
  bookProblems: string[]
}

/**
 * Eksamenene. id er type + år: d = ordinær (desember), k = kontinuasjon.
 * Rekkefølgen her er rekkefølgen på siden (nyeste først).
 */
export const examIds = ['k26', 'd25', 'k25', 'd24', 'k24', 'd23', 'k23', 'd22', 'k22', 'd21', 'k21'] as const
export type ExamId = (typeof examIds)[number]

/**
 * 1: samme pensum og emneansvarlig som nå (fra høsten 2024).
 * 2: samme emneansvarlig, annet pensum (k24).
 * 3: annet pensum og andre emneansvarlige (2021–2023). Nyttig trening, men mindre relevant.
 */
export type Relevance = 1 | 2 | 3

export type Exam = {
  id: ExamId
  /** F.eks. 'Ordinær eksamen 2025' eller 'Kontinuasjonseksamen 2026'. */
  title: string
  /** ISO-dato hvis den står i dokumentet, f.eks. '2025-12-11'. */
  date?: string
  relevance: Relevance
  /** Kort om formen: hjemmeeksamen, flervalg, ISA (ARM/RISC-V), vedlegg. Én eller to setninger. */
  about: string
  /** Lenker til PDF-ene i Canvas (krever innlogging). */
  links: { questions: string; solution: string; attachment?: string }
  sections: Section[]
}

export type Section = {
  /** Nummeret i eksamenssettet, '1', '2', … */
  num: string
  title: string
  /**
   * Md. Alt deloppgavene i seksjonen bygger på: figuren beskrevet i tekst (komponenter, signaler, muxer og hvilken
   * inngang som er 0/1), tabeller, assemblykode, startverdier i registre og minne. Skal være nok til å løse oppgavene
   * uten PDF-en.
   */
  context?: string
  problems: Problem[]
  /**
   * Feltet «Oppgi eventuelle antagelser her» (0 p) som Inspera har etter noen seksjoner. Det er ingen oppgave: ingen
   * fasit, telles ikke og kommer ikke i Øv. `id` er nummeret i settet, og svaret lagres som answers/<eksamen>:<id>.
   */
  assumptions?: { id: string; q: string }
}

export type ProblemKind =
  /** Et svar som kan sjekkes: maskinkode, kontrollsignaler, tall, adresseformat, sykler. */
  | 'svar'
  /** «Forklar hvordan du kom frem til …», «Begrunn …», drøfting. */
  | 'forklar'
  /** Flervalg eller sant/usant. Alternativene står i `choices`. */
  | 'flervalg'

/**
 * Et svarfelt slik eksamen har det i Inspera: navnet foran et lite tekstfelt. Oppgaver med felt får ett tekstfelt per
 * felt i stedet for den store tekstboksen, og fasiten vises ved siden av hvert felt.
 */
export type AnswerField = {
  /** Navnet slik eksamen skriver det, f.eks. 'Opcode', 'Imm[4:0]', 'RegWrite' eller 'Svar'. Endres ikke (svaret lagres på det, se fieldKey). */
  label: string
  /** Fasiten for feltet, kort og ordrett slik den skal skrives inn: '0110011', 'X', '9,5', '0x40D00000'. */
  answer: string
  /**
   * Raden, når eksamen har feltene i en tabell (f.eks. 'Sykel 1' eller 'Offset'). `label` er da kolonnen. Har alle
   * feltene i oppgaven `row`, vises de som en tabell.
   */
  row?: string
}

/** Navnet svaret lagres på: 'Opcode', eller 'Sykel 1 · PCWrite' i en tabell. Unikt innen oppgaven. */
export const fieldKey = (f: AnswerField) => (f.row ? `${f.row} · ${f.label}` : f.label)

const norm = (v: string) => v.toLowerCase().replace(/[\s_]/g, '').replace(/,/g, '.')

/**
 * Om svaret ditt stemmer med fasiten. Mellomrom, store/små bokstaver og komma/punktum teller ikke, `0x` og `0b` kan
 * sløyfes, og en X i fasiten (don't care) godtar hva som helst på den plassen. Desimaltall sammenlignes som tall.
 */
export function matchesFasit(input: string, answer: string) {
  let a = norm(answer)
  let v = norm(input)
  if (v === a) return true
  const prefix = /^0[xb]/.exec(a)?.[0]
  if (prefix) {
    a = a.slice(2)
    if (v.startsWith(prefix)) v = v.slice(2)
  }
  if (/x/.test(a) && v.length === a.length && [...a].every((c, i) => c === 'x' || c === v[i])) return true
  if (a.includes('.') && /^-?\d*\.?\d+$/.test(v) && Number(v) === Number(a)) return true
  return v === a
}

/** Radene og kolonnene i svarfelt med `row`, i rekkefølgen de først står i. Celler uten felt er tomme. */
export function fieldGrid(fields: AnswerField[]) {
  const rows = [...new Set(fields.map((f) => f.row ?? ''))]
  const cols = [...new Set(fields.map((f) => f.label))]
  const cell = (row: string, col: string) => fields.find((f) => (f.row ?? '') === row && f.label === col)
  return { rows, cols, cell }
}

export type Problem = {
  /**
   * Nummeret slik det står i eksamenssettet, f.eks. '1.1'. Har ikke deloppgavene nummer (eldre flervalgssett), bruk
   * '<seksjon>.<n>' i rekkefølge. Unik innen eksamenen. Nøkkelen for status er `<eksamen>:<id>`, f.eks. 'd25:1.1'.
   */
  id: string
  points?: number
  /**
   * Oppgaven bygger på en annen oppgave i samme eksamen, f.eks. «Forklar hvordan du kom frem til svaret i oppgave 1.2»
   * har follows: '1.2'. Den kommer da ikke alene i Øv, men rett under den andre oppgaven.
   */
  follows?: string
  topic: TopicId
  kind: ProblemKind
  /** Md. Oppgaveteksten, ordrett der det går. Det som gjelder flere deloppgaver, står i `Section.context`. */
  q: string
  /** Flervalg: alle alternativene, med riktig(e) merket. */
  choices?: { text: string; correct: boolean }[]
  /**
   * Svarfeltene, i samme rekkefølge som i eksamenssettet. Brukes på alle svar-oppgaver der svaret er ett eller flere
   * korte felt (maskinkode, kontrollsignaler, tall, adresseformat). Feltene står ikke i `q` i tillegg.
   */
  fields?: AnswerField[]
  /** Md. Fasiten slik sensorveiledningen gir den. Kan utelates når `fields` har hele fasiten. */
  answer?: string
  /** Md. Fremgangsmåten steg for steg, og sensors kommentarer om retting. Utelates hvis svaret sier alt. */
  explain?: string
  /** Hvis oppgaven bygger på stoff som ikke er pensum nå: kort hvorfor (f.eks. 'ARM-assembly'). */
  outOfScope?: string
}

/** Oppgavetyper, prioritert etter hvor ofte og hvor tungt de kommer på eksamen. */
export type Tier = 1 | 2 | 3 | 4

export const tierInfo: Record<Tier, { name: string; blurb: string }> = {
  1: { name: 'Må kunne', blurb: 'På hver eksamen siden høsten 2024, og gir mange poeng. Lær dem først.' },
  2: { name: 'Sannsynlig', blurb: 'På de fleste eksamener. Ta dem når nivå 1 sitter.' },
  3: { name: 'Bør gjøre', blurb: 'Kommer innimellom, ofte som én deloppgave.' },
  4: { name: 'Hvis du har tid', blurb: 'Sjelden, eller bare på eldre eksamener.' },
}

/** Øvelser som lager nye oppgaver selv (src/subjects/tdt4160/lib/drill). */
export type DrillId = 'koding' | 'dekoding' | 'flyttall' | 'cache' | 'tall'

export type TaskType = {
  /** Slug, f.eks. 'maskinkode'. Endres ikke. */
  id: string
  tier: Tier
  title: string
  topic: TopicId
  /** Md, én linje: hva oppgaven ber om. */
  task: string
  /** Korte merkelapper, f.eks. '16 p', 'regning', 'reference card'. */
  tags: string[]
  /** Md. Hvorfor den står der den står: hvor ofte, hvor mange poeng, hva som varierer. */
  why: string
  /** Md per steg. Fremgangsmåten, ett steg per element. */
  method: string[]
  /** Vanlige feller. */
  traps: string[]
  /** Forekomster som '<eksamen>:<oppgave>', f.eks. 'd25:1.1'. Må finnes i data/exams. */
  occ: string[]
  /** Øvelse som trener akkurat dette, hvis det finnes en. */
  drill?: DrillId
}

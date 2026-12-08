// Typene for innholdet i TDT4110. Sidene og LLM-konteksten (../context.ts) leser de samme dataene.
//
// Tekstfelt merket «Md» er en liten markdown (se src/shared/components/Md.tsx): avsnitt, «- »-lister, «## »,
// |tabeller|, **fet**, `kode` og ```-blokker. Skriv dem med md`…` (under), der ` skrives som \`.

/**
 * «Hva skriver koden ut?». Slik er mange av de korte oppgavene på eksamen, der man ikke kan kjøre koden.
 * Fasiten er sjekket ved å kjøre koden i Python 3 (data.test.ts sjekker bare formen).
 */
export type Trace = {
  /** Kort slug, unik innen temaet. Endres aldri: egenvurderingen lagres på `<tema>.<id>`. */
  id: string
  /** Python-koden, ordrett. */
  code: string
  /**
   * Nøyaktig det koden skriver ut. Stopper koden med en feil, er siste linje navnet på feilen, f.eks. 'TypeError'.
   * Det som er skrevet ut før feilen, står over.
   */
  out: string
  /** Md. Hvorfor, kort. */
  why: string
}

export type Topic = {
  /** Slug, f.eks. 'lokker'. Endres ikke. */
  id: string
  /** Nummeret i pensumlista på Canvas, 1–14. */
  num: number
  title: string
  /** Én setning: hva temaet handler om. */
  short: string
  /** Md. Det viktigste, komprimert og eksamensrettet. Bruk ## for delene. */
  notes: string
  /** Vanlige feil på eksamen. Md per punkt. */
  pitfalls: string[]
  /** Hvor stoffet er dekket, slik pensumlista sier: forelesning (F uke), øving (Ø) og øvingsforelesning (ØF). */
  refs: string
  traces: Trace[]
}

/** «Skriv en funksjon»-oppgaver, slik de siste fem–seks oppgavene på eksamen er (6 p hver). Egne oppgaver, ikke fra eksamen. */
export type CodeTask = {
  /** Slug. Endres ikke: koden din lagres på den. */
  id: string
  title: string
  /** Temaene oppgaven trener (Topic.id). */
  topics: string[]
  /** Md. Oppgaveteksten med eksempel på bruk. */
  q: string
  /** Koden i editoren før du har skrevet noe: def-linjen. */
  start: string
  /**
   * Python som kjøres etter koden din. Hver test er én assert. Feilmeldingen (teksten etter komma) vises hvis den
   * feiler, så skriv den som «f(…) skal gi …».
   */
  tests: string[]
  /** Et løsningsforslag. Testene går gjennom med det (sjekket med Python, ikke i data.test.ts). */
  solution: string
  /** Md. Hva sensor ser etter, og vanlige feil. */
  tips?: string
}

/** String.raw for Md-tekst, der \` blir til ` (så kode i backticks kan skrives inne i malstrengen). */
export const md = (s: TemplateStringsArray, ...v: unknown[]) => String.raw(s, ...v).replace(/\\`/g, '`')

// Typene for innholdet i TTT4265. Tekstfeltene er Md: avsnitt, «- »-lister, «1. »-lister, «## »/«### »-overskrifter,
// |tabeller|, **fet**, $…$ og $$…$$ (på én linje). Se components/Md.tsx. Skriv dem som String.raw`…`.

export type Area = 'transistor' | 'system' | 'filter' | 'digital'

export const areas: Record<Area, string> = {
  transistor: 'Transistorer og opamp',
  system: 'Systemanalyse',
  filter: 'Signaler og filter',
  digital: 'Digitaldesign',
}

/** Et spørsmål sensor kan stille. `id` er stabil: den er nøkkelen brukerens egenvurdering lagres på. */
export type Question = {
  /** Kort slug uten «/», unik innen temaet, f.eks. 'arbeidspunkt'. Endres aldri. */
  id: string
  /** Skal kunne forstås alene, sammen med figuren og `given` til temaet. */
  q: string
  a: string
}

export type Topic = {
  /** Nummeret på samtaletemaet, '1' – '21'. */
  id: string
  title: string
  area: Area
  /** Oppgaven slik den stilles på eksamen, med egne ord der det går. */
  prompt: string
  /** Figuren beskrevet i tekst, så en chatbot (og skjermleser) vet hva den viser. */
  figureText: string
  /**
   * Det man må vite for å forstå spørsmålene uten resten av temaet: hva figuren viser, og hva symbolene betyr.
   * Vises sammen med figuren på hvert spørsmål, så den skal ikke røpe svar.
   */
  given: string
  /** Hele svaret i én setning: det viktigste å få sagt. */
  short: string
  /** Disposisjon for presentasjonen, i rekkefølge. Hvert punkt er noe man sier eller tegner. */
  outline: { title: string; body: string }[]
  /** Hva som skal på tavla. */
  board: string[]
  /** Formler uten $-tegn (KaTeX, vises sentrert). `extra`: til kontroll og dybde, trengs ikke utenat på eksamen. */
  formulas: { name: string; tex: string; extra?: boolean }[]
  /** Vanlige feil. */
  pitfalls: string[]
  /** Oppfølgingsspørsmål med svar. 6–10 per tema. */
  questions: Question[]
  /** Kapitler i pensum som dekker temaet. */
  chapters: string[]
  /** Videoer som dekker temaet (id i data/videos.ts). */
  videos: string[]
}

export type Chapter = {
  id: string
  title: string
  area: Area
  /** Én linje om hva kapitlet dekker. */
  summary: string
  /** Hvor stoffet står i pensumlista, f.eks. 'Floyd 4.1–4.4'. */
  sources: string[]
  sections: { id: string; title: string; body: string }[]
}

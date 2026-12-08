// Tidligere eksamener i TDT4110. PDF-ene ligger i emnets åpne repo på git.ntnu.no (lenket fra «Tidligere
// eksamensoppgaver» på Canvas), så vi lenker dit i stedet for å kopiere dem.
export const REPO = 'https://git.ntnu.no/ITGK/TDT4110_tidligere_eksamener'
const file = (path: string) => `${REPO}/blob/main/${path.split('/').map(encodeURIComponent).join('/')}`

export type ExamSet = { label?: string; q?: string; lf?: string; notebook?: string }

export type Exam = {
  /** 'h25', 'k25' osv.: h = ordinær (høst), k = kontinuasjon. */
  id: string
  year: number
  kind: 'ordinær' | 'kont'
  sets: ExamSet[]
  /**
   * 1: samme form som i år (Inspera med dra-og-slipp, fyll inn og «skriv funksjon», 2022–).
   * 2: mest programmering, men med teori (til og med 2021) eller hjemmeeksamen.
   * 3: eldre, flervalg og teori som ikke er pensum lenger.
   */
  relevance: 1 | 2 | 3
  note?: string
}

const e = (id: string, year: number, kind: Exam['kind'], relevance: Exam['relevance'], sets: ExamSet[], note?: string): Exam => ({ id, year, kind, relevance, sets, note })
const dir = (year: number, kind: Exam['kind']) => `${year} ${kind === 'ordinær' ? 'ord' : 'kont'}`
/** Ett sett med vanlige filnavn: «TDT4110 2019 kont.pdf» og «LF TDT4110 2019 kont.pdf». */
const plain = (year: number, kind: Exam['kind'], notebook = false): ExamSet[] => {
  const d = dir(year, kind)
  const name = `TDT4110 ${year}${kind === 'kont' ? ' kont' : ''}`
  return [{ q: file(`${d}/${name}.pdf`), lf: file(`${d}/LF ${name}.pdf`), notebook: notebook ? file(`${d}/${name}.ipynb`) : undefined }]
}
/** To sett samme dag (stor eksamen delt i to): «Sett 1/TDT4110 2024 sett 1.pdf». */
const twoSets = (year: number, notebook = false): ExamSet[] =>
  [1, 2].map((n) => {
    const d = `${year} ord/Sett ${n}`
    const name = `TDT4110 ${year} sett ${n}`
    return { label: `Sett ${n}`, q: file(`${d}/${name}.pdf`), lf: file(`${d}/LF ${name}.pdf`), notebook: notebook ? file(`${d}/${name}.ipynb`) : undefined }
  })

export const exams: Exam[] = [
  e('k26', 2026, 'kont', 1, [{ q: file('2026 kont/Eksamen-TDT4110-Sommer-26.pdf'), lf: file('2026 kont/LF-Eksamen-TDT4110-sommer-26.pdf') }], 'Sommereksamen 2026. Nærmest det du får i år.'),
  e('h25', 2025, 'ordinær', 1, [
    { label: 'Formiddag', q: file('2025 ord/Eksamen-TDT4110-H25-0900.pdf'), lf: file('2025 ord/LF-Eksamen-TDT4110-H25-0900.pdf') },
    { label: 'Ettermiddag', q: file('2025 ord/Eksamen-TDT4110-H25-1500.pdf'), lf: file('2025 ord/LF-Eksamen-TDT4110-H25-1500.pdf') },
  ], 'To eksamener samme dag, som i år. 17 oppgaver, 100 p: typer, eksakt/flyttall, numerikk, unntak, slicing, dict, fil, dra-og-slipp-kode, numpy 2D og fem «skriv funksjon» à 6 p.'),
  e('k25', 2025, 'kont', 1, [{ q: file('2025 kont/Eksamen-TDT4110-kont25.pdf'), lf: file('2025 kont/LF-TDT4110-kont-25-automatisk-rettet.pdf'), notebook: file('2025 kont/lf_kont2025.ipynb') }], 'LF-en dekker de automatisk rettede oppgavene. Notebooken har løsningene på programmeringsoppgavene.'),
  e('h24', 2024, 'ordinær', 1, twoSets(2024)),
  e('k24', 2024, 'kont', 1, plain(2024, 'kont', true)),
  e('h23', 2023, 'ordinær', 1, plain(2023, 'ordinær', true)),
  e('k23', 2023, 'kont', 1, plain(2023, 'kont', true)),
  e('h22', 2022, 'ordinær', 1, twoSets(2022, true), 'Første år med numpy og matplotlib og uten teori.'),
  e('k22', 2022, 'kont', 1, [{ lf: file('2022 kont/LF_Kont22_4110.pdf') }], 'Bare løsningsforslaget ligger ute, med oppgavetekstene.'),
  e('h21', 2021, 'ordinær', 2, plain(2021, 'ordinær'), 'Hjemmeeksamen. 25 % teori som ikke er pensum lenger.'),
  e('k21', 2021, 'kont', 2, plain(2021, 'kont'), 'Hjemmeeksamen.'),
  e('h20', 2020, 'ordinær', 2, plain(2020, 'ordinær'), 'Hjemmeeksamen.'),
  e('k20', 2020, 'kont', 2, plain(2020, 'kont')),
  e('h19', 2019, 'ordinær', 2, twoSets(2019, true)),
  e('k19', 2019, 'kont', 2, plain(2019, 'kont', true)),
  e('h18', 2018, 'ordinær', 2, twoSets(2018, true)),
  e('k18', 2018, 'kont', 2, [{ q: file('2018 kont/TDT4110 2018 kont med LF.pdf'), notebook: file('2018 kont/TDT4110 2018 kont.ipynb') }], 'Oppgavene og LF i samme PDF.'),
  e('h17', 2017, 'ordinær', 3, plain(2017, 'ordinær', true)),
  e('k17', 2017, 'kont', 3, plain(2017, 'kont', true)),
  e('h16', 2016, 'ordinær', 3, plain(2016, 'ordinær', true)),
  e('k16', 2016, 'kont', 3, plain(2016, 'kont')),
  e('h15', 2015, 'ordinær', 3, plain(2015, 'ordinær')),
  e('k15', 2015, 'kont', 3, plain(2015, 'kont', true)),
  e('h14', 2014, 'ordinær', 3, plain(2014, 'ordinær')),
  e('h13', 2013, 'ordinær', 3, plain(2013, 'ordinær')),
  e('k13', 2013, 'kont', 3, plain(2013, 'kont')),
  e('h12', 2012, 'ordinær', 3, plain(2012, 'ordinær', true)),
  e('k12', 2012, 'kont', 3, plain(2012, 'kont')),
  e('h11', 2011, 'ordinær', 3, plain(2011, 'ordinær')),
  e('k11', 2011, 'kont', 3, plain(2011, 'kont')),
]

export const examTitle = (x: Exam) => (x.kind === 'ordinær' ? `Ordinær ${x.year}` : `Kont ${x.year}`)

export const relevanceInfo: Record<Exam['relevance'], { name: string; blurb: string }> = {
  1: { name: 'Samme form som i år', blurb: 'Inspera med dra-og-slipp, fyll inn og «skriv funksjon». Pensum med numpy og matplotlib. Start her.' },
  2: { name: 'Eldre, men god trening', blurb: 'Programmeringsoppgavene er fortsatt relevante. Hopp over teori (nettverk, binær lyd og bilde, sikkerhet) og rekursjon.' },
  3: { name: 'Gamle', blurb: 'Mye flervalg og teori som ikke er pensum. Bruk programmeringsoppgavene hvis du har gått gjennom resten.' },
}

/** Oppgavene på ordinær eksamen høsten 2025 (formiddag), i rekkefølge. Slik ser et sett ut. */
export const examShape: { title: string; points: number; kind: string; topic?: string }[] = [
  { title: 'Datatyper', points: 5, kind: 'Kryss av typen eller ERROR for hvert uttrykk', topic: 'datatyper' },
  { title: 'Eksakt', points: 3, kind: 'Heltall, eksakt flyttall, ikke eksakt eller ERROR', topic: 'tallrepresentasjon' },
  { title: 'Numerisk derivasjon', points: 4, kind: 'Riktig eller feil om avrundingsfeil', topic: 'tallrepresentasjon' },
  { title: 'Unntak', points: 3, kind: 'Hva skrives ut, og hva returneres', topic: 'unntak' },
  { title: 'Slicing', points: 4, kind: 'Hva gir uttrykket', topic: 'sekvenser' },
  { title: 'Ordbok', points: 6, kind: 'Fyll inn kode med dict', topic: 'hashede' },
  { title: 'Filbruk', points: 6, kind: 'Fyll inn kode som leser fil', topic: 'io' },
  { title: 'Plotte fra fil', points: 7, kind: 'Dra kodelinjer på plass', topic: 'matplotlib' },
  { title: 'Faktorisering', points: 9, kind: 'Dra kodelinjer på plass (nøstede løkker)', topic: 'lokker' },
  { title: 'Analyser 2D-liste', points: 8, kind: 'Fyll inn / velg kode', topic: 'sekvenser' },
  { title: 'Unike og inneholdt', points: 8, kind: 'Mengder', topic: 'hashede' },
  { title: '2D-array', points: 12, kind: 'Numpy, indeksering i 2D', topic: 'numpy' },
  { title: 'Fem «skriv funksjon»', points: 30, kind: '6 p hver, skrevet fritt uten å kunne kjøre koden', topic: 'funksjoner' },
]

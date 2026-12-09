// Forelesningsopptakene i Panopto, fra Canvas-siden «Forelesninger» (navn og lenker) og Panopto-mappen (varighet og
// dato). Hver forelesning har én eller to videoer («første time» og «andre time»). `panopto` er id-en i lenken (id=…).
// Opptakene krever NTNU-innlogging i Panopto. Temaene finner forelesningene sine med `code` (data/topics, `lectures`).
import { topics } from './topics'
import type { TopicId } from './types'

export type LectureKind = 'forelesning' | 'ekstra' | 'oving' | 'gjest'
export type LectureVideo = { panopto: string; /** «44:12» */ duration?: string }
export type Lecture = {
  /** Slug i adressen: f1 … f13, e1, e2, o1 … o4, gjest. Endres ikke: den er nøkkelen for «sett». */
  id: string
  /** Slik temaene skriver den: 'F4', 'E1', 'Ø2', 'Gjest'. */
  code: string
  kind: LectureKind
  title: string
  /** ISO-dato for opptaket, der Panopto-mappen har den. */
  date?: string
  videos: LectureVideo[]
}

export const lectureKinds: { kind: LectureKind; name: string; about: string }[] = [
  { kind: 'forelesning', name: 'Forelesninger', about: 'F1–F13, med gjesteforelesningen om grafikkprosessorer.' },
  { kind: 'ekstra', name: 'Ekstraforelesninger', about: 'Digitalteknikk for dem som ikke har tatt TTT4203.' },
  { kind: 'oving', name: 'Øvingsforelesninger', about: 'Assemblyprogrammering i Ripes.' },
]

export const lectures: Lecture[] = [
  { id: 'f1', code: 'F1', kind: 'forelesning', title: 'Introduksjon og ytelse', videos: [{ panopto: 'f8276373-6589-47ea-b11b-b49000dee85a' }, { panopto: '433122e8-fa83-4fe3-9da0-b49000deea7c' }] },
  { id: 'f2', code: 'F2', kind: 'forelesning', title: 'Ytelse og instruksjoner 1', videos: [{ panopto: '6aa71a49-04a3-44d9-9717-b49000df13f3' }, { panopto: '1e062715-fc83-49fe-ae17-b49000df1556' }] },
  { id: 'f3', code: 'F3', kind: 'forelesning', title: 'Instruksjoner 2', videos: [{ panopto: '991439a5-94ff-4ebc-a1b5-b49000df2ea6' }, { panopto: '8dd7e475-1428-430a-ab65-b49000df3049' }] },
  { id: 'f4', code: 'F4', kind: 'forelesning', title: 'Enkeltsykelprosessor', date: '2026-09-10', videos: [{ panopto: '4fa4d2a0-75f4-401d-b094-b49000df5227', duration: '44:12' }, { panopto: '121ac63a-7efd-40ce-afc7-b49000df541b', duration: '42:20' }] },
  { id: 'f5', code: 'F5', kind: 'forelesning', title: 'Aritmetisk-logisk enhet', date: '2026-09-17', videos: [{ panopto: '8093e92f-030c-47ec-86df-b49000e059cc', duration: '44:59' }, { panopto: '8f816058-7fc7-4a12-a7b2-b49000e05b5b', duration: '38:18' }] },
  { id: 'f6', code: 'F6', kind: 'forelesning', title: 'Flyttall og flersykelprosessor', date: '2026-09-24', videos: [{ panopto: '128230ea-a3a3-4398-a9f4-b49000df722f', duration: '42:26' }, { panopto: 'e813d69a-eca2-45c5-afe5-b49000df73ac', duration: '44:11' }] },
  { id: 'f7', code: 'F7', kind: 'forelesning', title: 'Samlebåndsprosessorer', date: '2026-10-01', videos: [{ panopto: '27c79f3c-3eb7-4a53-a0b7-b49000df8b07', duration: '44:59' }, { panopto: 'fe8ffe21-589a-4cb5-bc14-b49000df8d5f', duration: '44:59' }] },
  { id: 'f8', code: 'F8', kind: 'forelesning', title: 'Datafarer, kontrollfarer og avbrudd', date: '2026-10-15', videos: [{ panopto: '38c547fa-6b08-4388-a8ad-b49000dfa1aa', duration: '44:12' }, { panopto: 'df6591f3-5108-44db-bdd1-b49000dfa377', duration: '41:50' }] },
  { id: 'f9', code: 'F9', kind: 'forelesning', title: 'Høyytelsesprosessorer og minnehierarki', date: '2026-10-22', videos: [{ panopto: 'c4bc8282-7980-4747-92ac-b49000dfb056', duration: '44:59' }, { panopto: 'da4203e5-1d05-474f-9259-b49000dfb1bf', duration: '44:59' }] },
  { id: 'f10', code: 'F10', kind: 'forelesning', title: 'Minneteknologi og bedre hurtigbuffer', date: '2026-10-29', videos: [{ panopto: '221d1c97-b62b-4327-af69-b49000dfbbf7', duration: '44:37' }, { panopto: 'ec5e6e01-a74e-4ae4-a4ed-b49000dfbdd8', duration: '44:04' }] },
  { id: 'f11', code: 'F11', kind: 'forelesning', title: 'Virtuelt minne og parallelle datamaskiner', date: '2026-11-05', videos: [{ panopto: '8ba08872-d252-4f25-9b2a-b49000dfc857', duration: '43:54' }, { panopto: 'af6a5a1a-863a-4382-b567-b49000dfc9ba', duration: '43:57' }] },
  { id: 'gjest', code: 'Gjest', kind: 'gjest', title: 'Gjesteforelesning om grafikkprosessorer', date: '2026-11-09', videos: [{ panopto: '85da2d89-927a-414b-81ff-b4ef00e68d59', duration: '44:50' }] },
  { id: 'f12', code: 'F12', kind: 'forelesning', title: 'Multiprosessorer og akseleratorer', date: '2026-11-12', videos: [{ panopto: '3ce2a571-e39b-41c6-9abe-b49000dfd6b4', duration: '44:59' }, { panopto: 'd6ff41bd-d484-47d2-b850-b49000dfd86e', duration: '44:19' }] },
  { id: 'f13', code: 'F13', kind: 'forelesning', title: 'Ønskereprise', date: '2026-11-19', videos: [{ panopto: 'c71b1b5a-5fcc-4f02-8741-b49000dfe3d1', duration: '44:30' }, { panopto: 'c3920a2a-7219-4d92-a45c-b49000dfe596', duration: '42:17' }] },
  { id: 'e1', code: 'E1', kind: 'ekstra', title: 'Kombinatorisk logikk', videos: [{ panopto: '1af9e111-8f1f-4549-b06c-b49000df203d' }, { panopto: 'a225c206-3ccd-41ca-a28f-b49000df2244' }] },
  { id: 'e2', code: 'E2', kind: 'ekstra', title: 'Sekvensiell logikk', date: '2026-09-14', videos: [{ panopto: '4ddd33c6-fa6b-4c8d-9b41-b49000df5c43', duration: '43:26' }, { panopto: '0c915e3f-fdb2-4ad1-b2b9-b49000df5df3', duration: '27:58' }] },
  { id: 'o1', code: 'Ø1', kind: 'oving', title: 'Introduksjon til øvingsopplegget', videos: [{ panopto: '12ea3b08-4789-4885-a80a-b49000df096e' }] },
  { id: 'o2', code: 'Ø2', kind: 'oving', title: 'Praktisk assemblykoding', videos: [{ panopto: '1fe84adb-df31-4d99-944c-b49000df3845' }] },
  { id: 'o3', code: 'Ø3', kind: 'oving', title: 'Funksjonskall i praksis 1', date: '2026-09-28', videos: [{ panopto: 'f8c90b01-1ead-4676-b868-b49000df7b18', duration: '44:35' }] },
  { id: 'o4', code: 'Ø4', kind: 'oving', title: 'Funksjonskall i praksis 2', date: '2026-10-12', videos: [{ panopto: '4ac1c556-6c5c-4468-804a-b49000df9a74', duration: '39:41' }] },
]

export const getLecture = (id: string) => lectures.find((l) => l.id === id)

/** Gruppen en forelesning vises i. Gjesteforelesningen står sammen med de vanlige. */
export const groupOf = (l: Lecture): LectureKind => (l.kind === 'gjest' ? 'forelesning' : l.kind)

/** Nøkkelen for «sett» på én video: 'f4-1', 'f4-2'. */
export const videoKey = (l: Lecture, part: number) => `${l.id}-${part}`

/** «første time» / «andre time», eller ingenting når forelesningen bare har én video. */
export const partName = (l: Lecture, part: number) => (l.videos.length < 2 ? '' : part === 1 ? 'Første time' : 'Andre time')

const matches = (l: Lecture, s: string) => (l.kind === 'gjest' ? s.startsWith('Gjesteforelesning') : s.startsWith(`${l.code} `))

/** Temaene som viser til forelesningen. */
export const topicsOfLecture = (l: Lecture): TopicId[] => topics.filter((t) => t.lectures.some((s) => matches(l, s))).map((t) => t.id)

/** Forelesningen en linje i et temas `lectures` viser til, hvis den har opptak. */
export const lectureOf = (s: string) => lectures.find((l) => matches(l, s))

/** '2026-09-10' → «10. sep.» */
export const fmtDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })

/** `start` i sekunder starter avspillingen der (et tidspunkt i et videonotat). */
export const panoptoEmbed = (id: string, start?: number) =>
  `https://ntnu.cloud.panopto.eu/Panopto/Pages/Embed.aspx?id=${id}&autoplay=${start === undefined ? 'false' : 'true'}&offerviewer=true&showtitle=false&showbrand=false&captions=false&interactivity=all${start === undefined ? '' : `&start=${start}`}`

export const panoptoViewer = (id: string) => `https://ntnu.cloud.panopto.eu/Panopto/Pages/Viewer.aspx?id=${id}`

// All tilstand i TTT4265 går gjennom dette lageret. Se src/shared/state/store.ts og docs/state.md.
//
//  samling / nøkkel       innhold
//  ──────────────────────────────────────────────────────────────────────────
//  questions/<tema>.<id>  QuestionState  egenvurdering av ett spørsmål
//  topics/<tema>          TopicState     hvor godt man kan temaet (note: gammelt notat, flyttet til notes)
//  videos/<id>            VideoState     sett (manuelt/auto), sist åpnet, avspilte deler (maks 200)
//  comments/<id>          Comment        kommentar til en video, med valgfritt tidspunkt
//  notes/<id>             Note           sidenotat, med valgfritt sitat (lib/notes.ts)
//  pages/<id>             Page           egen notatside med blokker fra editoren (src/shared/notebook/pages.ts)
//  (IndexedDB) files      bilder i notatsidene, referert som «fil:<id>» (src/shared/state/files.ts)
//  events/<id>            hendelseslogg  (store.log): 'attempt' og 'question'
//  chat-id                string         tilfeldig id til live chat; navnet regnes ut fra den (src/chat)
//  ui:*                   visningsvalg og utkast, synkes ikke (ui:chat: åpen eller minimert, ui:chat-sett: siste leste melding)
//  sync:*                 online lagring sin egen tilstand, synkes ikke
import type { WatchProgress } from './videoWatch'
import { createFileStore } from '#/shared/state/files'
import { createStore } from '#/shared/state/store'
import { createSync } from '#/shared/sync/client'

export const store = createStore('ttt4265')
/** Bilder i notatsidene. Ligger i IndexedDB, ikke i localStorage. */
export const files = createFileStore('ttt4265')
/** Online lagring av lageret og bildene (src/shared/sync, docs/sync.md). Av til brukeren skrur den på. */
export const sync = createSync(store, files)

/** 0 = kan ikke, 1 = usikker, 2 = kan. Mangler = ikke vurdert. */
export type Level = 0 | 1 | 2
export const levelNames: Record<Level, string> = { 0: 'Kan ikke', 1: 'Usikker', 2: 'Kan' }

export type QuestionState = { level?: Level }
export type TopicState = { level?: Level; note?: string }
export type VideoState = {
  seen?: boolean
  seenBy?: 'manual' | 'auto'
  /** Når videoen sist ble åpnet (ms). */
  openedAt?: number
  watch?: WatchProgress
}

export function setVideoSeen(id: string, seen: boolean) {
  store.put<VideoState>('videos', id, { seen, seenBy: 'manual' })
}

/** Eksisterende avkrysninger før automatikk ble innført regnes også som manuelle valg. */
export function canAutoMark(row: VideoState | undefined) {
  return row?.seen === undefined || row.seenBy === 'auto'
}
export type Comment = { video: string; text: string; /** Sekunder inn i videoen. */ at?: number; createdAt: number }

export type Note = {
  text: string
  /** Siden notatet hører til, f.eks. «/tema/4». */
  page: string
  /** id-en til delen av siden. */
  section?: string
  /** Teksten det er notert til, med formler som $tex$, og litt av det som står foran (lib/quote.ts). */
  quote?: string
  before?: string
  done?: boolean
  createdAt: number
}

/** Et gjennomført øvingsforsøk, logget med store.log('attempt', …). Skalaene er vurderingskriteriene til eksamen. */
export type Attempt = { topic: string; bredde: 1 | 2 | 3; dybde: 1 | 2 | 3; kommunikasjon: 1 | 2 | 3; note?: string }

export const questionKey = (topic: string, question: string) => `${topic}.${question}`

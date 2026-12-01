// All tilstand i TTT4265 går gjennom dette lageret. Se src/shared/state/store.ts og docs/state.md.
//
//  samling / nøkkel       innhold
//  ──────────────────────────────────────────────────────────────────────────
//  questions/<tema>.<id>  QuestionState  egenvurdering av ett spørsmål
//  topics/<tema>          TopicState     hvor godt man kan temaet, eget notat
//  videos/<id>            VideoState     sett eller ikke, og når den sist ble åpnet
//  comments/<id>          Comment        kommentar til en video, med valgfritt tidspunkt
//  events/<id>            hendelseslogg  (store.log): 'attempt' og 'question'
//  ui:*                   visningsvalg, synkes ikke
import { createStore } from '#/shared/state/store'

export const store = createStore('ttt4265')

/** 0 = kan ikke, 1 = usikker, 2 = kan. Mangler = ikke vurdert. */
export type Level = 0 | 1 | 2
export const levelNames: Record<Level, string> = { 0: 'Kan ikke', 1: 'Usikker', 2: 'Kan' }

export type QuestionState = { level?: Level }
export type TopicState = { level?: Level; note?: string }
export type VideoState = { seen?: boolean; /** Når videoen sist ble åpnet (ms). */ openedAt?: number }
export type Comment = { video: string; text: string; /** Sekunder inn i videoen. */ at?: number; createdAt: number }

/** Et gjennomført øvingsforsøk, logget med store.log('attempt', …). Skalaene er vurderingskriteriene til eksamen. */
export type Attempt = { topic: string; bredde: 1 | 2 | 3; dybde: 1 | 2 | 3; kommunikasjon: 1 | 2 | 3; note?: string }

export const questionKey = (topic: string, question: string) => `${topic}.${question}`

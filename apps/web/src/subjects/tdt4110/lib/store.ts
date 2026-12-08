// All tilstand i TDT4110 går gjennom dette lageret. Se src/shared/state/store.ts og docs/state.md.
//
//  samling / nøkkel       innhold
//  ──────────────────────────────────────────────────────────────────────────
//  topics/<tema>          TopicState   temaet er krysset av som gjort, f.eks. topics/lokker
//  traces/<tema>.<id>     TraceState   «Hva skriver koden ut?»: siste svar og om det var riktig (data/topics.ts)
//  tasks/<id>             TaskState    koden din i en «Skriv funksjon»-oppgave og om testene gikk (data/tasks.ts)
//  exams/<id>             ExamState    eksamenen er krysset av som gjort, f.eks. exams/h25 (data/exams.ts)
//  events/<id>            hendelseslogg (store.log): 'topic', 'trace', 'task' og 'exam'
//  chat-id                string       tilfeldig id til live chat (src/chat)
//  ui:sandkasse           string       koden i sandkassen på /kode
//  ui:ov-tema             string       temaet som er valgt i Øv ('' = alle)
//  ui:chat*               visningsvalg for live chat
//  ui:*                   visningsvalg, synkes ikke
//  sync:*                 online lagring sin egen tilstand, synkes ikke
import { createStore } from '#/shared/state/store'
import { createSync } from '#/shared/sync/client'

export const store = createStore('tdt4110')
/** Online lagring av lageret (src/shared/sync, docs/sync.md). Av til brukeren skrur den på. */
export const sync = createSync(store)

export type TopicState = { done?: boolean }
export type TraceState = { answer: string; correct: boolean }
export type TaskState = { code: string; passed?: boolean }
export type ExamState = { done?: boolean }

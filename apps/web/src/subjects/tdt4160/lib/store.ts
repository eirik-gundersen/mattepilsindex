// All tilstand i TDT4160 går gjennom dette lageret. Se src/shared/state/store.ts og docs/state.md.
//
//  samling / nøkkel        innhold
//  ──────────────────────────────────────────────────────────────────────────
//  problems/<eks>:<oppg>   ProblemState   egenvurdering av en eksamensoppgave, f.eks. problems/d25:1.1
//  questions/<tema>.<id>   QuestionState  egenvurdering av et kontrollspørsmål
//  cards/<id>              CardState      egenvurdering av et flashkort (formler, fallgruver, oppgavetyper)
//  answers/<eks>:<oppg>    AnswerState    ditt eget svar på en eksamensoppgave, f.eks. answers/d25:1.1: tekst (Md) eller felt
//  videos/<forel>-<del>   VideoState     sett (manuelt/auto), sist åpnet og avspilte deler (maks 200), f.eks. videos/f4-1
//  comments/<id>          Comment        notat til et opptak (video: <forel>-<del>), med valgfritt tidspunkt (lib/comments.ts og src/shared/video)
//  tasktypes/<id>          TaskTypeState  oppgavetypen er krysset av som gjort på forsiden
//  pages/<id>             Page           egne notatsider med BlockNote-blokker
//  notes/<id>             Note           sidenotat til en side, med valgfritt sitat (lib/notes.ts og src/shared/sidenotes)
//  tdt4160:filer (IndexedDB)             bildefiler som blokkene peker til med fil:<id>
//  events/<id>             hendelseslogg  (store.log): 'problem', 'question', 'card', 'choice', 'tasktype', 'drill' og 'exam'
//  eksamen-tid             { [eksamen]: ExamTimerState }  eksamen på tid som pågår (components/ExamTimer.tsx)
//  eksamen-resultat        { [eksamen]: ExamResult }      siste levering på tid per eksamen
//  chat-id                 string         tilfeldig id til live chat; navnet regnes ut fra den (src/chat)
//  ui:*                    visningsvalg, synkes ikke (ui:chat: åpen eller minimert, ui:chat-sett: siste leste melding)
//  sync:*                 online lagring sin egen tilstand, synkes ikke
//  ui:eksamen-filter       'alle' | 'nei' | 'usikker' | 'ny' for eksamenssiden
//  ui:notat-utkast        Draft          sidenotatet som skrives, med sitatet (src/shared/sidenotes)
//  ui:notater-visning     'her' | 'alle' hvilke sidenotater panelet viser
//  ui:samling             'alle' | 'side' | 'video'  hva samlingen på notatsidene viser (components/NotesRail.tsx)
//  ui:vis-notat           string | null  sidenotatet som skal vises etter at man har gått til siden
//  ui:notat-knapp         TabState       notatknappen: flyttet (right, bottom) eller skjult (src/shared/sidenotes/Tab.tsx)
//  ui:riscv-source         string         lokalt utkast i RISC-V-editoren (delt med verkstedet på forsiden)
//  ui:lab-stor             boolean        verkstedet på forsiden er utvidet
//  ui:kalk                 boolean        kalkulatoren nede til høyre er åpen (components/Calculator.tsx)
//  ui:kalk-historikk       { expr, value, base? }[]   de siste 20 utregningene i kalkulatoren
//  ui:ki                   'claude' | 'chatgpt' | 'kopier'   valget for «Spør KI»-knappen ved oppgavene (components/AskAI.tsx)
//  ui:video-bredde         number         bredden på videospilleren i piksler, 0 er normal (components/ResizablePlayer.tsx)
//  ui:motivasjon-vist   number         da popupen etter tre feil på rad sist ble vist (components/Motivation.tsx, maks én gang i timen)
//  ui:datasti             'utforsk' | 'kontroll' | 'baklengs'   modusen i datastien på T3 (components/Datapath.tsx)
import { createFileStore } from '#/shared/state/files'
import type { SeenState } from '#/shared/video/watch'
import { createStore } from '#/shared/state/store'
import { createSync } from '#/shared/sync/client'

export const store = createStore('tdt4160')
export const files = createFileStore('tdt4160')
/** Online lagring av lageret og bildene (src/shared/sync, docs/sync.md). Av til brukeren skrur den på. */
export const sync = createSync(store, files)

/** 0 = kan ikke, 1 = usikker, 2 = kan. Mangler = ikke vurdert. */
export type Level = 0 | 1 | 2
export const levelNames: Record<Level, string> = { 0: 'Kan ikke', 1: 'Usikker', 2: 'Kan' }
export const levelSlug = (l: Level | undefined) => (l === undefined ? 'ny' : (['nei', 'usikker', 'kan'] as const)[l])

export type ProblemState = { level?: Level }
export type QuestionState = { level?: Level }
export type CardState = { level?: Level }
export type TaskTypeState = { done?: boolean }
/**
 * Det du selv har skrevet som svar på en eksamensoppgave (components/MyAnswer.tsx). `text` er tekstboksen (Md), `fields`
 * er svarfeltene (navn → verdi, se AnswerField i data/types.ts).
 */
export type AnswerState = { text?: string; fields?: Record<string, string> }
/**
 * Et forelesningsopptak (routes/tdt4160/video.*): sett, sist åpnet og hvilke deler som er spilt av. Det merkes som sett
 * av seg selv når det meste er spilt av (src/shared/video). Et valg du gjør selv, overstyres aldri.
 */
export type VideoState = SeenState

export function setVideoSeen(key: string, seen: boolean) {
  store.put<VideoState>('videos', key, { seen, seenBy: 'manual' })
}

/** Hendelsene. `ref` er nøkkelen til raden det gjelder. */
export type ProblemEvent = { ref: string; level: Level | null }
export type QuestionEvent = { ref: string; level: Level | null }
export type CardEvent = { ref: string; level: Level | null }
export type ChoiceEvent = { ref: string; ok: boolean }
export type TaskTypeEvent = { ref: string; done: boolean }
export type DrillEvent = { drill: string; ok: boolean }

export const questionKey = (topic: string, question: string) => `${topic}.${question}`

export function setProblemLevel(key: string, level: Level | undefined) {
  store.put<ProblemState>('problems', key, { level })
  store.log<ProblemEvent>('problem', { ref: key, level: level ?? null })
}

export function setQuestionLevel(key: string, level: Level | undefined) {
  store.put<QuestionState>('questions', key, { level })
  store.log<QuestionEvent>('question', { ref: key, level: level ?? null })
}

export function setCardLevel(id: string, level: Level | undefined) {
  store.put<CardState>('cards', id, { level })
  store.log<CardEvent>('card', { ref: id, level: level ?? null })
}

/** Egenvurderingene som oppslag: nøkkel → nivå. */
export function useLevels(collection: 'problems' | 'questions' | 'cards'): Record<string, Level | undefined> {
  const rows = store.useRows<ProblemState>(collection)
  const out: Record<string, Level | undefined> = {}
  for (const r of rows) out[r.id] = r.level
  return out
}

export function setTaskTypeDone(id: string, done: boolean) {
  store.put<TaskTypeState>('tasktypes', id, { done })
  store.log<TaskTypeEvent>('tasktype', { ref: id, done })
}


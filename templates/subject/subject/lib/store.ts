// All tilstand i __CODE_UPPER__ går gjennom dette lageret. Se src/shared/state/store.ts og AGENTS.md.
//
//  samling / nøkkel   innhold
//  ──────────────────────────────────────────────
//  topics/<id>        TopicState       gjort, notat
//  events/<id>        hendelseslogg    (store.log)
//  ui:*               visningsvalg, synkes ikke
import { createStore } from '#/shared/state/store'

export const store = createStore('__CODE__')

export type TopicState = { done?: boolean; note?: string }

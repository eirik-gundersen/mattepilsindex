// Hjelpere for eksamenene og oppgavetypene: relevans, forekomster og fremdrift.
import { getProblem, problems, type ProblemRef } from '../data/exams'
import type { Level } from './store'
import type { Relevance, TaskType, TopicId } from '../data/types'

export const relevanceInfo: Record<Relevance, { name: string; short: string; blurb: string }> = {
  1: { name: 'Samme pensum som nå', short: 'Samme pensum', blurb: 'Fra høsten 2024, da læreboka og emnet ble lagt om. Disse ligner mest på eksamen i år.' },
  2: { name: 'Samme faglærer, annet pensum', short: 'Annet pensum', blurb: 'Laget av nåværende emneansvarlig, men før omleggingen.' },
  3: { name: 'Eldre eksamener', short: 'Eldre', blurb: 'Annet pensum og andre faglærere, mye flervalg. God trening, men mindre relevant.' },
}

/** Forekomstene til en oppgavetype som finnes i dataene, nyeste eksamen først. */
export function occurrences(t: TaskType): ProblemRef[] {
  return t.occ.flatMap((k) => getProblem(k) ?? [])
}

export function problemsOfTopic(topic: TopicId, maxRelevance: Relevance = 3) {
  return problems.filter((p) => p.problem.topic === topic && p.exam.relevance <= maxRelevance)
}

export function knownOf(refs: ProblemRef[], levels: Record<string, Level | undefined>) {
  return refs.filter((r) => levels[r.key] === 2).length
}

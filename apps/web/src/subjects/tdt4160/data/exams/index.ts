// Alle eksamenene, én fil per eksamen (<id>.ts), i rekkefølgen fra examIds (nyeste først).
import { examIds, type Exam, type ExamId, type Problem, type Section } from '../types'
import k26 from './k26'
import d25 from './d25'
import k25 from './k25'
import d24 from './d24'
import k24 from './k24'
import d23 from './d23'
import k23 from './k23'
import d22 from './d22'
import k22 from './k22'
import d21 from './d21'
import k21 from './k21'

const byId = new Map<ExamId, Exam>([k26, d25, k25, d24, k24, d23, k23, d22, k22, d21, k21].map((e) => [e.id, e]))

export const exams: Exam[] = examIds.flatMap((id) => byId.get(id) ?? [])

export function getExam(id: string) {
  return byId.get(id as ExamId)
}

/** En deloppgave med eksamenen og seksjonen den hører til. `key` er '<eksamen>:<oppgave>', f.eks. 'd25:1.1'. */
export type ProblemRef = { key: string; exam: Exam; section: Section; problem: Problem }

export const problems: ProblemRef[] = exams.flatMap((exam) =>
  exam.sections.flatMap((section) => section.problems.map((problem) => ({ key: `${exam.id}:${problem.id}`, exam, section, problem }))),
)

const byKey = new Map(problems.map((p) => [p.key, p]))

export function getProblem(key: string) {
  return byKey.get(key)
}

/** Oppgavene som bygger på denne (Problem.follows), i rekkefølgen i eksamenen. */
export function followUps(p: ProblemRef): ProblemRef[] {
  return problems.filter((q) => q.exam === p.exam && q.problem.follows === p.problem.id)
}

export const examPoints = (e: Exam) => e.sections.reduce((n, s) => n + s.problems.reduce((m, p) => m + (p.points ?? 0), 0), 0)

/** Ankeret til en oppgave på eksamenssiden. */
export const problemAnchor = (id: string) => `o-${id.replace(/\./g, '-')}`

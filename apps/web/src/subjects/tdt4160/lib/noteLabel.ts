// Navnet på siden et notat hører til. Egen fil: den drar inn alt innholdet, og brukes bare i notatpanelet.
import { getExam } from '../data/exams'
import { getLecture } from '../data/lectures'
import { getTopic } from '../data/topics'

const fixed: Record<string, string> = {
  '/': 'Prioritert',
  '/eksamen': 'Eksamener',
  '/tema': 'Temaer',
  '/ov': 'Øv',
  '/formelark': 'Formelark',
  '/video': 'Video',
  '/riscv': 'RISC-V',
  '/datasti': 'Datastien',
  '/flashkort': 'Flashkort',
  '/notater': 'Notater',
}

export function noteLabel(page: string): string {
  const [, kind, id = ''] = page.split('/')
  if (kind === 'eksamen' && id) {
    const e = getExam(id)
    return e ? `${e.id.toUpperCase()} ${e.title}` : page
  }
  if (kind === 'tema' && id) {
    const t = getTopic(id)
    return t ? `T${t.id} ${t.title}` : page
  }
  if (kind === 'video' && id) {
    const l = getLecture(id)
    return l ? `${l.code === 'Gjest' ? '' : `${l.code} `}${l.title}` : page
  }
  return fixed[page] ?? page
}

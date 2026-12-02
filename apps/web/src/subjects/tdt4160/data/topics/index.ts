// Temaene T1–T7, én fil per tema (<id>.ts).
import type { Topic, TopicId } from '../types'

import t1 from './1'
import t2 from './2'
import t3 from './3'
import t4 from './4'
import t5 from './5'
import t6 from './6'
import t7 from './7'

export const topicIds: TopicId[] = ['1', '2', '3', '4', '5', '6', '7']

const byId = new Map<TopicId, Topic>([t1, t2, t3, t4, t5, t6, t7].map((t) => [t.id, t]))

export const topics: Topic[] = topicIds.flatMap((id) => byId.get(id) ?? [])

export function getTopic(id: string) {
  return byId.get(id as TopicId)
}

/** Navnene brukes også før innholdet er skrevet (merkelapper på oppgaver). */
export const topicNames: Record<TopicId, string> = {
  '1': 'Introduksjon og ytelse',
  '2': 'Instruksjonssett',
  '3': 'Enkeltsykelprosessor',
  '4': 'Flersykelprosessor',
  '5': 'Samlebånd',
  '6': 'Minnesystemet',
  '7': 'Parallelle datamaskiner',
}

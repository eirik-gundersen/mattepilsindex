// De 21 samtaletemaene. filter.ts har både signaler/filter og digitaldesign.
import type { Topic } from '../types'
import { filterTopics } from './filter'
import { systemTopics } from './system'
import { transistorTopics } from './transistor'

export const topics: Topic[] = [...transistorTopics, ...systemTopics, ...filterTopics].sort((a, b) => Number(a.id) - Number(b.id))

export function getTopic(id: string) {
  return topics.find((t) => t.id === id)
}

// Pensum i skriftlig form. Rekkefølgen her er leserekkefølgen.
import type { Chapter } from '../types'
import { filterChapters } from './filter'
import { systemChapters } from './system'
import { transistorChapters } from './transistor'

export const chapters: Chapter[] = [...transistorChapters, ...systemChapters, ...filterChapters]

export function getChapter(id: string) {
  return chapters.find((c) => c.id === id)
}

// Opptakene i rekkefølge (forelesning og del), sist åpnet og neste usette. Selve «sett»-automatikken: src/shared/video.
import * as opened from '#/shared/video/opened'
import { BINS, type WatchProgress } from '#/shared/video/watch'
import { lectures, partName, videoKey, type Lecture } from '../data/lectures'

export const EMBED_ID = 'tdt4160-player'

export type Part = { id: string; lecture: Lecture; part: number }
export const parts: Part[] = lectures.flatMap((l) => l.videos.map((_, i) => ({ id: videoKey(l, i + 1), lecture: l, part: i + 1 })))
export const getPart = (id: string) => parts.find((p) => p.id === id)

/** «F4 Enkeltsykelprosessor, andre time» */
export const partTitle = (p: Part) =>
  `${p.lecture.kind === 'gjest' ? '' : `${p.lecture.code} `}${p.lecture.title}${partName(p.lecture, p.part) ? `, ${partName(p.lecture, p.part).toLowerCase()}` : ''}`

export const latestPart = (rows: { id: string; openedAt?: number }[]) => opened.latest(rows, (id) => !!getPart(id))
export const nextUnseenPart = (id: string, seen: Set<string>) => opened.nextUnseen(parts, id, seen)

/** Andel av opptaket som er spilt av, i hele prosent. */
export const coverage = (watch: WatchProgress | undefined) => (watch ? Math.round((100 * watch.bins.length) / BINS) : 0)

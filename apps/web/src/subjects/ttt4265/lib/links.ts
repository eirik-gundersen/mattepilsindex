// Koblingene mellom temaer, kapitler og videoer. Temaene eier dem (topic.chapters og topic.videos).
import { topics } from '../data/topics'
import { videos } from '../data/videos'

export const topicsOfChapter = (id: string) => topics.filter((t) => t.chapters.includes(id))
export const topicsOfVideo = (id: string) => topics.filter((t) => t.videos.includes(id))

/** Videoene til samtaletemaene kapitlet hører til. */
export function videosOfChapter(id: string) {
  const ids = new Set(topicsOfChapter(id).flatMap((t) => t.videos))
  return videos.filter((v) => ids.has(v.id))
}

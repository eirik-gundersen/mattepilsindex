// Navnet på siden et notat hører til. Egen fil: den drar inn alt innholdet, og brukes bare i panelet.
import { getChapter } from '../data/pensum'
import { getTopic } from '../data/topics'
import { getVideo } from '../data/videos'

const fixed: Record<string, string> = { '/': 'Temaer', '/ov': 'Øv', '/pensum': 'Pensum', '/video': 'Video' }

export function noteLabel(page: string, section?: string): string {
  const [, kind, id = ''] = page.split('/')
  if (kind === 'tema') {
    const t = getTopic(id)
    return t ? `${t.id}. ${t.title}` : page
  }
  if (kind === 'pensum' && id) {
    const c = getChapter(id)
    const s = c?.sections.find((x) => x.id === section)
    return c ? (s ? `${c.title} · ${s.title}` : c.title) : page
  }
  if (kind === 'video' && id) return getVideo(id)?.title ?? page
  return fixed[page] ?? page
}

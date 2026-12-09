// Samlingen til høyre på notatsidene i TDT4160: sidenotatene og notatene under opptakene, som i TTT4265. Selve samlingen
// er felles (src/shared/notebook/NotesRail.tsx). Her er navnene på sidene og opptakene, og lenkene til tidspunktene.
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { commentEntry, groupEntries, NotesRail as Rail, sideNoteEntries } from '#/shared/notebook/NotesRail'
import { useHydrated } from '#/shared/state/store'
import type { Comment } from '#/shared/video/comments'
import { lectures, partName, videoKey, type Lecture } from '../data/lectures'
import { noteLabel } from '../lib/noteLabel'
import { sideNotes } from '../lib/notes'
import { notebook } from '../lib/pages'
import { store } from '../lib/store'

const kinds = { side: 'Sidenotater', video: 'Video' }

/** Forelesningen og delen et opptak hører til, f.eks. «f4-2» → F4, andre time. */
function lectureOf(video: string): { l: Lecture; part: number } | undefined {
  for (const l of lectures) {
    const i = l.videos.findIndex((_, i) => videoKey(l, i + 1) === video)
    if (i >= 0) return { l, part: i + 1 }
  }
  return undefined
}

/** Den interne stien uten fag til et tidspunkt i opptaket, f.eks. «/video/f4?time=2&t=90». */
const videoHref = (l: Lecture, part: number, at?: number) => {
  const query = [part === 2 ? 'time=2' : '', at === undefined ? '' : `t=${Math.floor(at)}`].filter(Boolean).join('&')
  return `/video/${l.id}${query ? `?${query}` : ''}`
}

function useGroups() {
  const hydrated = useHydrated()
  const notes = sideNotes.useNotes()
  const comments = store.useRows<Comment>('comments')
  const navigate = useNavigate()

  return useMemo(() => {
    if (!hydrated) return []
    const go = (to: string) => navigate({ to: to as '/tdt4160' })
    return groupEntries([
      ...sideNoteEntries(notes, sideNotes, noteLabel, go),
      ...comments.flatMap((c) => {
        const found = lectureOf(c.video)
        if (!found) return []
        const { l, part } = found
        const name = partName(l, part).toLowerCase()
        return [
          commentEntry(c, {
            title: `${noteLabel(`/video/${l.id}`)}${name ? ` · ${name}` : ''}`,
            href: videoHref(l, part, c.at),
            page: `/tdt4160/video/${l.id}`,
            open: () =>
              navigate({ to: '/tdt4160/video/$id', params: { id: l.id }, search: { ...(part === 2 ? { time: 2 } : {}), ...(c.at === undefined ? {} : { t: Math.floor(c.at) }) } }),
          }),
        ]
      }),
    ])
  }, [hydrated, notes, comments, navigate])
}

export function NotesRail({ onPage }: { onPage: boolean }) {
  const groups = useGroups()
  const navigate = useNavigate()
  return (
    <Rail
      groups={groups}
      kinds={kinds}
      notebook={notebook}
      store={store}
      base="/tdt4160"
      onPage={onPage}
      openPage={(id) => navigate({ to: '/tdt4160/notater/$id', params: { id } })}
      empty="Sidenotater og notater under opptakene samles her."
    />
  )
}

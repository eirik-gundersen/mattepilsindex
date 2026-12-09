// Samlingen til høyre på notatsidene i TTT4265: sidenotater, notater på videoene og notater fra øvingen. Selve samlingen
// er felles (src/shared/notebook/NotesRail.tsx). Her er navnene på sidene og videoene, og øvingen, som bare finnes i faget.
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { commentEntry, groupEntries, NotesRail as Rail, sideNoteEntries, when, type RailEntry } from '#/shared/notebook/NotesRail'
import { noteToHtml } from '#/shared/sidenotes/noteFormat'
import { useHydrated } from '#/shared/state/store'
import { getTopic } from '../../data/topics'
import { getVideo } from '../../data/videos'
import { trackPageCreated } from '../../lib/analytics'
import { noteLabel } from '../../lib/noteLabel'
import { sideNotes, useNotes } from '../../lib/notes'
import { criteria, criterionKeys } from '../../lib/oral'
import { attemptBlocks, notebook, videoHref } from '../../lib/pages'
import { store, type Attempt, type Comment } from '../../lib/store'

const kinds = { side: 'Sidenotater', video: 'Video', ov: 'Øving' }
type Kind = keyof typeof kinds

const videoTitle = (id: string) => {
  const v = getVideo(id)
  return v ? `${v.id.toUpperCase()} ${v.title}` : id
}
const topicTitle = (id: string) => {
  const t = getTopic(id)
  return t ? `${t.id}. ${t.title}` : `Tema ${id}`
}

function useGroups() {
  const hydrated = useHydrated()
  const notes = useNotes()
  const comments = store.useRows<Comment>('comments')
  const events = store.useRows<Attempt & { type: string }>('events')
  const navigate = useNavigate()

  return useMemo(() => {
    if (!hydrated) return []
    const go = (to: string) => navigate({ to: to as '/ttt4265' })
    const attempts = events.flatMap((a): RailEntry[] => {
      const note = a.note?.trim()
      if (a.type !== 'attempt' || !note) return []
      const title = topicTitle(a.topic)
      // Kort: B2 D1 K3 (bredde, dybde, kommunikasjon).
      const scores = criterionKeys.map((k) => `${criteria[k].name[0]}${a[k]}`).join(' ')
      return [
        {
          group: { key: `ov:${a.topic}`, kind: 'ov', title, href: `/ttt4265/tema/${a.topic}` },
          item: {
            id: a.id,
            kind: 'ov',
            html: `<div class="sn-noted">${noteToHtml(note)}</div>`,
            meta: `${when(a.updatedAt)} · ${scores}`,
            blocks: attemptBlocks(a, `Øving: ${title}`),
            inGroup: attemptBlocks(a, when(a.updatedAt)),
            at: a.updatedAt,
            open: () => go(`/ttt4265/tema/${a.topic}`),
          },
        },
      ]
    })
    return groupEntries([
      ...sideNoteEntries(notes, sideNotes, (page) => noteLabel(page), go),
      ...comments.map((c) =>
        commentEntry(c, { title: videoTitle(c.video), href: videoHref(c.video, c.at), page: `/ttt4265/video/${c.video}`, open: () => go(`/ttt4265${videoHref(c.video, c.at)}`) }),
      ),
      ...attempts,
    ])
  }, [hydrated, notes, comments, events, navigate])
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
      base="/ttt4265"
      onPage={onPage}
      openPage={(id) => navigate({ to: '/ttt4265/notater/$id', params: { id } })}
      onPageCreated={(k) => trackPageCreated(k as Kind)}
      empty="Notater du tar på temasidene, i pensum, under videoene og i øvingen samles her."
    />
  )
}

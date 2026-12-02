// Kommentarene til videoene. All lagring av kommentarer skjer her, så den kan byttes til en delt backend
// uten at komponentene endres. Nå: lokalt, i samlingen «comments».
import { useMemo } from 'react'
import { useHydrated } from '#/shared/state/store'
import { trackVideoNoteAdded } from './analytics'
import { store, type Comment } from './store'

export type VideoComment = Comment & { id: string }
export type CommentInput = { text: string; at?: number }

export const COMMENTS_NOTICE = 'Lagres bare i denne nettleseren'

const byTime = (a: VideoComment, b: VideoComment) => (a.at ?? Infinity) - (b.at ?? Infinity) || a.createdAt - b.createdAt

/** Kommentarene til én video: først de med tidspunkt i rekkefølge, så resten. */
export function useComments(video: string): VideoComment[] {
  const hydrated = useHydrated()
  const rows = store.useRows<Comment>('comments')
  return useMemo(() => (hydrated ? rows.filter((r) => r.video === video).sort(byTime) : []), [hydrated, rows, video])
}

/** Antall kommentarer per video. */
export function useCommentCounts(): Record<string, number> {
  const hydrated = useHydrated()
  const rows = store.useRows<Comment>('comments')
  return useMemo(() => {
    const out: Record<string, number> = {}
    if (hydrated) for (const r of rows) out[r.video] = (out[r.video] ?? 0) + 1
    return out
  }, [hydrated, rows])
}

export function addComment(video: string, input: CommentInput) {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  store.put<Comment>('comments', id, { video, ...input, createdAt: Date.now() })
  trackVideoNoteAdded(video, input.text, input.at !== undefined)
}

export function editComment(id: string, input: CommentInput) {
  store.put<Comment>('comments', id, { text: input.text, at: input.at })
}

export function removeComment(id: string) {
  store.remove('comments', id)
}

// Notater til videoer, med valgfritt tidspunkt. All lagring av dem skjer her, i samlingen «comments» i fagets lager, så
// den kan byttes til en delt backend uten at komponentene endres. Visningen er Comments.tsx. Faget lager sitt eget sett
// med createComments.
import { useMemo } from 'react'
import { useHydrated, type Store } from '#/shared/state/store'

export type Comment = { video: string; text: string; /** Sekunder inn i videoen. */ at?: number; createdAt: number }
export type VideoComment = Comment & { id: string }
export type CommentInput = { text: string; at?: number }

export const COMMENTS_NOTICE = 'Lagres bare i denne nettleseren'

/** Først de med tidspunkt, i rekkefølge, så resten. */
export const byTime = (a: Comment, b: Comment) => (a.at ?? Infinity) - (b.at ?? Infinity) || a.createdAt - b.createdAt

/** Notatene til videoene i ett fag. `onAdd` kalles når et notat er lagt til (analyse). */
export function createComments(store: Store, { onAdd }: { onAdd?: (video: string, text: string, timed: boolean) => void } = {}) {
  /** Notatene til én video: først de med tidspunkt i rekkefølge, så resten. */
  function useComments(video: string): VideoComment[] {
    const hydrated = useHydrated()
    const rows = store.useRows<Comment>('comments')
    return useMemo(() => (hydrated ? rows.filter((r) => r.video === video).sort(byTime) : []), [hydrated, rows, video])
  }

  /** Antall notater per video. */
  function useCommentCounts(): Record<string, number> {
    const hydrated = useHydrated()
    const rows = store.useRows<Comment>('comments')
    return useMemo(() => {
      const out: Record<string, number> = {}
      if (hydrated) for (const r of rows) out[r.video] = (out[r.video] ?? 0) + 1
      return out
    }, [hydrated, rows])
  }

  function addComment(video: string, input: CommentInput) {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    store.put<Comment>('comments', id, { video, ...input, createdAt: Date.now() })
    onAdd?.(video, input.text, input.at !== undefined)
  }

  return {
    useComments,
    useCommentCounts,
    addComment,
    editComment: (id: string, input: CommentInput) => store.put<Comment>('comments', id, { text: input.text, at: input.at }),
    removeComment: (id: string) => store.remove('comments', id),
  }
}

export type CommentsApi = ReturnType<typeof createComments>

// Kommentarene til videoene i TTT4265, i samlingen «comments». Lagringen og visningen er felles med andre fag
// (src/shared/video/comments.ts og Comments.tsx). Her er bare analysen.
import { createComments } from '#/shared/video/comments'
import { trackVideoNoteAdded } from './analytics'
import { store } from './store'

export { COMMENTS_NOTICE, type CommentInput, type VideoComment } from '#/shared/video/comments'

export const comments = createComments(store, { onAdd: trackVideoNoteAdded })
export const { useComments, useCommentCounts, addComment, editComment, removeComment } = comments

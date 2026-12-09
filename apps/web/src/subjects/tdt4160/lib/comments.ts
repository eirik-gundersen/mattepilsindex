// Notatene til forelesningsopptakene i TDT4160, i samlingen «comments», med tidspunkt i opptaket. Et notat hører til ett
// opptak, f.eks. «f4-1» (første time av F4). Lagringen og visningen er felles med TTT4265 (src/shared/video).
import { createComments } from '#/shared/video/comments'
import { store } from './store'

export const comments = createComments(store)
export const { useCommentCounts } = comments

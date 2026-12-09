// Sidenotatene i TDT4160, i samlingen «notes». Lagringen og visningen er felles med TTT4265 (src/shared/sidenotes).
import { createSideNotes } from '#/shared/sidenotes/notes'
import { store } from './store'

export const sideNotes = createSideNotes(store, { base: '/tdt4160' })
export const { pageOf } = sideNotes

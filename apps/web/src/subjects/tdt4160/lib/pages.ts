import { createNotebook } from '#/shared/notebook/pages'
import { files, store } from './store'

export const notebook = createNotebook({ code: 'tdt4160', store, files })

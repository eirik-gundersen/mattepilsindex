import { lazy } from 'react'
import type { SnapshotTools } from '#/chat/snapshot'
import type { Notebook } from './pages'
import { importSnapshot } from './snapshot'

// BlockNote trenger DOM-en, og lastes først når en editor eller delt side vises.
export const NotebookEditor = import.meta.env.SSR ? () => null : lazy(() => import('./Editor'))
const Viewer = import.meta.env.SSR ? () => null : lazy(() => import('./Viewer'))

export function notebookSnapshots(notebook: Notebook, path: string): SnapshotTools {
  return {
    Viewer,
    copy: async (page) => `${path}/${await importSnapshot(notebook, page)}`,
  }
}

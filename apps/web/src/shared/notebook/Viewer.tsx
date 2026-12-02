import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import { no as nb } from '@blocknote/core/locales'
import { BlockNoteView } from '@blocknote/mantine'
import { useCreateBlockNote } from '@blocknote/react'
import { Component, type ReactNode } from 'react'
import type { SnapshotPage } from '#/chat/snapshot'
import { schema, type NotesEditor } from './schema'
import { snapshotFileUrl } from './snapshot'
import { useDark } from './useDark'

export default function Viewer({ page }: { page: SnapshotPage }) {
  return (
    <ViewBoundary>
      <ReadOnlyPage page={page} />
    </ViewBoundary>
  )
}

function ReadOnlyPage({ page }: { page: SnapshotPage }) {
  const editor = useCreateBlockNote({
    schema,
    dictionary: nb,
    initialContent: page.blocks.length ? (page.blocks as NotesEditor['document']) : undefined,
    resolveFileUrl: async (url) => snapshotFileUrl(url),
  }, [page])
  const dark = useDark()
  return (
    <div className="nb nb-viewer">
      <BlockNoteView editor={editor} editable={false} theme={dark ? 'dark' : 'light'} />
    </div>
  )
}

class ViewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <p>Kunne ikke vise notatsiden.</p> : this.props.children
  }
}

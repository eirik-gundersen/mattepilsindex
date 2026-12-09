// Layout for TTT4265: tittel, CSS og ramme rundt alle sidene i faget.
import { Link, Outlet, createFileRoute, useLocation } from '@tanstack/react-router'
import { LiveChat } from '#/chat/LiveChat'
import { RenameButton } from '#/chat/RenameButton'
import { notebookSnapshots } from '#/shared/notebook/client'
import { FeedbackButton } from '#/feedback/FeedbackButton'
import { RestoreButton } from '#/shared/sync/RestoreButton'
import { SyncButton } from '#/shared/sync/SyncButton'
import { AskChatbot } from '#/shared/components/AskChatbot'
import { ChatbotHint } from '#/shared/components/ChatbotHint'
import { StorageWarning } from '#/shared/components/StorageWarning'
import { SwitchSubject } from '#/shared/components/SwitchSubject'
import { Icon } from '#/subjects/ttt4265/components/Icon'
import { Missing } from '#/subjects/ttt4265/components/Missing'
import { SideNotes } from '#/subjects/ttt4265/components/SideNotes'
import { sideNotes } from '#/subjects/ttt4265/lib/notes'
import { ShowNotesTab } from '#/shared/sidenotes/Tab'
import { store, sync } from '#/subjects/ttt4265/lib/store'
import { notebook as notes } from '#/subjects/ttt4265/lib/pages'
import appCss from '#/subjects/ttt4265/styles.css?url'
import katexCss from 'katex/dist/katex.min.css?url'

const snapshots = notebookSnapshots(notes, '/ttt4265/notater')

export const Route = createFileRoute('/ttt4265')({
  head: () => ({
    meta: [
      { title: 'TTT4265 Elektronisk systemdesign II' },
      { name: 'description', content: 'Øving til muntlig eksamen i TTT4265 Elektronisk systemdesign og -analyse II' },
    ],
    links: [
      { rel: 'icon', href: '/ttt4265/favicon.svg', type: 'image/svg+xml' },
      { rel: 'alternate', type: 'text/markdown', href: '/llms.txt', title: 'Innholdet som tekst for chatboter' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@700&display=swap' },
      { rel: 'stylesheet', href: katexCss },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  component: Layout,
  notFoundComponent: Missing,
})

function Layout() {
  const oral = useLocation({ select: (l) => l.pathname.startsWith('/ttt4265/ov') })
  // Notatsidene har sin egen editor, med egen meny for markert tekst.
  const notebook = useLocation({ select: (l) => l.pathname.startsWith('/ttt4265/notater') })
  return (
    <>
      <ChatbotHint />
      <a className="skip" href="#innhold">
        Til innholdet
      </a>
      <StorageWarning store={store} />
      <header className="top">
        <div className="wrap top-in">
          <Link to="/ttt4265" className="brand">
            TTT4265
          </Link>
          <nav className="nav" aria-label="Sider">
            <Link to="/ttt4265" activeOptions={{ exact: true }}>
              <Icon name="topics" />
              Temaer
            </Link>
            <Link to="/ttt4265/ov">
              <Icon name="practice" />
              Øv
            </Link>
            <Link to="/ttt4265/pensum">
              <Icon name="book" />
              Pensum
            </Link>
            <Link to="/ttt4265/video">
              <Icon name="video" />
              Video
            </Link>
            <Link to="/ttt4265/notater">
              <Icon name="page" />
              Notater
            </Link>
          </nav>
          <AskChatbot className="btn btn-sm" prompt={oral ? 'og vær sensor for meg' : undefined} />
        </div>
      </header>
      <div id="innhold">
        <Outlet />
      </div>
      <footer className="foot">
        <div className="wrap row">
          <SwitchSubject />
          <a href="/llms.txt">llms.txt</a>
          <FeedbackButton from="TTT4265" />
          <RenameButton />
          <ShowNotesTab api={sideNotes} />
          <RestoreButton sync={sync} />
          <SyncButton sync={sync} />
        </div>
      </footer>
      {!notebook && <SideNotes />}
      <LiveChat store={store} snapshots={snapshots} below=".top" />
    </>
  )
}

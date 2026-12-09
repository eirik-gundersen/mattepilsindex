// Layout for TDT4160: skrivebordet med vinduene, oppgavelinja (øverst på PC og nederst på mobil), sidenotatene til høyre,
// sidefoten med overskrift, lenker, tilbakemelding og online lagring, og det graverte landskapet under.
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
import { Calculator } from '#/subjects/tdt4160/components/Calculator'
import { Icon, type IconName } from '#/subjects/tdt4160/components/Icon'
import { Motivation } from '#/subjects/tdt4160/components/Motivation'
import { Win } from '#/subjects/tdt4160/components/ui'
import { store, sync } from '#/subjects/tdt4160/lib/store'
import { notebook as notes } from '#/subjects/tdt4160/lib/pages'
import { SideNotes } from '#/subjects/tdt4160/components/SideNotes'
import { sideNotes } from '#/subjects/tdt4160/lib/notes'
import { ShowNotesTab } from '#/shared/sidenotes/Tab'
import appCss from '#/subjects/tdt4160/styles.css?url'
import katexCss from 'katex/dist/katex.min.css?url'

const snapshots = notebookSnapshots(notes, '/tdt4160/notater')

export const Route = createFileRoute('/tdt4160')({
  head: () => ({
    meta: [
      { title: 'TDT4160 Datamaskiner' },
      { name: 'description', content: 'Eksamensøving i TDT4160 Datamaskiner: prioriterte oppgavetyper, alle eksamenene med fasit, temaer og drill.' },
    ],
    links: [
      { rel: 'icon', href: '/tdt4160/favicon.svg', type: 'image/svg+xml' },
      { rel: 'alternate', type: 'text/markdown', href: '/llms.txt', title: 'Innholdet som tekst for chatboter' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=Caveat:wght@500;600&display=swap' },
      { rel: 'stylesheet', href: katexCss },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  component: Layout,
  notFoundComponent: NotFound,
})

const tasks: { to: '/tdt4160' | '/tdt4160/tema' | '/tdt4160/eksamen' | '/tdt4160/ov' | '/tdt4160/formelark' | '/tdt4160/notater' | '/tdt4160/riscv' | '/tdt4160/video'; label: string; icon: IconName; exact?: boolean }[] = [
  { to: '/tdt4160', label: 'Prioritert', icon: 'star', exact: true },
  { to: '/tdt4160/eksamen', label: 'Eksamener', icon: 'floppy' },
  { to: '/tdt4160/tema', label: 'Temaer', icon: 'folder' },
  { to: '/tdt4160/ov', label: 'Øv', icon: 'joystick' },
  { to: '/tdt4160/formelark', label: 'Formelark', icon: 'notepad' },
  { to: '/tdt4160/video', label: 'Video', icon: 'play' },
  { to: '/tdt4160/riscv', label: 'RISC-V', icon: 'chip' },
  { to: '/tdt4160/notater', label: 'Notater', icon: 'pencil' },
]

function Layout() {
  // Notatsidene har sin egen editor, med egen meny for markert tekst.
  const notebook = useLocation({ select: (l) => l.pathname.startsWith('/tdt4160/notater') })
  return (
    <>
      <ChatbotHint />
      <a className="skip" href="#innhold">
        Til innholdet
      </a>
      <StorageWarning store={store} />
      <div className="taskbar">
        <Link to="/tdt4160" className="start" activeOptions={{ exact: true }} aria-label="TDT4160, til forsiden">
          <Icon name="computer" />
          <span className="task-label">TDT4160</span>
        </Link>
        <nav aria-label="Sider">
          {tasks.map((t) => (
            <Link key={t.to} to={t.to} className="task" activeOptions={{ exact: !!t.exact }} activeProps={{ 'aria-current': 'page' }}>
              <Icon name={t.icon} />
              <span className="task-label">{t.label}</span>
            </Link>
          ))}
        </nav>
        <div className="tray">
          <AskChatbot className="btn btn-sm" />
        </div>
      </div>
      <div id="innhold" className="desk">
        <Outlet />
        <footer className="foot">
          <div className="foot-hero">
            <span className="brand-mark foot-logo" aria-hidden="true" />
            <p className="foot-head">
              <span>TDT4160 Datamaskiner</span>
              <span>Eksamensøving med fasit</span>
            </p>
            <span className="foot-cta">
              <AskChatbot className="btn btn-primary" />
              <SwitchSubject className="btn" />
            </span>
          </div>
          <nav className="foot-cols" aria-label="Alle sider">
            <div>
              <h2>Øv</h2>
              <ul>
                {tasks.slice(0, 4).map((t) => (
                  <li key={t.to}>
                    <Link to={t.to}>{t.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Verktøy</h2>
              <ul>
                {tasks.slice(4).map((t) => (
                  <li key={t.to}>
                    <Link to={t.to}>{t.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Lagring og hjelp</h2>
              <ul>
                <li>
                  <SyncButton sync={sync} />
                </li>
                <li>
                  <RestoreButton sync={sync} />
                </li>
                <li>
                  <RenameButton />
                </li>
                <ShowNotesTab api={sideNotes} as="item" />
                <li>
                  <FeedbackButton from="TDT4160" />
                </li>
                <li>
                  <a href="/llms.txt">llms.txt</a>
                </li>
              </ul>
            </div>
          </nav>
          <div className="foot-base">
            <span>Mattepils · eksamensøving per fag</span>
            <Link to="/">mattepils.no</Link>
          </div>
        </footer>
      </div>
      <div className="scene" aria-hidden="true" />
      {!notebook && <SideNotes />}
      <LiveChat store={store} snapshots={snapshots} />
      <Calculator />
      <Motivation />
    </>
  )
}

function NotFound() {
  return (
    <Win title="Feil" icon="question" as="h1">
      <div className="sunken">
        <p>Fant ikke siden.</p>
      </div>
      <div className="row">
        <Link to="/tdt4160" className="btn btn-primary">
          OK
        </Link>
      </div>
    </Win>
  )
}

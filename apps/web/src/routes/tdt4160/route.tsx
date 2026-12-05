// Layout for TDT4160: skrivebordet med vinduene, oppgavelinja (øverst på PC og nederst på mobil)
// og sidefoten med bytt fag, tilbakemelding og online lagring.
import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { LiveChat } from '#/chat/LiveChat'
import { notebookSnapshots } from '#/shared/notebook/client'
import { FeedbackButton } from '#/feedback/FeedbackButton'
import { RestoreButton } from '#/shared/sync/RestoreButton'
import { SyncButton } from '#/shared/sync/SyncButton'
import { AskChatbot } from '#/shared/components/AskChatbot'
import { ChatbotHint } from '#/shared/components/ChatbotHint'
import { StorageWarning } from '#/shared/components/StorageWarning'
import { SwitchSubject } from '#/shared/components/SwitchSubject'
import { Icon, type IconName } from '#/subjects/tdt4160/components/Icon'
import { Win } from '#/subjects/tdt4160/components/ui'
import { store, sync } from '#/subjects/tdt4160/lib/store'
import { notebook as notes } from '#/subjects/tdt4160/lib/pages'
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
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap' },
      { rel: 'stylesheet', href: katexCss },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  component: Layout,
  notFoundComponent: NotFound,
})

const tasks: { to: '/tdt4160' | '/tdt4160/tema' | '/tdt4160/eksamen' | '/tdt4160/ov' | '/tdt4160/formelark' | '/tdt4160/notater' | '/tdt4160/riscv'; label: string; icon: IconName; exact?: boolean }[] = [
  { to: '/tdt4160', label: 'Prioritert', icon: 'star', exact: true },
  { to: '/tdt4160/eksamen', label: 'Eksamener', icon: 'floppy' },
  { to: '/tdt4160/tema', label: 'Temaer', icon: 'folder' },
  { to: '/tdt4160/ov', label: 'Øv', icon: 'joystick' },
  { to: '/tdt4160/formelark', label: 'Formelark', icon: 'notepad' },
  { to: '/tdt4160/riscv', label: 'RISC-V', icon: 'chip' },
  { to: '/tdt4160/notater', label: 'Notater', icon: 'pencil' },
]

function Layout() {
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
          <Clock />
        </div>
      </div>
      <div id="innhold" className="desk">
        <Outlet />
        <footer className="foot">
          <SwitchSubject className="foot-switch" />
          <span className="foot-tools">
              <AskChatbot className="btn btn-sm" />
          </span>
          <a href="/llms.txt">llms.txt</a>
          <FeedbackButton from="TDT4160" />
          <RestoreButton sync={sync} />
          <SyncButton sync={sync} />
        </footer>
      </div>
      <LiveChat store={store} snapshots={snapshots} />
    </>
  )
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])
  return <span className="tray-clock">{now ? now.toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' }) : '--:--'}</span>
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

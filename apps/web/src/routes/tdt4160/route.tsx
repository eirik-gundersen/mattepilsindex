// Layout for TDT4160: skrivebordet, oppgavelinja nederst (docken i macOS), menylinja øverst (bare macOS)
// og sidefoten med webring og besøksteller.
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
import { useHydrated } from '#/shared/state/store'
import { Icon, type IconName } from '#/subjects/tdt4160/components/Icon'
import { Counter, Win } from '#/subjects/tdt4160/components/ui'
import { skinBootScript, skins, useSkin, type Skin } from '#/subjects/tdt4160/lib/skin'
import { countVisit, store, sync } from '#/subjects/tdt4160/lib/store'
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
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=VT323&display=swap' },
      { rel: 'stylesheet', href: katexCss },
      { rel: 'stylesheet', href: appCss },
    ],
    scripts: [{ children: skinBootScript }],
  }),
  component: Layout,
  notFoundComponent: NotFound,
})

const tasks: { to: '/tdt4160' | '/tdt4160/tema' | '/tdt4160/eksamen' | '/tdt4160/ov' | '/tdt4160/flashkort' | '/tdt4160/formelark' | '/tdt4160/notater'; label: string; icon: IconName; exact?: boolean }[] = [
  { to: '/tdt4160', label: 'Prioritert', icon: 'star', exact: true },
  { to: '/tdt4160/eksamen', label: 'Eksamener', icon: 'floppy' },
  { to: '/tdt4160/tema', label: 'Temaer', icon: 'folder' },
  { to: '/tdt4160/ov', label: 'Øv', icon: 'joystick' },
  { to: '/tdt4160/flashkort', label: 'Flashkort', icon: 'cards' },
  { to: '/tdt4160/formelark', label: 'Formelark', icon: 'notepad' },
  { to: '/tdt4160/notater', label: 'Notater', icon: 'pencil' },
]

function Layout() {
  const hydrated = useHydrated()
  const [visits] = store.useStored<number>('visits', 0)
  const [skin, setSkin] = useSkin()
  useEffect(countVisit, [])

  return (
    <>
      <ChatbotHint />
      <a className="skip" href="#innhold">
        Til innholdet
      </a>
      <StorageWarning store={store} />
      <header className="menubar">
        <Link to="/tdt4160" className="mb-app">
          TDT4160
        </Link>
        <span className="mb-sub">Datamaskiner</span>
        <span className="mb-right">
          <SkinSelect skin={skin} onChange={setSkin} />
          <AskChatbot className="mb-btn" />
          <Clock />
        </span>
      </header>
      <div id="innhold" className="desk">
        <Outlet />
        <footer className="foot">
          <span className="webring">
            <span aria-hidden="true">◄</span>
            <SwitchSubject />
            <span aria-hidden="true">►</span>
          </span>
          <Counter n={hydrated ? visits : 0} />
          <span className="construction">
            <span>UNDER KONSTRUKSJON</span>
          </span>
          <a href="/llms.txt">llms.txt</a>
          <FeedbackButton from="TDT4160" />
          <RestoreButton sync={sync} />
          <SyncButton sync={sync} />
        </footer>
      </div>
      <LiveChat store={store} snapshots={snapshots} />
      <div className="taskbar">
        <Link to="/tdt4160" className="btn start" activeOptions={{ exact: true }} aria-label="TDT4160, til forsiden">
          <Icon name="computer" />
          <span className="task-label">TDT4160</span>
        </Link>
        <nav aria-label="Sider">
          {tasks.map((t) => (
            <Link key={t.to} to={t.to} className="btn task" activeOptions={{ exact: !!t.exact }} activeProps={{ 'aria-current': 'page' }}>
              <Icon name={t.icon} />
              <span className="task-label">{t.label}</span>
            </Link>
          ))}
        </nav>
        <div className="tray">
          <SkinSelect skin={skin} onChange={setSkin} />
          <AskChatbot className="btn btn-sm" />
          <Clock />
        </div>
      </div>
    </>
  )
}

/** Bytter utseende. Ligger i oppgavelinja (Windows 98) og i menylinja (macOS). */
function SkinSelect({ skin, onChange }: { skin: Skin; onChange: (s: Skin) => void }) {
  const hydrated = useHydrated()
  return (
    <select className="select skin-select" aria-label="Utseende" value={hydrated ? skin : 'win98'} onChange={(e) => onChange(e.target.value as Skin)}>
      {skins.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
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

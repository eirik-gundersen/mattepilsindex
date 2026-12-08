// Layout for TDT4110: toppen med sidene, bunnteksten med lagring og hjelp, og live chat.
import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { LiveChat } from '#/chat/LiveChat'
import { RenameButton } from '#/chat/RenameButton'
import { FeedbackButton } from '#/feedback/FeedbackButton'
import { AskChatbot } from '#/shared/components/AskChatbot'
import { ChatbotHint } from '#/shared/components/ChatbotHint'
import { StorageWarning } from '#/shared/components/StorageWarning'
import { SwitchSubject } from '#/shared/components/SwitchSubject'
import { RestoreButton } from '#/shared/sync/RestoreButton'
import { SyncButton } from '#/shared/sync/SyncButton'
import { store, sync } from '#/subjects/tdt4110/lib/store'
import appCss from '#/subjects/tdt4110/styles.css?url'
import katexCss from 'katex/dist/katex.min.css?url'

export const Route = createFileRoute('/tdt4110')({
  head: () => ({
    meta: [
      { title: 'TDT4110 ITGK' },
      { name: 'description', content: 'Eksamensøving i TDT4110 Informasjonsteknologi, grunnkurs (ITGK): pensum, «hva skriver koden ut?», funksjonsoppgaver med tester og alle tidligere eksamener.' },
    ],
    links: [
      { rel: 'icon', href: '/tdt4110/favicon.svg', type: 'image/svg+xml' },
      { rel: 'alternate', type: 'text/markdown', href: '/llms.txt', title: 'Innholdet som tekst for chatboter' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&family=Space+Grotesk:wght@500;700&display=swap' },
      { rel: 'stylesheet', href: katexCss },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  component: Layout,
  notFoundComponent: NotFound,
})

const pages = [
  { to: '/tdt4110', label: 'Oversikt', exact: true },
  { to: '/tdt4110/ov', label: 'Hva skrives ut?' },
  { to: '/tdt4110/oppgaver', label: 'Skriv funksjon' },
  { to: '/tdt4110/eksamen', label: 'Eksamener' },
  { to: '/tdt4110/kode', label: 'Kjør Python' },
] as const

function Layout() {
  return (
    <>
      <ChatbotHint />
      <a className="skip" href="#innhold">
        Til innholdet
      </a>
      <StorageWarning store={store} />
      <header className="top">
        <div className="wrap top-in">
          <Link to="/tdt4110" className="brand" aria-label="TDT4110, til forsiden">
            <img src="/tdt4110/favicon.svg" alt="" />
            <span>
              <span className="brand-prompt">&gt;&gt;&gt;</span> ITGK
            </span>
          </Link>
          <nav className="nav" aria-label="Sider">
            {pages.map((p) => (
              <Link key={p.to} to={p.to} activeOptions={{ exact: 'exact' in p }} activeProps={{ 'aria-current': 'page' }}>
                {p.label}
              </Link>
            ))}
          </nav>
          <div className="tray">
            <AskChatbot className="btn btn-sm" />
          </div>
        </div>
      </header>
      <div id="innhold">
        <Outlet />
      </div>
      <footer className="foot">
        <div className="wrap">
          <nav className="foot-cols" aria-label="Alle sider">
            <div>
              <h2>Øv</h2>
              <ul>
                {pages.map((p) => (
                  <li key={p.to}>
                    <Link to={p.to}>{p.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Lagring</h2>
              <ul>
                <li>Fremgangen lagres i denne nettleseren.</li>
                <li>
                  <SyncButton sync={sync} />
                </li>
                <li>
                  <RestoreButton sync={sync} />
                </li>
              </ul>
            </div>
            <div>
              <h2>Hjelp</h2>
              <ul>
                <li>
                  <AskChatbot />
                </li>
                <li>
                  <RenameButton />
                </li>
                <li>
                  <FeedbackButton from="TDT4110" />
                </li>
                <li>
                  <a href="/llms.txt">llms.txt</a>
                </li>
              </ul>
            </div>
          </nav>
          <div className="foot-base">
            <span>Mattepils · TDT4110 Informasjonsteknologi, grunnkurs</span>
            <SwitchSubject />
          </div>
        </div>
      </footer>
      <LiveChat store={store} />
    </>
  )
}

function NotFound() {
  return (
    <main className="wrap page">
      <p className="kicker">NameError</p>
      <h1 className="h1">Fant ikke siden</h1>
      <p className="row">
        <Link to="/tdt4110" className="btn btn-primary">
          Til oversikten
        </Link>
      </p>
    </main>
  )
}

// Layout for __CODE_UPPER__: tittel, CSS og ramme rundt alle sidene i faget.
import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { AskChatbot } from '#/shared/components/AskChatbot'
import { ChatbotHint } from '#/shared/components/ChatbotHint'
import { StorageWarning } from '#/shared/components/StorageWarning'
import { SwitchSubject } from '#/shared/components/SwitchSubject'
import { store } from '#/subjects/__CODE__/lib/store'
import appCss from '#/subjects/__CODE__/styles.css?url'

export const Route = createFileRoute('/__CODE__')({
  head: () => ({
    meta: [{ title: '__CODE_UPPER__ __NAME__' }, { name: 'description', content: '__CODE_UPPER__ __NAME__ – eksamensøving' }],
    links: [
      { rel: 'icon', href: '/__CODE__/favicon.svg', type: 'image/svg+xml' },
      { rel: 'alternate', type: 'text/markdown', href: '/llms.txt', title: 'Innholdet som tekst for chatboter' },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  component: Layout,
})

function Layout() {
  return (
    <>
      <ChatbotHint />
      <StorageWarning store={store} />
      <header className="border-b border-line">
        <div className="wrap flex h-14 items-center gap-4">
          <Link to="/__CODE__" className="font-bold no-underline">
            __CODE_UPPER__
          </Link>
          <span className="text-muted text-sm">__NAME__</span>
          <AskChatbot className="btn ml-auto" />
          <SwitchSubject className="btn no-underline" />
        </div>
      </header>
      <Outlet />
      <footer className="mt-16 border-t border-line py-8 text-xs">
        <div className="wrap text-muted flex flex-wrap gap-x-6 gap-y-1">
          <span>Fremgangen lagres i denne nettleseren.</span>
          <a href="/llms.txt">For chatboter: /llms.txt</a>
        </div>
      </footer>
    </>
  )
}

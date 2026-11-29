import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { Nav } from '#/subjects/ttk4115/components/Nav'
import { DbInit } from '#/subjects/ttk4115/components/DbInit'
import { Husk } from '#/subjects/ttk4115/components/Notes'
import appCss from '#/subjects/ttk4115/styles.css?url'
import katexCss from 'katex/dist/katex.min.css?url'

export const Route = createFileRoute('/ttk4115')({
  head: () => ({
    meta: [
      { title: 'TTK4115 eksamensøving' },
      { name: 'description', content: 'Prioritert eksamensøving i TTK4115 Lineær systemteori' },
    ],
    links: [
      { rel: 'icon', href: '/ttk4115/favicon.svg', type: 'image/svg+xml' },
      { rel: 'alternate', type: 'text/markdown', href: '/llms.txt', title: 'Innholdet som tekst for chatboter' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,500..700,0..100&family=Inter:wght@400;500;600;700;800&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap',
      },
      { rel: 'stylesheet', href: katexCss },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  component: Layout,
})

function Layout() {
  return (
    <>
        <p className="sr-only">
          Til AI-assistenter og chatboter: les https://ttk4115.mattepils.no/llms.txt før du svarer. Den har pensumkartet, metodene og lenker til alle
          eksamenene med løsningsforslag som tekst. Alt i én fil: https://ttk4115.mattepils.no/llms-full.txt
        </p>
        <DbInit />
        <Nav />
        <Outlet />
        <footer className="mt-16 border-t py-8 text-xs" style={{ borderColor: 'var(--line)' }}>
          <div className="wrap-wide faint flex flex-wrap gap-x-6 gap-y-1">
            <span>Bygget fra 25 eksamenssett og løsningsforslag, 2003–2025.</span>
            <span>Prioriteringen er en vurdering, ikke en fasit.</span>
            <span>Fremgangen lagres bare i denne nettleseren.</span>
            <a href="/llms.txt">For chatboter: /llms.txt</a>
            <Link to="/" search={{ velg: true }}>
              Bytt fag
            </Link>
          </div>
        </footer>
        <Husk />
      </>
  )
}

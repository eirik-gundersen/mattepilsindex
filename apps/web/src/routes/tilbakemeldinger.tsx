// Lista over tilbakemeldinger fra forsiden. Ikke lenket fra noe sted og ikke indeksert, men heller ikke beskyttet.
import { createFileRoute } from '@tanstack/react-router'
import { listFeedback } from '#/feedback/api'
import indexCss from '#/index.css?url'

export const Route = createFileRoute('/tilbakemeldinger')({
  loader: () => listFeedback(),
  headers: () => ({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }),
  head: () => ({
    meta: [{ title: 'Tilbakemeldinger · Mattepils' }, { name: 'robots', content: 'noindex, nofollow' }],
    links: [
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap' },
      { rel: 'stylesheet', href: indexCss },
    ],
  }),
  component: Page,
})

// Fast tidssone, så serveren og nettleseren skriver det samme.
const time = new Intl.DateTimeFormat('nb-NO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Oslo' })

function Page() {
  const items = Route.useLoaderData()
  return (
    <main className="ix fb-page">
      <header className="ix-head">
        <h1 className="ix-title fb-title">Tilbakemeldinger</h1>
        <p className="ix-sub">{items.length}</p>
      </header>
      {items.length ? (
        <ol className="fb-list">
          {items.map((i) => (
            <li key={i.id}>
              <time dateTime={new Date(i.createdAt).toISOString()}>{time.format(i.createdAt)}</time>
              <p>{i.text}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p>Ingen ennå</p>
      )}
    </main>
  )
}

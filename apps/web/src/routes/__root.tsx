// Felles HTML-skall for forsiden og alle fag. Fagene legger til egen tittel, CSS og fonter i sin route.tsx.
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { startAnalytics } from '#/shared/analytics'
import { reloadOnPreloadError } from '#/shared/staleChunks'

export const Route = createRootRoute({
  head: () => ({
    meta: [{ charSet: 'utf-8' }, { name: 'viewport', content: 'width=device-width, initial-scale=1' }, { title: 'Mattepils' }],
  }),
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <main style={{ padding: '3rem 1rem', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
      <h1>Fant ikke siden</h1>
      <a href="/">Til forsiden</a>
    </main>
  ),
})

function RootDocument({ children }: { children: React.ReactNode }) {
  useEffect(startAnalytics, [])
  useEffect(reloadOnPreloadError, [])
  return (
    // Fag kan sette data-* på <html> før React tar over (utseendet i TDT4160), så attributtene kan avvike ved hydrering.
    <html lang="nb" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

// Forsiden på mattepils.no: én knapp per fag. «Husk faget» lagrer valget i en cookie,
// og neste besøk sendes rett videre fra serveren. /?velg viser alltid menyen.
import { createFileRoute, redirect } from '@tanstack/react-router'
import { createIsomorphicFn } from '@tanstack/react-start'
import { getCookie, getRequestHost } from '@tanstack/react-start/server'
import { useState } from 'react'
import { subjectHref } from '#/hosts'
import { getSubject, ROOT_DOMAIN, subjects } from '#/subjects'
import indexCss from '#/index.css?url'

const COOKIE = 'fag'

const readChoice = createIsomorphicFn()
  .server(() => ({ code: getCookie(COOKIE) ?? null, host: getRequestHost() }))
  .client(() => ({
    code: document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))?.[1] ?? null,
    host: location.host,
  }))

/** Lagrer eller sletter valget. Cookien deles med alle subdomener på mattepils.no. */
function writeChoice(code: string | null) {
  const domain = location.hostname.endsWith(ROOT_DOMAIN) ? `; Domain=${ROOT_DOMAIN}` : ''
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = code
    ? `${COOKIE}=${code}; Path=/; Max-Age=31536000; SameSite=Lax${domain}${secure}`
    : `${COOKIE}=; Path=/; Max-Age=0${domain}${secure}`
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { velg?: boolean } => ('velg' in search ? { velg: true } : {}),
  beforeLoad: ({ search }) => {
    const { code, host } = readChoice()
    // Bare koder fra registeret, så cookien aldri kan sende noen til en vilkårlig adresse.
    const href = !search.velg && getSubject(code) ? subjectHref(code!, host) : null
    if (href) throw redirect({ href })
    return { chosen: getSubject(code)?.code ?? null, host }
  },
  loader: ({ context }) => ({ chosen: context.chosen, host: context.host }),
  head: () => ({
    meta: [{ title: 'Mattepils' }, { name: 'description', content: 'Eksamensøving fra Mattepils, ett fag per side.' }],
    links: [
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap' },
      { rel: 'stylesheet', href: indexCss },
    ],
  }),
  component: Index,
})

function Index() {
  const { chosen, host } = Route.useLoaderData()
  const [remember, setRemember] = useState(chosen !== null)

  return (
    <main className="ix">
      <header className="ix-head">
        <h1 className="ix-title">Mattepils</h1>
        <p className="ix-sub">Velg fag</p>
      </header>
      <nav className="ix-grid" aria-label="Fag">
        {subjects.map((s) => {
          const [, letters, digits] = s.code.toUpperCase().match(/^([A-Z]+)(\d+)$/) ?? [, s.code.toUpperCase(), '']
          return (
            <a
              key={s.code}
              className="ix-btn"
              href={subjectHref(s.code, host) ?? undefined}
              aria-current={chosen === s.code ? 'true' : undefined}
              aria-label={`${s.code.toUpperCase()} ${s.name}`}
              onClick={() => remember && writeChoice(s.code)}
            >
              <span className="ix-letters">{letters}</span>
              <span className="ix-digits">{digits}</span>
              <span className="ix-name">{s.name}</span>
              {chosen === s.code && <span className="ix-tag">Husket</span>}
            </a>
          )
        })}
      </nav>
      <div className="ix-foot">
        <label className="ix-switch">
          <input
            type="checkbox"
            role="switch"
            checked={remember}
            onChange={(e) => {
              setRemember(e.target.checked)
              if (!e.target.checked) writeChoice(null)
            }}
          />
          <span>Husk faget jeg velger</span>
        </label>
        <p className="ix-hint">{remember ? 'Neste gang går du rett dit. Tilbake hit: mattepils.no/?velg' : '\u00a0'}</p>
      </div>
    </main>
  )
}

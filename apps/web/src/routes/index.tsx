// Forsiden på mattepils.no: én knapp per fag. «Husk faget» lagrer valget i en cookie.
//
// Med et husket fag vises «Åpner <fag> …» i 2 sekunder med en stor «Velg et annet fag»-knapp før nettleseren
// går videre. Overgangen skjer i nettleseren (ikke som omdirigering fra serveren), så mattepils.no blir liggende
// i historikken: trykker man tilbake fra faget, kommer man til menyen i stedet for å bli sendt videre igjen.
// Slik kommer man seg alltid tilbake, også fra fag som ikke har «Bytt fag». /?velg viser alltid menyen.
import { createFileRoute } from '@tanstack/react-router'
import { createIsomorphicFn } from '@tanstack/react-start'
import { getCookie, getRequestHost } from '@tanstack/react-start/server'
import { useEffect, useState } from 'react'
import { cookieDomain, subjectHref } from '#/hosts'
import { FeedbackButton } from '#/feedback/FeedbackButton'
import { getSubject, subjects } from '#/subjects'

/** Fagene som vises på forsiden. Skjulte fag (hidden) er ute på subdomenet sitt, men ikke her. */
const visible = subjects.filter((s) => !('hidden' in s && s.hidden))
import indexCss from '#/index.css?url'

const COOKIE = 'fag'
const OPEN_DELAY_MS = 2000

const readChoice = createIsomorphicFn()
  .server(() => ({ code: getCookie(COOKIE) ?? null, host: getRequestHost() }))
  .client(() => ({
    code: document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`))?.[1] ?? null,
    host: location.host,
  }))

/** Lagrer eller sletter valget. Cookien deles med alle subdomener på mattepils.no. */
function writeChoice(code: string | null) {
  const domain = cookieDomain(location.hostname)
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = code
    ? `${COOKIE}=${code}; Path=/; Max-Age=31536000; SameSite=Lax${domain ? `; Domain=${domain}` : ''}${secure}`
    : `${COOKIE}=; Path=/; Max-Age=0${domain ? `; Domain=${domain}` : ''}${secure}`
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { velg?: boolean } => ('velg' in search ? { velg: true } : {}),
  beforeLoad: ({ search }) => {
    const { code, host } = readChoice()
    // Bare koder fra registeret, så cookien aldri kan sende noen til en vilkårlig adresse.
    const chosen = getSubject(code)?.code ?? null
    return { chosen, host, open: chosen !== null && !search.velg }
  },
  loader: ({ context }) => ({ chosen: context.chosen, host: context.host, open: context.open }),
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
  const { chosen, host, open } = Route.useLoaderData()
  const [remembered, setRemembered] = useState(chosen)
  const [remember, setRemember] = useState(chosen !== null)
  const [mode, setMode] = useState<'opening' | 'menu'>(open ? 'opening' : 'menu')

  const choose = (code: string | null) => {
    writeChoice(code)
    setRemembered(code)
  }

  if (mode === 'opening' && remembered) {
    return <Opening code={remembered} host={host} onCancel={() => setMode('menu')} />
  }

  return (
    <main className="ix">
      <header className="ix-head">
        <h1 className="ix-title">Mattepils</h1>
        <p className="ix-sub">Velg fag</p>
      </header>
      <nav className="ix-grid" aria-label="Fag">
        {visible.map((s, i) => (
          <SubjectButton key={s.code} code={s.code} host={host} index={i} remembered={remembered === s.code} onClick={() => remember && choose(s.code)} />
        ))}
      </nav>
      <div className="ix-foot">
        <label className="ix-switch">
          <input
            type="checkbox"
            role="switch"
            checked={remember}
            onChange={(e) => {
              setRemember(e.target.checked)
              if (!e.target.checked) choose(null)
            }}
          />
          <span>Husk faget jeg velger</span>
        </label>
        <p className="ix-hint">
          {remembered ? (
            <>
              Husket: <strong>{remembered.toUpperCase()}</strong>. Det åpnes når du går til mattepils.no.{' '}
              <button
                type="button"
                className="ix-link"
                onClick={() => {
                  choose(null)
                  setRemember(false)
                }}
              >
                Glem
              </button>
            </>
          ) : remember ? (
            'Neste gang du går til mattepils.no, åpnes faget du velger. Du kan alltid bytte.'
          ) : (
            '\u00a0'
          )}
        </p>
      </div>
      <FeedbackButton />
    </main>
  )
}

function SubjectButton({
  code,
  host,
  index,
  remembered,
  big,
  onClick,
}: {
  code: string
  host: string
  index: number
  remembered?: boolean
  big?: boolean
  onClick?: () => void
}) {
  const s = getSubject(code)!
  const [, letters, digits] = s.code.toUpperCase().match(/^([A-Z]+)(\d+)$/) ?? [, s.code.toUpperCase(), '']
  return (
    <a
      className={big ? 'ix-btn ix-btn-big' : 'ix-btn'}
      style={{ '--c': `var(--c${(index % 6) + 1})` } as React.CSSProperties}
      href={subjectHref(s.code, host) ?? undefined}
      aria-current={remembered ? 'true' : undefined}
      aria-label={`${s.code.toUpperCase()} ${s.name}`}
      onClick={onClick}
    >
      <span className="ix-letters">{letters}</span>
      <span className="ix-digits">{digits}</span>
      <span className="ix-name">{s.name}</span>
      {remembered && !big && <span className="ix-tag">Husket</span>}
    </a>
  )
}

/** «Åpner TTK4115 …» i 2 sekunder, med en stor knapp for å velge noe annet. */
function Opening({ code, host, onCancel }: { code: string; host: string; onCancel: () => void }) {
  const target = subjectHref(code, host)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!target) return onCancel()
    // Kommer man tilbake fra faget med tilbake-knappen, skal menyen vises, ikke en ny overgang.
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (nav?.type === 'back_forward') return onCancel()
    const onShow = (e: PageTransitionEvent) => e.persisted && onCancel()
    window.addEventListener('pageshow', onShow)
    setRunning(true)
    // assign, ikke replace: mattepils.no skal ligge i historikken så tilbake-knappen virker.
    const t = setTimeout(() => location.assign(target), OPEN_DELAY_MS)
    return () => {
      clearTimeout(t)
      window.removeEventListener('pageshow', onShow)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])

  return (
    <main className="ix ix-open">
      <p className="ix-sub" aria-live="polite">
        Åpner {code.toUpperCase()} …
      </p>
      <div className="ix-open-btn">
        <SubjectButton code={code} host={host} index={Math.max(0, visible.findIndex((s) => s.code === code))} big />
      </div>
      <div className={running ? 'ix-bar ix-bar-run' : 'ix-bar'} style={{ '--ms': `${OPEN_DELAY_MS}ms` } as React.CSSProperties}>
        <span />
      </div>
      <button type="button" className="ix-other" onClick={onCancel}>
        Velg et annet fag
      </button>
      <p className="ix-hint">Du kan også trykke tilbake i nettleseren når du er i faget.</p>
    </main>
  )
}

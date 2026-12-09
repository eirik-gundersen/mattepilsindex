// «Aktiver konto fra tilgangskode» ved Tilbakemelding, med «Glemt koden?». Skjules når kontoen alt er aktiv. Se docs/sync.md.
import { useEffect, useState } from 'react'
import { usePanel } from './panel'
import type { Sync, SyncResult } from './types'

type Notice = { kind: 'ok' | 'err'; text: string } | null

export function RestoreButton({ sync }: { sync: Sync }) {
  const { status } = sync.useSyncState()
  const [mode, setMode] = useState<'code' | 'forgot'>('code')
  const [code, setCode] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const [activated, setActivated] = useState(false)
  const panel = usePanel<HTMLInputElement>(() => {
    setNotice(null)
    setMode('code')
    setActivated(false)
  })

  useEffect(() => {
    if (panel.open) panel.first.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  // Hold plassen mens vi ikke vet om det finnes en konto, som SyncButton. Forsvinner den, blir siden kortere, og da står
  // en side som er scrollet helt ned fortsatt nederst ved refresh.
  if (status === 'loading') {
    return (
      <div className="fb sy" aria-hidden="true">
        <span className="fb-btn sy-toggle sy-ghost">Aktiver konto fra tilgangskode</span>
      </div>
    )
  }

  // Kontoen er alt aktiv. Rett etter aktivering står panelet med beskjeden til det lukkes.
  const active = status !== 'off'
  if (active && !(panel.open && activated)) return null

  async function run(action: () => Promise<SyncResult>, ok: string) {
    if (busy) return false
    setBusy(true)
    setNotice(null)
    try {
      const res = await action()
      setNotice(res.ok ? { kind: 'ok', text: ok } : { kind: 'err', text: res.message })
      return res.ok
    } catch {
      setNotice({ kind: 'err', text: 'Noe gikk galt. Prøv igjen.' })
      return false
    } finally {
      setBusy(false)
    }
  }

  async function activate(e: React.FormEvent) {
    e.preventDefault()
    setActivated(true)
    const ok = await run(() => sync.activate(code.trim()), 'Kontoen er aktiv. Dataene er hentet.')
    if (ok) {
      setCode('')
      // Skjemaet forsvinner; fokus til «Lukk» så tastaturbrukere ikke mister plassen.
      panel.toggle.current?.focus()
    } else setActivated(false)
  }

  async function forgot(e: React.FormEvent) {
    e.preventDefault()
    if (await run(() => sync.forgot(email.trim()), 'Hvis e-posten har en konto, får du nye koder om litt. De gamle slutter å virke.'))
      setEmail('')
  }

  const switchTo = (m: 'code' | 'forgot') => {
    setNotice(null)
    setMode(m)
  }

  const message = (
    <p className={`sy-msg${notice?.kind === 'err' ? ' sy-err' : ''}`} role="status">
      {notice?.text}
    </p>
  )

  return (
    <div className="fb sy" onKeyDown={panel.onKeyDown}>
      {panel.open && active && (
        <div id="aktiver-konto" className="fb-panel sy-panel" role="group" aria-label="Aktiver konto">
          {message}
        </div>
      )}
      {panel.open && !active && mode === 'code' && (
        <form id="aktiver-konto" className="fb-panel sy-panel" onSubmit={activate} aria-label="Aktiver konto">
          <label htmlFor="sy-code" className="sy-label">
            Tilgangskode
          </label>
          <p className="sy-help">Dataene på serveren hentes og slås sammen med det som ligger her. Nyeste endring vinner.</p>
          <div className="sy-row">
            <input
              id="sy-code"
              ref={panel.first}
              className="input sy-input sy-code"
              required
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              value={code}
              readOnly={busy}
              onChange={(e) => setCode(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>
              {busy ? 'Aktiverer …' : 'Aktiver'}
            </button>
          </div>
          {message}
          <button type="button" className="sy-link" onClick={() => switchTo('forgot')}>
            Glemt koden?
          </button>
        </form>
      )}
      {panel.open && !active && mode === 'forgot' && (
        <form id="aktiver-konto" className="fb-panel sy-panel" onSubmit={forgot} aria-label="Glemt koden">
          <label htmlFor="sy-forgot" className="sy-label">
            E-post
          </label>
          <p className="sy-help">Vi sender nye koder til e-posten du brukte da du skrudde på online lagring.</p>
          <div className="sy-row">
            <input
              id="sy-forgot"
              ref={panel.first}
              className="input sy-input"
              type="email"
              autoComplete="email"
              required
              value={email}
              readOnly={busy}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>
              {busy ? 'Sender …' : 'Send ny kode'}
            </button>
          </div>
          {message}
          <button type="button" className="sy-link" onClick={() => switchTo('code')}>
            Har du koden? Aktiver her
          </button>
        </form>
      )}
      <button
        type="button"
        ref={panel.toggle}
        className="fb-btn sy-toggle"
        aria-expanded={panel.open}
        aria-controls={panel.open ? 'aktiver-konto' : undefined}
        onClick={panel.onToggle}
      >
        {panel.open ? 'Lukk' : 'Aktiver konto fra tilgangskode'}
      </button>
    </div>
  )
}

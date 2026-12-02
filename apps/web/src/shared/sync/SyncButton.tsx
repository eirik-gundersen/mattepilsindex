// «Skru på online lagring» i bunnteksten, og status/innstillinger når kontoen er aktiv. Se docs/sync.md.
// Bruker fagets egne klasser (.fb, .fb-btn, .fb-panel som Tilbakemelding, .btn, .input) og sync.css for resten.
import { useEffect, useState } from 'react'
import { usePanel } from './panel'
import type { Sync, SyncResult } from './types'

type Notice = { kind: 'ok' | 'err'; text: string } | null

const TODAY = new Intl.DateTimeFormat('nb-NO', { timeStyle: 'short' })
const OTHER = new Intl.DateTimeFormat('nb-NO', { dateStyle: 'medium', timeStyle: 'short' })

function savedLabel(ms?: number) {
  if (!ms) return 'Ikke lagret ennå'
  const d = new Date(ms)
  const sameDay = d.toDateString() === new Date().toDateString()
  return `Sist lagret ${(sameDay ? TODAY : OTHER).format(d)}`
}

export function SyncButton({ sync }: { sync: Sync }) {
  const state = sync.useSyncState()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const panel = usePanel<HTMLInputElement & HTMLButtonElement>(() => setNotice(null))
  const active = state.status !== 'off' && state.status !== 'loading'

  // Når kontoen skrus på eller av mens panelet er åpent, byttes innholdet; flytt fokus til det nye.
  useEffect(() => {
    if (panel.open) panel.first.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  // Ikke vis noe før vi vet om det finnes en konto, men hold plassen så bunnteksten ikke hopper.
  if (state.status === 'loading') {
    return (
      <div className="fb sy sy-sync" aria-hidden="true">
        <span className="btn btn-sm sy-toggle sy-ghost">Skru på online lagring</span>
      </div>
    )
  }

  async function run(action: () => Promise<SyncResult>, ok: string) {
    if (busy) return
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

  async function enable(e: React.FormEvent) {
    e.preventDefault()
    if (await run(() => sync.enable(email.trim()), 'Online lagring er på. Sjekk e-posten din for koden.')) setEmail('')
  }

  function signOut() {
    if (!confirm('Skru av online lagring på denne enheten? Dataene blir liggende både her og på serveren.')) return
    void run(() => sync.signOut(), 'Online lagring er skrudd av på denne enheten.')
  }

  function deleteAccount() {
    if (!confirm('Slette kontoen og alt som er lagret på serveren? Dataene på denne enheten blir liggende.')) return
    void run(() => sync.deleteAccount(), 'Kontoen og dataene på serveren er slettet.')
  }

  const label =
    state.status === 'saving' ? 'Lagrer …' : state.status === 'error' ? 'Online lagring: feil' : active ? 'Online lagring: på' : 'Skru på online lagring'

  const message = (
    <p className={`sy-msg${notice?.kind === 'err' ? ' sy-err' : ''}`} role="status">
      {notice?.text}
    </p>
  )

  return (
    <div className="fb sy sy-sync" onKeyDown={panel.onKeyDown}>
      {panel.open && !active && (
        <form id="online-lagring" className="fb-panel sy-panel" onSubmit={enable} aria-label="Online lagring">
          {message}
          <div className="sy-info">
            <p>Dataene i faget lagres også på serveren, og en tilgangskode sendes til e-posten din.</p>
            <p>
              Koden brukes til å få tilbake dataene hvis de går tapt eller du bytter enhet. Ta vare på e-posten. E-posten
              brukes bare til dette.
            </p>
          </div>
          <label htmlFor="sy-email" className="sy-label">
            E-post
          </label>
          <input
            id="sy-email"
            ref={panel.first}
            className="input sy-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            readOnly={busy}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="sy-actions">
            <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>
              {busy ? 'Skrur på …' : 'Skru på'}
            </button>
            <button type="button" className="btn btn-sm" onClick={panel.close}>
              Avbryt
            </button>
          </div>
        </form>
      )}
      {panel.open && active && (
        <div id="online-lagring" className="fb-panel sy-panel" role="group" aria-label="Online lagring">
          {message}
          <p className="sy-title">Online lagring er på</p>
          <dl className="sy-meta">
            {state.email && (
              <div>
                <dt>E-post</dt>
                <dd>{state.email}</dd>
              </div>
            )}
            <div>
              <dt>Status</dt>
              <dd>{state.status === 'saving' ? 'Lagrer …' : state.status === 'error' ? (state.error ?? 'Feil') : savedLabel(state.savedAt)}</dd>
            </div>
          </dl>
          <div className="sy-actions">
            <button
              type="button"
              ref={panel.first}
              className="btn btn-sm btn-primary"
              disabled={busy || state.status === 'saving'}
              onClick={() => void run(() => sync.saveNow(), 'Lagret.')}
            >
              Lagre nå
            </button>
            <button type="button" className="btn btn-sm" disabled={busy} onClick={signOut}>
              Skru av på denne enheten
            </button>
          </div>
          <button type="button" className="sy-link" disabled={busy} onClick={deleteAccount}>
            Slett konto og data på serveren
          </button>
        </div>
      )}
      <button
        type="button"
        ref={panel.toggle}
        className={`btn btn-sm sy-toggle sy-${state.status}`}
        aria-expanded={panel.open}
        aria-controls={panel.open ? 'online-lagring' : undefined}
        title={state.status === 'error' ? state.error : undefined}
        onClick={panel.onToggle}
      >
        {panel.open ? 'Lukk' : label}
      </button>
    </div>
  )
}

// Etter en deploy finnes bare de nye JS-filene. En fane som ble åpnet før deployen, ber om de gamle (med gammel hash)
// og får 404 når den laster noe dynamisk: en rute, editoren eller visningen av en delt notatside. Da laster vi siden
// på nytt, så den får de nye filene. Bare én gang per halvminutt, så en ekte feil ikke gir en evig løkke.
import { lazy, type ComponentType } from 'react'

const KEY = 'mattepils:ny-versjon'
const WINDOW_MS = 30_000

/** Laster siden på nytt hvis det ikke nettopp er gjort. Gir false hvis vi allerede har prøvd. */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0)
    if (Date.now() - last < WINDOW_MS) return false
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    return false
  }
  location.reload()
  return true
}

/** Pauser mellom nye forsøk. Rett etter en deploy kan en ny fil svare 500 noen sekunder før den er ute overalt. */
const RETRY_MS = [1_000, 3_000]

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Prøver importen på nytt noen ganger før den gir opp. */
export async function loadWithRetry<T>(load: () => Promise<T>, delays = RETRY_MS): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await load()
    } catch (error) {
      if (i >= delays.length) throw error
      await wait(delays[i])
    }
  }
}

/**
 * Som React.lazy, men tåler en deploy: først nye forsøk (fila kan være på vei ut), så laster siden seg på nytt én gang
 * (fila er borte fordi fanen er fra før deployen).
 */
export function lazyFresh<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    loadWithRetry(load).catch((error: unknown) => {
      // Siden lastes på nytt: vis ingenting i mellomtiden i stedet for en feilside.
      if (reloadForNewVersion()) return new Promise<never>(() => {})
      throw error
    }),
  )
}

/** Vite sender `vite:preloadError` når en dynamisk import feiler (f.eks. en rute). */
export function reloadOnPreloadError() {
  const on = (e: Event) => {
    if (reloadForNewVersion()) e.preventDefault()
  }
  addEventListener('vite:preloadError', on)
  return () => removeEventListener('vite:preloadError', on)
}

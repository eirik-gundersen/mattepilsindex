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

/** Som React.lazy, men laster siden på nytt (én gang) hvis fila er borte etter en deploy. */
export function lazyFresh<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().catch((error: unknown) => {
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

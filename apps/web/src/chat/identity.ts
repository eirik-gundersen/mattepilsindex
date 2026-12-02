// Samme chatnavn i alle fag. Hvert fag har sin egen localStorage (eget subdomene), så id-en navnet regnes ut fra
// ligger også i cookien CHAT_COOKIE på .mattepils.no, som alle fagene kan lese.
// Regelen: finnes cookien, bruker faget den. Ellers blir fagets egen id (eller en ny) lagt i cookien. Den første
// faget man besøker etter dette, bestemmer altså navnet, og de andre fagene tar det etter.
import { SEED_PATTERN } from './rules'

export const CHAT_COOKIE = 'mp_chat'
const MAX_AGE = 400 * 24 * 60 * 60

/** Domenet cookien skal deles på, eller null når verten ikke er mattepils.no (localhost, workers.dev). */
export function cookieDomain(hostname: string): string | null {
  return hostname === 'mattepils.no' || hostname.endsWith('.mattepils.no') ? '.mattepils.no' : null
}

/** Id-en fra en cookie-streng, eller null hvis den mangler eller er ugyldig. */
export function seedFromCookie(cookie: string): string | null {
  for (const part of cookie.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === CHAT_COOKIE) {
      const seed = decodeURIComponent(v.join('='))
      return SEED_PATTERN.test(seed) ? seed : null
    }
  }
  return null
}

export function seedCookie(seed: string, hostname: string, secure: boolean): string {
  const domain = cookieDomain(hostname)
  return [`${CHAT_COOKIE}=${seed}`, 'Path=/', `Max-Age=${MAX_AGE}`, 'SameSite=Lax', ...(secure ? ['Secure'] : []), ...(domain ? [`Domain=${domain}`] : [])].join('; ')
}

export function readSharedSeed(): string | null {
  try {
    return seedFromCookie(document.cookie)
  } catch {
    return null
  }
}

export function writeSharedSeed(seed: string) {
  try {
    document.cookie = seedCookie(seed, location.hostname, location.protocol === 'https:')
  } catch {}
}

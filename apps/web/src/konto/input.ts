// Validerer data fra klienten og formaterer cookie og skjult e-post.
import { COOKIE, EMAIL_PATTERN, MAX_EMAIL, SUBJECT_PATTERN, isSyncedKey, normalizeCode, type SnapshotInput } from '#/shared/sync/api'

export function accountCookie(url: URL, code = ''): string {
  const local = url.hostname === 'localhost' || url.hostname.endsWith('.localhost')
  const production = url.hostname === 'mattepils.no' || url.hostname.endsWith('.mattepils.no')
  const age = code ? 400 * 24 * 60 * 60 : 0
  return [
    `${COOKIE}=${code}`, 'HttpOnly', 'SameSite=Lax', 'Path=/', `Max-Age=${age}`,
    ...(local && url.protocol === 'http:' ? [] : ['Secure']),
    ...(production ? ['Domain=.mattepils.no'] : []),
  ].join('; ')
}

export function cookieCode(header: string | null): string | null {
  const cookie = header?.split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE}=`))
  return cookie ? normalizeCode(cookie.slice(COOKIE.length + 1)) : null
}

export function maskEmail(email: string): string {
  return `${Array.from(email)[0]}••••${email.slice(email.lastIndexOf('@'))}`
}

export function emailInput(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  // Bindingen skal få én enkelt adresse, uten visningsnavn eller adresselister.
  return email.length <= MAX_EMAIL && EMAIL_PATTERN.test(email) && !/[<>,;()"'\\\x00-\x1f\x7f]/.test(email) ? email : null
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function snapshotInput(value: unknown, subject: string): SnapshotInput | null {
  if (!SUBJECT_PATTERN.test(subject) || !isRecord(value)) return null
  const { v, data, times } = value
  if (v !== 1 || value.subject !== subject || !isRecord(data) || !isRecord(times)) return null

  const entries = Object.entries(times)
  if (!entries.every((entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]))) return null
  return {
    v,
    subject,
    data: Object.fromEntries(Object.entries(data).filter(([key]) => isSyncedKey(key))),
    times: Object.fromEntries(entries.filter(([key]) => isSyncedKey(key))),
  }
}

export class BodyTooBig extends Error {}

export async function readBody(request: Request, max: number): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(request.headers.get('content-length')) > max) throw new BodyTooBig()
  if (!request.body) return new Uint8Array()

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > max) {
        await reader.cancel()
        throw new BodyTooBig()
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const body = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body
}

export function parseJson(body: Uint8Array<ArrayBuffer>): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body))
  } catch {
    return null
  }
}

// Håndterer konto, tilgangskoder og sikkerhetskopier under /api/konto.
import {
  API, FILE_ID_PATTERN, MAX_FILE_BYTES, MAX_SNAPSHOT_BYTES, SUBJECT_PATTERN, normalizeCode, type ApiError,
} from '#/shared/sync/api'
import { generateCode, sha256 } from './code'
import {
  ADDRESS_LIMIT, DAY, HOUR, accountByHash, accountsForRecovery, createAccount, initDb, monthHasRoom,
  removeAccount, reserveMail, setCode, takeAttempt, touchAccount, withAccountWrite,
} from './db'
import { BodyTooBig, accountCookie, cookieCode, emailInput, isRecord, parseJson, readBody, snapshotInput } from './input'
import { sendCode } from './mail'
import { accountInfo, deleteAccount, getFile, getSnapshot, listFiles, saveFile, saveSnapshot, storageWrite } from './storage'

// Samme opprinnelser som /api/latex.
const OWN_ORIGIN = /^https?:\/\/([a-z0-9-]+\.)*(mattepils\.no|localhost(:\d+)?|[a-z0-9-]+\.workers\.dev)$/i
const FORM_BYTES = 4096

function json(body: unknown, status = 200, cookie?: string): Response {
  const headers = new Headers({ 'cache-control': 'no-store' })
  if (cookie !== undefined) headers.set('set-cookie', cookie)
  return Response.json(body, { status, headers })
}

const error = (code: ApiError, status: number) => json({ error: code }, status)
const signedOut = (url: URL) => json({ error: 'signed-out' }, 401, accountCookie(url))
const ok = () => json({ ok: true })

function storageResponse(result: 'ok' | 'signed-out' | 'limit' | 'too-big' | { savedAt: number }, url: URL): Response {
  if (result === 'ok') return ok()
  if (result === 'signed-out') return signedOut(url)
  if (result === 'limit') return error('limit', 429)
  if (result === 'too-big') return error('too-big', 413)
  return json(result)
}

async function form(request: Request): Promise<Record<string, unknown> | null> {
  const value = parseJson(await readBody(request, FORM_BYTES))
  return isRecord(value) ? value : null
}

function ipHash(request: Request): Promise<string> {
  return sha256(`mattepils-konto:ip:${request.headers.get('cf-connecting-ip') ?? 'ukjent'}`)
}

async function activate(request: Request, url: URL): Promise<Response> {
  if (!await takeAttempt(`aktiver:${await ipHash(request)}`, 10, 10 * 60 * 1000)) return error('limit', 429)
  const input = (await form(request))?.code
  const code = typeof input === 'string' ? normalizeCode(input) : null
  if (!code) return error('invalid', 400)
  const account = await accountByHash(await sha256(code))
  if (!account) return error('unknown-code', 404)
  await touchAccount(account)
  return json({ info: await accountInfo(account) }, 200, accountCookie(url, code))
}

async function startAccount(email: string, url: URL): Promise<Response> {
  const code = generateCode()
  const id = crypto.randomUUID()
  const hash = await sha256(code)
  const result = await withAccountWrite(id, async (_, keepLock) => {
    const account = await createAccount(id, email, hash)
    let sent = false
    try {
      if (!await reserveMail(id, 'start')) return error('mail-quota', 503)
      sent = await sendCode(email, code)
      if (!sent) return error('mail-failed', 502)
    } finally {
      if (!sent) {
        await keepLock()
        await removeAccount(id)
      }
    }
    return json({ info: await accountInfo(account) }, 200, accountCookie(url, code))
  })
  return result ?? error('limit', 429)
}

async function recoverAccounts(email: string, addressKey: string): Promise<Response> {
  const accounts = await accountsForRecovery(email)
  for (const [index, account] of accounts.entries()) {
    // Det første forsøket er talt allerede, også når adressen ikke har noen konto.
    if (index > 0 && !await takeAttempt(addressKey, ADDRESS_LIMIT, DAY)) break
    const result = await storageWrite(account, async (current, keepLock) => {
      const code = generateCode()
      const hash = await sha256(code)
      if (!await reserveMail(current.id, 'glemt')) return 'mail-quota'
      if (await sendCode(email, code)) {
        await keepLock()
        await setCode(current.id, hash)
      }
      return 'ok'
    })
    if (result === 'mail-quota') return error('mail-quota', 503)
  }
  return ok()
}

async function requestMail(request: Request, url: URL, action: 'start' | 'glemt'): Promise<Response> {
  if (!await takeAttempt(`e-post-ip:${await ipHash(request)}`, 5, HOUR)) return error('limit', 429)
  const email = emailInput((await form(request))?.email)
  if (!email) return error('invalid', 400)
  const addressKey = `e-post:${await sha256(email)}`
  if (!await takeAttempt(addressKey, ADDRESS_LIMIT, DAY)) return error('limit', 429)
  if (!await monthHasRoom()) return error('mail-quota', 503)
  return action === 'start' ? startAccount(email, url) : recoverAccounts(email, addressKey)
}

function fileContentType(request: Request): string | null {
  const type = request.headers.get('content-type') ?? 'application/octet-stream'
  const mime = type.split(';', 1)[0].trim().toLowerCase()
  return mime === 'application/octet-stream' || /^image\/[a-z0-9!#$&^_.+-]+$/.test(mime) ? type : null
}

const objectResponse = (object: R2ObjectBody | null, fallback: string) => object
  ? new Response(object.body, {
    headers: {
      'content-type': object.httpMetadata?.contentType ?? fallback,
      'cache-control': 'no-store',
      'content-security-policy': 'sandbox',
      'x-content-type-options': 'nosniff',
    },
  })
  : error('not-found', 404)

/**
 * Konto-id-en bak cookien, for live chat: da følger brukernavnet kontoen til alle enheter. null uten konto, og hvis
 * D1 ikke svarer (chatten skal virke likevel).
 */
export async function accountIdFromCookie(request: Request): Promise<string | null> {
  const code = cookieCode(request.headers.get('cookie'))
  if (!code) return null
  try {
    await initDb()
    return (await accountByHash(await sha256(code)))?.id ?? null
  } catch {
    return null
  }
}

async function handle(request: Request, url: URL): Promise<Response> {
  const { method } = request
  const path = url.pathname.slice(API.length)
  if (method === 'POST' && path === '/logg-ut') return json({ ok: true }, 200, accountCookie(url))

  await initDb()
  if (method === 'POST') {
    if (path === '/start' || path === '/glemt') return requestMail(request, url, path === '/start' ? 'start' : 'glemt')
    if (path === '/aktiver') return activate(request, url)
  }

  const code = cookieCode(request.headers.get('cookie'))
  const account = code ? await accountByHash(await sha256(code)) : null
  if (!account) return signedOut(url)
  await touchAccount(account)

  if (path === '') {
    if (method === 'GET') return json({ info: await accountInfo(account) })
    if (method === 'DELETE') {
      const result = await deleteAccount(account)
      return result === 'ok' ? json({ ok: true }, 200, accountCookie(url)) : storageResponse(result, url)
    }
  }

  const [, resource, subject, id, ...rest] = path.split('/')
  if (subject === undefined || !SUBJECT_PATTERN.test(subject) || rest.length) return error('not-found', 404)

  if (resource === 'fag' && id === undefined) {
    if (method === 'GET') return objectResponse(await getSnapshot(account, subject), 'application/json')
    if (method === 'PUT') {
      const input = snapshotInput(parseJson(await readBody(request, MAX_SNAPSHOT_BYTES)), subject)
      if (!input) return error('invalid', 400)
      return storageResponse(await saveSnapshot(account, input), url)
    }
  }
  if (resource === 'filer' && id === undefined && method === 'GET') return json({ ids: await listFiles(account, subject) })
  if (resource === 'fil' && id !== undefined && FILE_ID_PATTERN.test(id)) {
    if (method === 'GET') return objectResponse(await getFile(account, subject, id), 'application/octet-stream')
    if (method === 'PUT') {
      const type = fileContentType(request)
      if (!type) return error('invalid', 400)
      const bytes = await readBody(request, MAX_FILE_BYTES)
      return storageResponse(await saveFile(account, subject, id, bytes, type), url)
    }
  }
  return error('not-found', 404)
}

/** Nettlesere sender ikke Origin på vanlige GET fra samme side, men Sec-Fetch-Site sier hvor kallet kom fra. */
function fromOwnSite(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (origin) return OWN_ORIGIN.test(origin)
  const site = request.headers.get('sec-fetch-site')
  return request.method === 'GET' && (site === 'same-origin' || site === 'same-site')
}

export async function kontoHandler(request: Request): Promise<Response> {
  if (!fromOwnSite(request)) return error('origin', 403)
  try {
    return await handle(request, new URL(request.url))
  } catch (cause) {
    if (cause instanceof BodyTooBig) return error('too-big', 413)
    console.error('[konto] Kallet feilet', cause)
    return error('error', 500)
  }
}

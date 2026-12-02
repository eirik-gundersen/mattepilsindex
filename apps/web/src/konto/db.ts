// Oppretter D1-skjemaet og håndterer kontoer, grenser og samtidige endringer.
import { env, waitUntil } from 'cloudflare:workers'

export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR
export const ADDRESS_LIMIT = 3
export const MONTH_LIMIT = 2500

export type Account = {
  id: string
  email: string
  code_hash: string
  created_at: number
  last_seen_at: number
  bytes: number
}

let schema: Promise<void> | undefined
let nextCleanupAt = 0

export function initDb(): Promise<void> {
  if (schema) return schema
  schema = env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY, email TEXT NOT NULL, code_hash TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, bytes INTEGER NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS mail_log (
      id TEXT PRIMARY KEY, account_id TEXT, kind TEXT NOT NULL, sent_at INTEGER NOT NULL
    )`),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS attempts (key TEXT NOT NULL, at INTEGER NOT NULL)'),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS account_writes (
      account_id TEXT PRIMARY KEY, token TEXT NOT NULL, expires_at INTEGER NOT NULL
    )`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS accounts_email ON accounts(email)'),
    // UNIQUE på code_hash oppretter indeksen for kodeoppslag.
    env.DB.prepare('CREATE INDEX IF NOT EXISTS mail_log_sent ON mail_log(sent_at)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS mail_log_account ON mail_log(account_id, kind, sent_at)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS attempts_key_at ON attempts(key, at)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS attempts_at ON attempts(at)'),
  ]).then(() => {}, error => {
    schema = undefined
    throw error
  })
  waitUntil(schema.catch(() => {}))
  return schema
}

export async function takeAttempt(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now()
  if (now >= nextCleanupAt) {
    nextCleanupAt = now + HOUR
    waitUntil(env.DB.batch([
      env.DB.prepare('DELETE FROM attempts WHERE at <= ?').bind(now - DAY),
      env.DB.prepare('DELETE FROM mail_log WHERE account_id IS NULL AND sent_at < ?').bind(monthStart(now)),
    ]).catch(() => {
      nextCleanupAt = 0
    }))
  }
  const result = await env.DB.prepare(`
    INSERT INTO attempts (key, at)
    SELECT ?, ? WHERE (
      SELECT COUNT(*) FROM attempts WHERE key = ? AND at > ?
    ) < ?
  `).bind(key, now, key, now - windowMs, max).run()
  return result.meta.changes === 1
}

function monthStart(now: number): number {
  const date = new Date(now)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)
}

export async function monthHasRoom(): Promise<boolean> {
  const count = await env.DB.prepare('SELECT COUNT(*) AS count FROM mail_log WHERE sent_at >= ?')
    .bind(monthStart(Date.now())).first<number>('count')
  return (count ?? 0) < MONTH_LIMIT
}

export async function reserveMail(accountId: string, kind: 'start' | 'glemt'): Promise<boolean> {
  // Sjekk og reserver i samme spørring, også når flere forespørsler sender samtidig.
  const now = Date.now()
  const result = await env.DB.prepare(`
    INSERT INTO mail_log (id, account_id, kind, sent_at)
    SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM mail_log WHERE sent_at >= ?) < ?
  `).bind(crypto.randomUUID(), accountId, kind, now, monthStart(now), MONTH_LIMIT).run()
  return result.meta.changes === 1
}

export async function createAccount(id: string, email: string, hash: string): Promise<Account> {
  const now = Date.now()
  await env.DB.prepare(`
    INSERT INTO accounts (id, email, code_hash, created_at, last_seen_at, bytes)
    VALUES (?, ?, ?, ?, ?, 0)
  `).bind(id, email, hash, now, now).run()
  return { id, email, code_hash: hash, created_at: now, last_seen_at: now, bytes: 0 }
}

export function accountByHash(hash: string): Promise<Account | null> {
  return env.DB.prepare('SELECT * FROM accounts WHERE code_hash = ?').bind(hash).first<Account>()
}

export async function accountsForRecovery(email: string): Promise<Account[]> {
  // Gi kontoer som har ventet lengst første tur når adressen har flere kontoer enn døgnkvoten.
  const { results } = await env.DB.prepare(`
    SELECT * FROM accounts WHERE email = ?
    ORDER BY COALESCE((
      SELECT MAX(sent_at) FROM mail_log WHERE account_id = accounts.id AND kind = 'glemt'
    ), 0), created_at, id
    LIMIT ?
  `).bind(email, ADDRESS_LIMIT).all<Account>()
  return results
}

export async function setCode(accountId: string, hash: string): Promise<void> {
  await env.DB.prepare('UPDATE accounts SET code_hash = ? WHERE id = ?').bind(hash, accountId).run()
}

export async function touchAccount(account: Account): Promise<void> {
  const now = Date.now()
  if (account.last_seen_at > now - HOUR) return
  await env.DB.prepare('UPDATE accounts SET last_seen_at = ? WHERE id = ? AND last_seen_at <= ?')
    .bind(now, account.id, now - HOUR).run()
}

export async function setBytes(accountId: string, bytes: number): Promise<void> {
  await env.DB.prepare('UPDATE accounts SET bytes = ? WHERE id = ?').bind(bytes, accountId).run()
}

export async function removeAccount(accountId: string): Promise<void> {
  // Behold bare anonyme kvoteposter ut måneden, så sletting ikke frigjør sendekvote.
  await env.DB.batch([
    env.DB.prepare(`
      UPDATE mail_log SET account_id = NULL, kind = 'slettet'
      WHERE account_id = ? AND sent_at >= ?
    `).bind(accountId, monthStart(Date.now())),
    env.DB.prepare('DELETE FROM mail_log WHERE account_id = ?').bind(accountId),
    env.DB.prepare('DELETE FROM accounts WHERE id = ?').bind(accountId),
  ])
}

const WRITE_LEASE = 2 * 60 * 1000

export async function withAccountWrite<T>(
  accountId: string,
  write: (repair: boolean, keepLock: () => Promise<void>) => Promise<T>,
): Promise<T | null> {
  const token = crypto.randomUUID()
  const operation = async () => {
    const now = Date.now()
    let expiresAt = now + WRITE_LEASE
    const inserted = await env.DB.prepare('INSERT OR IGNORE INTO account_writes VALUES (?, ?, ?)')
      .bind(accountId, token, expiresAt).run()
    const repair = inserted.meta.changes === 0
    if (repair) {
      const taken = await env.DB.prepare(`
        UPDATE account_writes SET token = ?, expires_at = ? WHERE account_id = ? AND expires_at <= ?
      `).bind(token, expiresAt, accountId, now).run()
      if (taken.meta.changes === 0) return null
    }
    // Lange operasjoner fornyer låsen ved behov. Et avbrutt kall blir til slutt mulig å ta over.
    const keepLock = async () => {
      const time = Date.now()
      if (time < expiresAt - WRITE_LEASE / 2) return
      const result = await env.DB.prepare(`
        UPDATE account_writes SET expires_at = ? WHERE account_id = ? AND token = ?
      `).bind(time + WRITE_LEASE, accountId, token).run()
      if (result.meta.changes === 0) throw new Error('Kontolåsen er utløpt')
      expiresAt = time + WRITE_LEASE
    }
    try {
      const result = await write(repair, keepLock)
      await env.DB.prepare('DELETE FROM account_writes WHERE account_id = ? AND token = ?').bind(accountId, token).run()
      return result
    } catch (error) {
      // Neste forsøk teller R2 på nytt hvis et kall stoppet mellom R2 og D1.
      await env.DB.prepare('UPDATE account_writes SET expires_at = 0 WHERE account_id = ? AND token = ?')
        .bind(accountId, token).run()
      throw error
    }
  }

  const pending = operation()
  waitUntil(pending.catch(() => {}))
  return pending
}

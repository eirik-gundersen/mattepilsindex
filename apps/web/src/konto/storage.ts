// Lagrer snapshots og filer i R2 og fører størrelsen per konto i D1.
import { env } from 'cloudflare:workers'
import { MAX_ACCOUNT_BYTES, MAX_SNAPSHOT_BYTES, SUBJECT_PATTERN, type AccountInfo, type SnapshotInput } from '#/shared/sync/api'
import { accountByHash, removeAccount, setBytes, withAccountWrite, type Account } from './db'
import { maskEmail } from './input'

const SNAPSHOT_INTERVAL = 10_000
const prefix = (account: Account) => `kontoer/${account.id}/`
const snapshotKey = (account: Account, subject: string) => `${prefix(account)}fag/${subject}.json`
const filePrefix = (account: Account, subject: string) => `${prefix(account)}filer/${subject}/`
const savedAt = (object: R2Object) => Number(object.customMetadata?.savedAt ?? object.uploaded.getTime())

async function* objectPages(prefix: string): AsyncGenerator<R2Object[]> {
  let cursor: string | undefined
  for (;;) {
    const page: R2Objects = await env.KONTO.list({ prefix, cursor, include: ['customMetadata'] })
    yield page.objects
    if (!page.truncated) return
    cursor = page.cursor
  }
}

export async function accountInfo(account: Account): Promise<AccountInfo> {
  const base = `${prefix(account)}fag/`
  const subjects: AccountInfo['subjects'] = {}
  for await (const objects of objectPages(base)) {
    for (const object of objects) {
      const subject = object.key.slice(base.length, -'.json'.length)
      if (object.key.endsWith('.json') && SUBJECT_PATTERN.test(subject)) subjects[subject] = savedAt(object)
    }
  }
  return { email: maskEmail(account.email), createdAt: account.created_at, subjects }
}

export function getSnapshot(account: Account, subject: string): Promise<R2ObjectBody | null> {
  return env.KONTO.get(snapshotKey(account, subject))
}

export async function listFiles(account: Account, subject: string): Promise<string[]> {
  const base = filePrefix(account, subject)
  const ids: string[] = []
  for await (const objects of objectPages(base)) {
    for (const object of objects) ids.push(object.key.slice(base.length))
  }
  return ids
}

export function getFile(account: Account, subject: string, id: string): Promise<R2ObjectBody | null> {
  return env.KONTO.get(filePrefix(account, subject) + id)
}

async function measureBytes(account: Account, keepLock: () => Promise<void>): Promise<number> {
  let bytes = 0
  for await (const objects of objectPages(prefix(account))) {
    await keepLock()
    for (const object of objects) bytes += object.size
  }
  await setBytes(account.id, bytes)
  return bytes
}

async function putObject(
  account: Account,
  previousSize: number,
  key: string,
  body: Uint8Array<ArrayBuffer>,
  options: R2PutOptions,
  keepLock: () => Promise<void>,
): Promise<'too-big' | 'ok'> {
  const bytes = account.bytes - previousSize + body.byteLength
  if (bytes > MAX_ACCOUNT_BYTES) return 'too-big'
  await keepLock()
  await env.KONTO.put(key, body, options)
  await keepLock()
  await setBytes(account.id, bytes)
  return 'ok'
}

export async function storageWrite<T>(account: Account, write: (current: Account, keepLock: () => Promise<void>) => Promise<T>) {
  const result = await withAccountWrite(account.id, async (repair, keepLock) => {
    const current = await accountByHash(account.code_hash)
    if (!current) return 'signed-out' as const
    if (repair) current.bytes = await measureBytes(current, keepLock)
    return write(current, keepLock)
  })
  return result ?? 'limit'
}

export function saveSnapshot(account: Account, input: SnapshotInput) {
  return storageWrite(account, async (current, keepLock) => {
    const key = snapshotKey(current, input.subject)
    const previous = await env.KONTO.head(key)
    const now = Date.now()
    if (previous && now - savedAt(previous) < SNAPSHOT_INTERVAL) return 'limit' as const
    const body = new TextEncoder().encode(JSON.stringify({ ...input, savedAt: now }))
    if (body.byteLength > MAX_SNAPSHOT_BYTES) return 'too-big' as const
    const result = await putObject(current, previous?.size ?? 0, key, body, {
      httpMetadata: { contentType: 'application/json' },
      customMetadata: { savedAt: String(now) },
    }, keepLock)
    return result === 'ok' ? { savedAt: now } : result
  })
}

export function saveFile(account: Account, subject: string, id: string, body: Uint8Array<ArrayBuffer>, contentType: string) {
  return storageWrite(account, async (current, keepLock) => {
    const key = filePrefix(current, subject) + id
    const previous = await env.KONTO.head(key)
    return putObject(current, previous?.size ?? 0, key, body, { httpMetadata: { contentType } }, keepLock)
  })
}

export function deleteAccount(account: Account) {
  return storageWrite(account, async (current, keepLock) => {
    for await (const objects of objectPages(prefix(current))) {
      // R2 list gir opptil 1000 objekter, som også er øvre grense for én delete.
      await keepLock()
      if (objects.length) await env.KONTO.delete(objects.map(({ key }) => key))
    }
    await keepLock()
    await removeAccount(current.id)
    return 'ok' as const
  })
}

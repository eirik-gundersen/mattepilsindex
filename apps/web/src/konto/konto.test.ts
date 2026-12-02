// Tester tilgangskoder, cookies, skjult e-post og validering uten Worker-bindinger.
import { expect, test } from 'bun:test'
import { CODE_ALPHABET, CODE_LENGTH, formatCode, normalizeCode } from '#/shared/sync/api'
import { generateCode, sha256 } from './code'
import { BodyTooBig, accountCookie, cookieCode, maskEmail, readBody, snapshotInput } from './input'

test('tilgangskoder kan formateres, normaliseres og hashes', async () => {
  for (let i = 0; i < 32; i++) {
    const code = generateCode()
    expect(code).toHaveLength(CODE_LENGTH)
    expect([...code].every(character => CODE_ALPHABET.includes(character))).toBe(true)
    expect(normalizeCode(formatCode(code).toLowerCase())).toBe(code)
  }
  expect(normalizeCode(' oill-2345 6789-abcd ')).toBe('011123456789ABCD')
  expect(normalizeCode('0123-4567-89AB-CDEU')).toBeNull()
  expect(normalizeCode('0123')).toBeNull()
  expect(await sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})

test('cookie deles mellom fag i produksjon og slettes med samme attributter', () => {
  const code = '0123456789ABCDEF'
  const attributes = 'HttpOnly; SameSite=Lax; Path=/'
  for (const host of ['mattepils.no', 'ttt4265.mattepils.no']) {
    const url = new URL(`https://${host}`)
    expect(accountCookie(url, code)).toBe(`mp_konto=${code}; ${attributes}; Max-Age=34560000; Secure; Domain=.mattepils.no`)
    expect(accountCookie(url)).toBe(`mp_konto=; ${attributes}; Max-Age=0; Secure; Domain=.mattepils.no`)
  }
  for (const host of ['localhost', 'ttt4265.localhost']) {
    expect(accountCookie(new URL(`http://${host}:3000`), code)).toBe(`mp_konto=${code}; ${attributes}; Max-Age=34560000`)
  }
  for (const url of ['https://localhost:3000', 'https://mattepils.no.example', 'https://preview.workers.dev']) {
    expect(accountCookie(new URL(url), code)).toBe(`mp_konto=${code}; ${attributes}; Max-Age=34560000; Secure`)
  }
  expect(cookieCode(`other=1; mp_konto=${code}; theme=2`)).toBe(code)
  expect(cookieCode(`xmp_konto=${code}`)).toBeNull()
  expect(cookieCode('mp_konto=ugyldig')).toBeNull()
})

test('skjuler alt unntatt første tegn og domenet i e-posten', () => {
  expect(maskEmail('kari@icloud.com')).toBe('k••••@icloud.com')
  expect(maskEmail('ø@eksempel.no')).toBe('ø••••@eksempel.no')
})

test('snapshot valideres og beholder tidsstempler for slettede nøkler', () => {
  const subject = 'ttt4265'
  const snapshot = { v: 1, subject, data: { a: 2, 'ui:valg': 1 }, times: { a: 3, b: 4, 'sync:t': 5 }, savedAt: 1 }
  expect(snapshotInput(snapshot, subject)).toEqual({ v: 1, subject, data: { a: 2 }, times: { a: 3, b: 4 } })
  expect(snapshotInput(snapshot, 'tdt4160')).toBeNull()
  expect(snapshotInput({ ...snapshot, subject: '../x' }, '../x')).toBeNull()
  expect(snapshotInput({ ...snapshot, v: 2 }, subject)).toBeNull()
  expect(snapshotInput({ ...snapshot, data: [] }, subject)).toBeNull()
  expect(snapshotInput({ ...snapshot, times: null }, subject)).toBeNull()
  expect(snapshotInput({ ...snapshot, times: { a: '3' } }, subject)).toBeNull()
})

test('størrelsesgrensen gjelder både oppgitt og faktisk antall byte', async () => {
  const request = (body: string, length: string) => new Request('http://localhost', {
    method: 'PUT',
    body,
    headers: { 'content-length': length },
  })
  expect((await readBody(request('ø', '2'), 2)).byteLength).toBe(2)
  await expect(readBody(request('ø', '1'), 1)).rejects.toBeInstanceOf(BodyTooBig)
  await expect(readBody(request('a', '2'), 1)).rejects.toBeInstanceOf(BodyTooBig)
})

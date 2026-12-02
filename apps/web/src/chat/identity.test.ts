import { expect, test } from 'bun:test'
import { cookieDomain, seedCookie, seedFromCookie } from './identity'

test('cookien deles bare på mattepils.no', () => {
  expect(cookieDomain('ttt4265.mattepils.no')).toBe('.mattepils.no')
  expect(cookieDomain('mattepils.no')).toBe('.mattepils.no')
  expect(cookieDomain('ttt4265.localhost')).toBeNull()
  expect(cookieDomain('mattepils.no.evil.com')).toBeNull()
})

test('id-en leses tilbake, og ugyldige verdier ignoreres', () => {
  const c = seedCookie('abc123def456gh', 'tdt4160.mattepils.no', true)
  expect(c).toContain('Domain=.mattepils.no')
  expect(c).toContain('Secure')
  expect(seedFromCookie(`x=1; ${c.split(';')[0]}; y=2`)).toBe('abc123def456gh')
  expect(seedFromCookie('mp_chat=<script>')).toBeNull()
  expect(seedFromCookie('')).toBeNull()
})

import { describe, expect, test } from 'bun:test'
import { cookieDomain, hostRewrite, parseHost, subjectHref } from './hosts'

const input = (href: string) => {
  const url = new URL(href)
  return (hostRewrite.input!({ url }) as URL | undefined)?.href ?? url.href
}
const output = (href: string) => {
  const url = new URL(href)
  return (hostRewrite.output!({ url }) as URL | undefined)?.href ?? url.href
}

describe('verter', () => {
  test('kjenner igjen fag, rotdomene, gamle adresser og ukjente verter', () => {
    expect(parseHost('ttk4115.mattepils.no')).toEqual({ base: 'mattepils.no', sub: 'ttk4115', subject: 'ttk4115' })
    expect(parseHost('mattepils.no')).toEqual({ base: 'mattepils.no', sub: null, subject: null })
    expect(parseHost('ttk.mattepils.no')).toEqual({ base: 'mattepils.no', sub: 'ttk', subject: null })
    expect(parseHost('ttk4115.localhost:3000')).toEqual({ base: 'localhost:3000', sub: 'ttk4115', subject: 'ttk4115' })
    expect(parseHost('mattepilsindex.x.workers.dev').base).toBeNull()
    expect(parseHost('tfy4115.mattepils.no').subject).toBeNull() // eksternt fag
  })

  test('inn: subdomene blir rutemappe', () => {
    expect(input('https://ttk4115.mattepils.no/')).toBe('https://ttk4115.mattepils.no/ttk4115')
    expect(input('https://ttk4115.mattepils.no/flervalg?x=1')).toBe('https://ttk4115.mattepils.no/ttk4115/flervalg?x=1')
    expect(input('https://mattepils.no/')).toBe('https://mattepils.no/')
    expect(input('https://a.workers.dev/ttk4115/flervalg')).toBe('https://a.workers.dev/ttk4115/flervalg')
  })

  test('ut: rutemappe blir subdomene, og forsiden går til rotdomenet', () => {
    expect(output('https://ttk4115.mattepils.no/ttk4115/flervalg')).toBe('https://ttk4115.mattepils.no/flervalg')
    expect(output('https://ttk4115.mattepils.no/ttk4115')).toBe('https://ttk4115.mattepils.no/')
    expect(output('https://ttk4115.mattepils.no/?velg=true')).toBe('https://mattepils.no/?velg=true')
    expect(output('https://mattepils.no/ttk4115/fremgang')).toBe('https://ttk4115.mattepils.no/fremgang')
    expect(output('https://a.workers.dev/ttk4115/flervalg')).toBe('https://a.workers.dev/ttk4115/flervalg')
  })

  test('lenker til forsiden og fag', () => {
    expect(subjectHref('ttk4115', 'localhost:3000')).toBe('http://ttk4115.localhost:3000/')
    expect(subjectHref('ttk4115', 'mattepils.no')).toBe('https://ttk.mattepils.no')
    expect(subjectHref('tma4410', 'mattepils.no')).toBe('https://tma4410.vercel.app')
    expect(subjectHref('tfy4115', 'mattepils.no')).toBe('https://tfy4115.mattepils.no')
    expect(subjectHref('evil.com', 'mattepils.no')).toBeNull()
  })

  test('cookiedomene bare på mattepils.no og dets subdomener', () => {
    expect(cookieDomain('mattepils.no')).toBe('mattepils.no')
    expect(cookieDomain('ttk4115.mattepils.no')).toBe('mattepils.no')
    expect(cookieDomain('ikke-mattepils.no')).toBeNull()
    expect(cookieDomain('mattepils.no.evil.com')).toBeNull()
    expect(cookieDomain('ttk4115.localhost')).toBeNull()
  })
})

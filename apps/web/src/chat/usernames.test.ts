import { expect, test } from 'bun:test'
import { completeMention, mentionAt } from './pilsbot'
import { checkUsername, fixTags, splitTags, suggestTags, tagsUser, userMap } from './usernames'

test('gyldige brukernavn', () => {
  expect(checkUsername('kari_99')).toEqual({ ok: true, name: 'kari_99' })
  expect(checkUsername(' @Bjørn ')).toEqual({ ok: true, name: 'Bjørn' })
  expect(checkUsername('ab')).toEqual({ ok: false, reason: 'name-invalid' })
  expect(checkUsername('to ord')).toEqual({ ok: false, reason: 'name-invalid' })
  expect(checkUsername('a'.repeat(21))).toEqual({ ok: false, reason: 'name-invalid' })
  expect(checkUsername('Кари')).toEqual({ ok: false, reason: 'name-invalid' })
  expect(checkUsername(42)).toEqual({ ok: false, reason: 'name-invalid' })
})

test('ingen kan hete noe som ligner Pilsbot', () => {
  expect(checkUsername('Pilsbot')).toEqual({ ok: false, reason: 'name-reserved' })
  expect(checkUsername('pilsbott')).toEqual({ ok: false, reason: 'name-reserved' })
  expect(checkUsername('alle')).toEqual({ ok: false, reason: 'name-reserved' })
  expect(checkUsername('pilsen').ok).toBe(true)
})

test('tagger kjennes igjen uansett store og små bokstaver, men ikke midt i ord', () => {
  expect(tagsUser('hei @Kari!', 'kari')).toBe(true)
  expect(tagsUser('@kari_99 se her', 'kari')).toBe(false)
  expect(tagsUser('kari@kari.no', 'kari')).toBe(false)
  expect(tagsUser('(@kari)', 'kari')).toBe(true)
})

test('teksten deles i tagger av Pilsbot og kjente navn', () => {
  const users = userMap(['Kari', 'ola'])
  expect(splitTags('hei @kari og @pilsbot, @ukjent', users)).toEqual([
    { text: 'hei ' },
    { text: '@kari', tag: 'user', name: 'Kari' },
    { text: ' og ' },
    { text: '@pilsbot', tag: 'bot' },
    { text: ', @ukjent' },
  ])
})

test('forslag: Pilsbot, så starten av navn (på nett først), så skrivefeil', () => {
  const users = ['karianne', 'kari_nord', 'ola', 'kåre']
  const online = new Set(['kari_nord'])
  expect(suggestTags('', users, online).map((s) => s.name)).toEqual(['pilsbot', 'kari_nord'])
  expect(suggestTags('kar', users, online).map((s) => s.name)).toEqual(['kari_nord', 'karianne'])
  expect(suggestTags('kåra', users, online).map((s) => s.name)).toEqual(['kåre'])
  expect(suggestTags('pil', users, online)).toEqual([{ name: 'pilsbot', bot: true }])
  expect(suggestTags('karianen', users, online).map((s) => s.name)).toEqual(['karianne'])
  expect(suggestTags('anne', users, online).map((s) => s.name)).toEqual(['karianne'])
  expect(suggestTags('ola', users, online)).toEqual([])
  expect(suggestTags('pilsbot', users, online)).toEqual([])
})

test('valgt forslag fyller inn hele taggen', () => {
  const text = 'hei @kar'
  const at = mentionAt(text, text.length)!
  expect(completeMention(text, at, 'kari_nord')).toEqual({ text: 'hei @kari_nord ', caret: 15 })
})

test('skrivefeil rettes før sending når bare ett navn er like nært', () => {
  const users = ['Karianne', 'olav', 'ola_n']
  expect(fixTags('hei @KARIANNE', users)).toBe('hei @Karianne')
  expect(fixTags('hei @karianen og @olaav', users)).toBe('hei @Karianne og @olav')
  // Like nær to navn: ingen gjetning.
  expect(fixTags('@olva', users)).toBe('@olva')
  // For kort til å gjette, og ukjente ord får stå.
  expect(fixTags('@ol @pilsbot @heisann', users)).toBe('@ol @pilsbot @heisann')
  expect(fixTags('mail@karianen', users)).toBe('mail@karianen')
})

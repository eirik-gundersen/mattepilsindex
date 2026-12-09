import { expect, test } from 'bun:test'
import { DAILY_NEURONS, estimateNeurons, neuronsFromUsage, utcDay } from '#/ai/model'
import { BOT_NAME, MAX_OUTPUT_TOKENS, MAX_REPLY, buildMessages, pickMood, systemPrompt, cleanReply, completeMention, fixMentions, mentionAt, mentionsBot, suggestsBot, replyText, splitMention, transcript } from './pilsbot'

test('bare @pilsbot vekker boten', () => {
  expect(mentionsBot('hei @Pilsbot, hva er en egenverdi?')).toBe(true)
  expect(mentionsBot('@pilsbot')).toBe(true)
  expect(mentionsBot('pilsbot er dum')).toBe(false)
  expect(mentionsBot('@pilsboten')).toBe(false)
  expect(mentionsBot('@Pilsebot hjelp')).toBe(true)
})

test('taggen deles ut av teksten', () => {
  expect(splitMention('hei @pilsbot og @Pilsebot!')).toEqual([
    { text: 'hei ', bot: false },
    { text: '@pilsbot', bot: true },
    { text: ' og ', bot: false },
    { text: '@Pilsebot', bot: true },
    { text: '!', bot: false },
  ])
  expect(splitMention('ingen tagg')).toEqual([{ text: 'ingen tagg', bot: false }])
})

test('chatten blir linjer med navn og fag, bare de siste', () => {
  const lines = Array.from({ length: 30 }, (_, i) => ({ name: 'Lat Elg', text: `m${i}`, from: 'tdt4160' }))
  const t = transcript(lines)
  expect(t.split('\n')).toHaveLength(20)
  expect(t.split('\n').at(-1)).toBe('Lat Elg [TDT4160]: m29')
  expect(buildMessages(lines)[0].role).toBe('system')
})

test('anslaget er større enn et realistisk kall, og budsjettet holder til mange svar', () => {
  const messages = buildMessages(Array.from({ length: 20 }, () => ({ name: 'Svett Torsk', text: 'x'.repeat(300) })))
  const estimate = estimateNeurons(messages, MAX_OUTPUT_TOKENS)
  const realistic = neuronsFromUsage({ usage: { prompt_tokens: 2500, completion_tokens: 150 } })!
  expect(estimate).toBeGreaterThan(realistic)
  expect(DAILY_NEURONS / estimate).toBeGreaterThan(50)
  expect(DAILY_NEURONS).toBeLessThan(10_000)
})

test('forbruk og tekst leses fra begge svarformatene', () => {
  expect(neuronsFromUsage({ usage: { input_tokens: 1_000_000, output_tokens: 0 } })).toBeCloseTo(27273)
  expect(neuronsFromUsage({ response: 'hei' })).toBeNull()
  expect(replyText({ response: 'Hei' })).toBe('Hei')
  expect(replyText({ choices: [{ message: { content: `${BOT_NAME}: **Les** pensum.` } }] })).toBe('Les pensum.')
  expect(replyText({})).toBeNull()
  expect(cleanReply('x'.repeat(2000))).toHaveLength(MAX_REPLY)
  expect(cleanReply('  \n ')).toBeNull()
})

test('døgnet er UTC', () => {
  expect(utcDay(Date.UTC(2026, 11, 2, 23, 59))).toBe('2026-12-02')
})

test('skrivehjelp: forslag mens man skriver, og skrivefeil rettes', () => {
  expect(['', 'p', 'pil', 'pilse', 'pilsbott', 'Pilbot'].every(suggestsBot)).toBe(true)
  expect(['pilsbot', 'Pilsebot', 'per', 'xyz'].some(suggestsBot)).toBe(false)
  expect(mentionAt('hei @pil', 8)).toEqual({ start: 4, end: 8, word: 'pil' })
  expect(mentionAt('hei @pilsbto der', 7)).toEqual({ start: 4, end: 12, word: 'pilsbto' })
  expect(mentionAt('mail@pil', 8)).toBeNull()
  expect(completeMention('hei @pil', { start: 4, end: 8 })).toEqual({ text: 'hei @pilsbot ', caret: 13 })
  expect(completeMention('@pils hva er Q', { start: 0, end: 5 })).toEqual({ text: '@pilsbot hva er Q', caret: 9 })
  expect(fixMentions('@pilsbott hva er Q? @pillsbot @Pilbot')).toBe('@pilsbot hva er Q? @pilsbot @pilsbot')
  expect(fixMentions('@per @pilsebot @pils og e-post@pilsbott.no')).toBe('@per @pilsebot @pils og e-post@pilsbott.no')
})

test('Pilsbot er snill 80 % av gangene og frekk 20 %', () => {
  expect(pickMood(0)).toBe('frekk')
  expect(pickMood(0.19)).toBe('frekk')
  expect(pickMood(0.2)).toBe('snill')
  expect(pickMood(0.99)).toBe('snill')
  const rolls = Array.from({ length: 1000 }, (_, i) => pickMood(i / 1000))
  expect(rolls.filter((m) => m === 'frekk')).toHaveLength(200)
  expect(buildMessages([], 'snill')[0].content).toContain('snill og hjelpsom')
  expect(buildMessages([], 'frekk')[0].content).toContain('frekk')
  for (const mood of ['snill', 'frekk'] as const) expect(systemPrompt(mood)).toContain('Aldri banning')
})

test('Pilsbot svarer på rim i begge humørene', () => {
  for (const mood of ['snill', 'frekk'] as const) {
    expect(systemPrompt(mood)).toContain('alltid på rim')
    expect(systemPrompt(mood)).toContain('Rimet skal aldri gå foran et riktig svar')
  }
})

test('Pilsbot beholder linjeskiftene i rimet', () => {
  expect(cleanReply('Et register er raskt og lite,\nmen RAM er der du lagrer mye.')).toBe('Et register er raskt og lite,\nmen RAM er der du lagrer mye.')
})

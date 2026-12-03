import { expect, test } from 'bun:test'
import { DAILY_NEURONS, estimateNeurons, neuronsFromUsage, utcDay } from '#/ai/model'
import { BOT_NAME, MAX_OUTPUT_TOKENS, MAX_REPLY, buildMessages, cleanReply, mentionsBot, replyText, splitMention, transcript } from './pilsbot'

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
  expect(neuronsFromUsage({ usage: { input_tokens: 1_000_000, output_tokens: 0 } })).toBeCloseTo(9091)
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

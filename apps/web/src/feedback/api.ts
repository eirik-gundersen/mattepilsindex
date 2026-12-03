// Det nettleseren kaller. Innholdet i handler() kjører bare på serveren.
import { env } from 'cloudflare:workers'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { cleanText } from './rules'

export const sendFeedback = createServerFn({ method: 'POST' })
  .validator((text: string) => cleanText(text))
  .handler(({ data }) => env.FEEDBACK.getByName('alle').add(data, getRequestHeader('cf-connecting-ip') ?? 'ukjent', getRequestHeader('host') ?? null))

export const listFeedback = createServerFn({ method: 'GET' }).handler(() => env.FEEDBACK.getByName('alle').list())

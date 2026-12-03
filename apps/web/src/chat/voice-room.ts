import { MAX_VOICE, type VoiceTrack } from './voice'

/** Behold bare ønskede spor fra andre som fortsatt er i rommet. */
export function planPulls(want: unknown[], current: VoiceTrack[], members: ReadonlySet<string>, self: string) {
  const wanted = new Set<string>()
  for (const id of want) {
    if (typeof id === 'string' && id !== self && members.has(id)) wanted.add(id)
    if (wanted.size === MAX_VOICE) break
  }
  const remove: string[] = []
  for (const { id, mid } of current) {
    if (!wanted.delete(id)) remove.push(mid)
  }
  return { add: [...wanted], remove }
}

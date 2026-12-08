// Meldingsformat og URL-parametre fra Panoptos Embed API:
// https://developers.panopto.com/scripts/embedapi.min.js
// Vi beholder vår egen iframe og opprydding. `embedId` skiller spillerne fra hverandre, f.eks. 'ttt4265-player'.
export const PANOPTO_ORIGIN = 'https://ntnu.cloud.panopto.eu'

export function remoteEmbed(src: string, host: string, embedId: string) {
  const url = new URL(src)
  url.searchParams.set('remoteEmbed', 'true')
  url.searchParams.set('remoteHost', host)
  url.searchParams.set('embedApiId', embedId)
  return url.href
}

type PlayerEvent = Pick<MessageEvent, 'origin' | 'source' | 'data'>

/** Bare tilstanden fra vår egen spiller kan oppdatere tidspunktet. */
function playerState(event: PlayerEvent, source: Window | null, embedId: string): Record<string, unknown> | undefined {
  if (!source || event.source !== source || event.origin !== PANOPTO_ORIGIN) return
  try {
    const message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
    if (message?.source !== 'PanoptoEmbed' || (message.id !== embedId && message.id !== '*') || message.msg !== 'iframeState') return
    if (message.data && typeof message.data === 'object') return message.data
  } catch {
    // Andre meldinger fra innlogging eller spilleren er ikke avspillingstid.
  }
}

export function playbackTime(event: PlayerEvent, source: Window | null, embedId: string): number | undefined {
  const time = playerState(event, source, embedId)?.currentTime
  if (typeof time === 'number' && Number.isFinite(time) && time >= 0) return time
}

export type PlaybackSample = { time: number; duration: number; speed: number; paused: boolean; finished: boolean }

export function playbackSample(event: PlayerEvent, source: Window | null, embedId: string): PlaybackSample | undefined {
  const state = playerState(event, source, embedId)
  if (!state) return
  const { currentTime: time, duration, speed, isPaused: paused, isFinished: finished } = state
  if (typeof time !== 'number' || !Number.isFinite(time) || time < 0 ||
      typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0 || time > duration + 1 ||
      typeof speed !== 'number' || !Number.isFinite(speed) || speed <= 0 || speed > 16 ||
      typeof paused !== 'boolean' || typeof finished !== 'boolean') return
  return { time: Math.min(time, duration), duration, speed, paused, finished }
}

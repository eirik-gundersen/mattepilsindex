// Meldingsformat og URL-parametre fra Panoptos Embed API:
// https://developers.panopto.com/scripts/embedapi.min.js
// Vi trenger bare avspillingstiden, og beholder vår egen iframe og opprydding.
export const PANOPTO_ORIGIN = 'https://ntnu.cloud.panopto.eu'
export const EMBED_ID = 'ttt4265-player'

export function remoteEmbed(src: string, host: string) {
  const url = new URL(src)
  url.searchParams.set('remoteEmbed', 'true')
  url.searchParams.set('remoteHost', host)
  url.searchParams.set('embedApiId', EMBED_ID)
  return url.href
}

/** Bare tilstanden fra vår egen spiller kan oppdatere tidspunktet. */
export function playbackTime(event: Pick<MessageEvent, 'origin' | 'source' | 'data'>, source: Window | null): number | undefined {
  if (!source || event.source !== source || event.origin !== PANOPTO_ORIGIN) return
  try {
    const message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
    if (message?.source !== 'PanoptoEmbed' || (message.id !== EMBED_ID && message.id !== '*') || message.msg !== 'iframeState') return
    const time = message.data?.currentTime
    if (typeof time === 'number' && Number.isFinite(time) && time >= 0) return time
  } catch {
    // Andre meldinger fra innlogging eller spilleren er ikke avspillingstid.
  }
}

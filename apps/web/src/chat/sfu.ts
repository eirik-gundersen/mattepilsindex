// Realtime SFU. Hemmeligheten og råsvarene blir på serveren.
import { parseMeasuredUsage, utcDay, utcMonth } from './voice'

type Track = { mid?: string; sessionId?: string; errorCode?: string; status?: string }
type Reply = {
  sessionId?: string
  sessionDescription?: { type: string; sdp: string }
  requiresImmediateRenegotiation?: boolean
  errorCode?: string
  tracks?: Track[]
}
type PullItem = { sessionId: string; trackName: 'mic' }
type SessionTrack = { mid: string; status: 'active' | 'inactive' }
type SessionState = { gone: true } | { tracks: SessionTrack[] }

function sessionGone(status: number, data: Reply | null): boolean {
  return status === 404 || status === 410 || (status === 425 && data?.errorCode === 'session_error')
}

export async function measureRealtimeUsage(accountId: string, token: string, now: number) {
  // SFU og TURN deler gratiskvoten for hele kontoen.
  const filter = `{date_geq: "${utcMonth(now)}-01", date_leq: "${utcDay(now)}"}`
  const groups = `(limit: 1000, filter: ${filter}) { dimensions { date } sum { egressBytes } }`
  const query = `{ viewer { accounts(filter: {accountTag: ${JSON.stringify(accountId)}}) {
    sfu: callsUsageAdaptiveGroups${groups}
    turn: callsTurnUsageAdaptiveGroups${groups}
  } } }`
  const response = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error('Kunne ikke måle trafikken')
  return parseMeasuredUsage(await response.json(), now)
}

export class SfuPullError extends Error {
  constructor(readonly mids: string[]) {
    super('Kunne ikke hente lydspor')
  }
}

export class Sfu {
  private readonly base: string

  constructor(appId: string, private readonly token: string) {
    this.base = `https://rtc.live.cloudflare.com/v1/apps/${encodeURIComponent(appId)}`
  }

  private async request(method: 'GET' | 'POST' | 'PUT', path: string, body?: object) {
    const response = await fetch(this.base + path, {
      method,
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    const data = await response.json().catch(() => null) as Reply | null
    return { status: response.status, ok: response.ok, data }
  }

  async createSession(): Promise<string> {
    const { ok, data } = await this.request('POST', '/sessions/new')
    if (!ok || data?.errorCode || data?.tracks?.some((track) => track.errorCode)
      || typeof data?.sessionId !== 'string' || !data.sessionId) throw new Error('Kunne ikke opprette lydøkten')
    return data.sessionId
  }

  async getSession(session: string): Promise<SessionState> {
    const { status, data } = await this.request('GET', `/sessions/${encodeURIComponent(session)}`)
    if (sessionGone(status, data)) return { gone: true }
    if (status !== 200 || data?.errorCode || !Array.isArray(data?.tracks)) throw new Error('Kunne ikke lese lydøkten')
    const tracks: SessionTrack[] = []
    for (const track of data.tracks) {
      if (typeof track?.mid !== 'string' || !track.mid || (track.status !== 'active' && track.status !== 'inactive')) {
        throw new Error('Ugyldig spor i lydøkten')
      }
      tracks.push({ mid: track.mid, status: track.status })
    }
    return { tracks }
  }

  async publish(session: string, sdp: string, mid: string): Promise<string> {
    const { ok, data } = await this.request('POST', `/sessions/${encodeURIComponent(session)}/tracks/new`, {
      sessionDescription: { type: 'offer', sdp },
      tracks: [{ location: 'local', mid, trackName: 'mic' }],
    })
    const answer = data?.sessionDescription
    if (!ok || data?.errorCode || data?.tracks?.some((track) => track.errorCode) || data?.requiresImmediateRenegotiation
      || answer?.type !== 'answer' || typeof answer.sdp !== 'string' || !answer.sdp.startsWith('v=0')) {
      throw new Error('Kunne ikke publisere lydsporet')
    }
    return answer.sdp
  }

  async pull(session: string, items: PullItem[]) {
    const { ok, data } = await this.request('POST', `/sessions/${encodeURIComponent(session)}/tracks/new`, {
      tracks: items.map((item) => ({ location: 'remote', ...item })),
    })
    const results = Array.isArray(data?.tracks) ? data.tracks : []
    const tracks: { mid?: string; error?: string }[] = items.map(() => ({ error: 'missing' }))
    const mids = new Set<string>()
    const matched = new Set<number>()
    let invalid = !Array.isArray(data?.tracks) || results.length !== items.length
    for (const [i, track] of results.entries()) {
      const index = track?.sessionId
        ? items.findIndex((item) => item.sessionId === track.sessionId)
        : results.length === items.length ? i : -1
      const mid = typeof track?.mid === 'string' && track.mid ? track.mid : undefined
      const error = typeof track?.errorCode === 'string' && track.errorCode ? track.errorCode : undefined
      if (index < 0 || matched.has(index) || (mid && mids.has(mid)) || (!mid && !error)) invalid = true
      else tracks[index] = { mid, error }
      matched.add(index)
      if (mid) mids.add(mid)
    }
    // Selv et avvist svar kan inneholde spor som SFU-en allerede har opprettet.
    if (!ok || !data || data.errorCode || invalid) throw new SfuPullError([...mids])
    const offer = data.sessionDescription
    return {
      sdp: offer?.type === 'offer' && typeof offer.sdp === 'string' && offer.sdp.startsWith('v=0') ? offer.sdp : undefined,
      requiresImmediateRenegotiation: data.requiresImmediateRenegotiation === true,
      tracks,
    }
  }

  async renegotiate(session: string, sdp: string) {
    const { ok, data } = await this.request('PUT', `/sessions/${encodeURIComponent(session)}/renegotiate`, {
      sessionDescription: { type: 'answer', sdp },
    })
    if (!ok || !data || data.errorCode || data.tracks?.some((track) => track.errorCode)) {
      throw new Error('Kunne ikke fullføre lydforhandlingen')
    }
  }

  /** Returnerer bare mid-er som er bekreftet lukket. */
  async close(session: string, mids: string[]): Promise<string[]> {
    const { status, ok, data } = await this.request('PUT', `/sessions/${encodeURIComponent(session)}/tracks/close`, {
      tracks: mids.map((mid) => ({ mid })),
      force: true,
    })
    // En økt som er borte eller aldri ble koblet til (425 session_error), kan ikke motta lyd. Da er sporet like godt som lukket.
    if (sessionGone(status, data)) return mids
    if (status < 500 && data?.errorCode === 'close_track_error' && mids.length === 1) return mids
    if (!ok || !data || data.errorCode || !Array.isArray(data.tracks)) return []
    return mids.filter((mid) => data.tracks!.some((track) =>
      track?.mid === mid && (!track.errorCode || track.errorCode === 'close_track_error'),
    ))
  }
}

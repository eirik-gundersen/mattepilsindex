import { describe, expect, test } from 'bun:test'
import {
  DAY_CAP_BYTES,
  MAX_VOICE,
  MEASURE_STALE_MS,
  MONTH_CAP_BYTES,
  STREAM_BYTES_PER_SEC,
  accrue,
  isAudioOffer,
  overBudget,
  parseMeasuredUsage,
  tunePublisherAnswer,
  voiceBudget,
} from './voice'

const t0 = Date.UTC(2026, 11, 3, 12)
const HOUR = 3_600_000

describe('kostnadsvakten', () => {
  test('fører tid × strømmer × rate', () => {
    const a = accrue(null, t0, 10)
    expect(a.monthBytes).toBe(0)
    const b = accrue(a, t0 + 60_000, 10)
    expect(b.monthBytes).toBe(60 * 10 * STREAM_BYTES_PER_SEC)
    expect(b.dayBytes).toBe(b.monthBytes)
  })

  test('ny dag og ny måned starter på null', () => {
    const a = { at: t0, month: '2026-11', monthBytes: 5e9, day: '2026-11-30', dayBytes: 5e9 }
    const b = accrue(a, t0, 0)
    expect(b.monthBytes).toBe(0)
    expect(b.dayBytes).toBe(0)
  })

  test('tiden går aldri baklengs', () => {
    const a = accrue(null, t0, 5)
    expect(accrue(a, t0 - 10_000, 5).monthBytes).toBe(0)
  })

  test('et fullt rom stopper på døgntaket, og rommet kan ikke bruke opp gratiskvoten', () => {
    const streams = MAX_VOICE * (MAX_VOICE - 1)
    let u = accrue(null, t0 - 12 * HOUR, streams)
    let now = t0 - 12 * HOUR
    let stoppedAt = 0
    while (now < t0 + 12 * HOUR) {
      now += 60_000
      u = accrue(u, now, streams)
      if (overBudget(u, now)) {
        stoppedAt = now
        break
      }
    }
    expect(stoppedAt).toBeGreaterThan(0)
    expect(overBudget(u, stoppedAt)).toBe('day')
    // Høyst ett minutt med fullt rom over taket.
    expect(u.dayBytes).toBeLessThan(DAY_CAP_BYTES + 60 * streams * STREAM_BYTES_PER_SEC)
  })

  test('månedstaket gjelder selv om døgnet er ferskt', () => {
    const u = { at: t0, month: '2026-12', monthBytes: MONTH_CAP_BYTES, day: '2026-12-03', dayBytes: 0 }
    expect(overBudget(u, t0)).toBe('month')
    expect(overBudget(u, Date.UTC(2027, 0, 1))).toBe(null)
  })

  test('to kalendermåneder med fullt tak holder seg under gratiskvoten', () => {
    expect(2 * MONTH_CAP_BYTES).toBeLessThan(1000e9)
  })

  test('både anslaget og målingen kan stenge talekanalen', () => {
    const usage = accrue(null, t0, 0)
    expect(voiceBudget(usage, usage, t0)).toBeNull()
    expect(voiceBudget({ ...usage, dayBytes: DAY_CAP_BYTES }, usage, t0)).toBe('day')
    expect(voiceBudget(usage, { ...usage, monthBytes: MONTH_CAP_BYTES }, t0)).toBe('month')
  })

  test('en manglende eller for gammel måling stenger talekanalen', () => {
    const usage = accrue(null, t0, 0)
    expect(voiceBudget(usage, null, t0)).toBe('stale')
    expect(voiceBudget(usage, usage, t0 + MEASURE_STALE_MS - 1)).toBeNull()
    expect(voiceBudget(usage, usage, t0 + MEASURE_STALE_MS)).toBe('stale')
  })
})

const group = (date: string, egressBytes: unknown) => ({ dimensions: { date }, sum: { egressBytes } })
const measuredReply = (sfu: unknown, turn: unknown) => ({ data: { viewer: { accounts: [{ sfu, turn }] } }, errors: null })

describe('målt trafikk', () => {
  test('summerer SFU og TURN over måneden og bare dagens rader for døgnet', () => {
    const response = measuredReply(
      [group('2026-12-01', 10), group('2026-12-03', 20)],
      [group('2026-12-02', 30), group('2026-12-03', 40)],
    )
    expect(parseMeasuredUsage(response, t0)).toEqual({
      at: t0, month: '2026-12', monthBytes: 100, day: '2026-12-03', dayBytes: 60,
    })
  })

  test('godtar tomme resultater fra begge datasett', () => {
    expect(parseMeasuredUsage(measuredReply([], []), t0)).toEqual(accrue(null, t0, 0))
  })

  test('avviser delvise, ugyldige og mulige avkortede svar', () => {
    for (const response of [
      null,
      { data: { viewer: { accounts: [] } } },
      { ...measuredReply([], []), errors: [{ message: 'feil' }] },
      measuredReply([], null),
      measuredReply([group('2026-12-03', '10')], []),
      measuredReply([group('2026-12-03', -1)], []),
      measuredReply([group('2026-12-03', Infinity)], []),
      measuredReply([], [group('2026-11-30', 10)]),
      measuredReply([], [group('2026-12-04', 10)]),
      measuredReply(Array.from({ length: 1000 }, () => group('2026-12-03', 1)), []),
    ]) {
      expect(() => parseMeasuredUsage(response, t0)).toThrow()
    }
  })
})

const offer = (media: string[]) => ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', ...media.flatMap((m) => [m, 'c=IN IP4 0.0.0.0'])].join('\r\n') + '\r\n'

describe('SDP', () => {
  test('godtar bare lyd', () => {
    expect(isAudioOffer(offer(['m=audio 9 UDP/TLS/RTP/SAVPF 111']))).toBe(true)
    expect(isAudioOffer(offer(['m=audio 9 UDP/TLS/RTP/SAVPF 111', 'm=video 9 UDP/TLS/RTP/SAVPF 96']))).toBe(false)
    expect(isAudioOffer(offer(['m=application 9 UDP/DTLS/SCTP webrtc-datachannel']))).toBe(false)
    expect(isAudioOffer('hei')).toBe(false)
    expect(isAudioOffer('v=0\r\n' + 'a'.repeat(20_000))).toBe(false)
  })

  test('svaret til den som sender, får bitrate-tak og DTX', () => {
    const sdp = [
      'v=0',
      's=-',
      'm=audio 9 UDP/TLS/RTP/SAVPF 111',
      'c=IN IP4 0.0.0.0',
      'b=AS:510',
      'a=rtpmap:111 opus/48000/2',
      'a=fmtp:111 minptime=10;useinbandfec=1;usedtx=0',
    ].join('\r\n')
    const out = tunePublisherAnswer(sdp)
    expect(out).toContain('a=fmtp:111 minptime=10;useinbandfec=1;usedtx=1;maxaveragebitrate=32000;stereo=0')
    expect(out).toContain('b=AS:40')
    expect(out).not.toContain('b=AS:510')
    expect(out.indexOf('c=IN')).toBeLessThan(out.indexOf('b=AS'))
  })

  test('legger til fmtp hvis den mangler', () => {
    const out = tunePublisherAnswer(['v=0', 'm=audio 9 UDP/TLS/RTP/SAVPF 111', 'c=IN IP4 0.0.0.0', 'a=rtpmap:111 opus/48000/2'].join('\r\n'))
    expect(out).toContain('a=fmtp:111 usedtx=1;maxaveragebitrate=32000;stereo=0')
  })
})

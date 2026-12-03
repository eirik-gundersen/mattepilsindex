import { useCallback, useEffect, useRef, useState } from 'react'
import { VOICE_ALIVE_MS, type VoiceClientEvent, type VoiceError, type VoiceLeft, type VoiceMember, type VoiceServerEvent, type VoiceTrack } from './voice'

type Send = (event: VoiceClientEvent) => boolean
type Request = Extract<VoiceClientEvent, { type: 'voice-join' | 'voice-sync' | 'voice-answer' }>
type Timer = ReturnType<typeof setTimeout>

const notices: Record<VoiceLeft, string> = {
  leave: '',
  replaced: 'Du ble med fra en annen fane.',
  idle: 'Du var borte en stund og ble tatt ut av talekanalen.',
  budget: 'Talekanalen er stengt resten av perioden.',
  error: 'Talekanalen falt ut.',
}

const RESPONSE_MS = 20_000
const ICE = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] }
const CLOSED_ROOM: { members: VoiceMember[]; open: boolean } = { members: [], open: false }

type Meter = {
  source: MediaStreamAudioSourceNode
  analyser: AnalyserNode
  samples: Float32Array<ArrayBuffer>
  holdUntil: number
}

type Playback = {
  id: string
  track: MediaStreamTrack
  audio: HTMLAudioElement
  meter: Meter
}

type Session = {
  abort: AbortController
  context: AudioContext
  producer?: RTCPeerConnection
  consumer?: RTCPeerConnection
  mic?: MediaStream
  meter?: Meter
  incoming: Map<string, Playback>
  tracks: VoiceTrack[]
  mutedIds: Set<string>
  speaking: Set<string>
  muted: boolean
  deafened: boolean
  joinSent: boolean
  id?: string
  want?: string
  syncing: boolean
  pending?: { event: Request; retries: number; timer: Timer }
  poll?: ReturnType<typeof setInterval>
  lastAlive: number
}

function gatherIce(pc: RTCPeerConnection, signal: AbortSignal) {
  if (pc.iceGatheringState === 'complete' || signal.aborted) return Promise.resolve()
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer)
      pc.removeEventListener('icegatheringstatechange', check)
      signal.removeEventListener('abort', done)
      resolve()
    }
    const check = () => {
      if (pc.iceGatheringState === 'complete') done()
    }
    const timer = setTimeout(done, 2_000)
    pc.addEventListener('icegatheringstatechange', check)
    signal.addEventListener('abort', done, { once: true })
  })
}

function meter(context: AudioContext, stream: MediaStream): Meter {
  const source = context.createMediaStreamSource(stream)
  const analyser = context.createAnalyser()
  analyser.fftSize = 1024
  source.connect(analyser)
  return { source, analyser, samples: new Float32Array(analyser.fftSize), holdUntil: 0 }
}

function talking(input: Meter, now: number, audible: boolean) {
  if (!audible) {
    input.holdUntil = 0
    return false
  }
  input.analyser.getFloatTimeDomainData(input.samples)
  let sum = 0
  for (const sample of input.samples) sum += sample * sample
  if (Math.sqrt(sum / input.samples.length) > 0.025) input.holdUntil = now + 300
  return now < input.holdUntil
}

function dropPlayback(playback: Playback) {
  playback.audio.pause()
  playback.audio.srcObject = null
  playback.meter.source.disconnect()
}

function clearRequest(session: Session) {
  clearTimeout(session.pending?.timer)
  session.pending = undefined
}

export function useVoice(send: Send) {
  const current = useRef<Session | null>(null)
  const room = useRef(CLOSED_ROOM)
  const leaving = useRef<Timer | null>(null)
  const [availability, setAvailability] = useState(CLOSED_ROOM)
  const [phase, setPhase] = useState<'idle' | 'joining' | 'joined' | 'leaving'>('idle')
  const [selfId, setSelfId] = useState<string>()
  const [speaking, setSpeaking] = useState<ReadonlySet<string>>(new Set())
  const [mutedIds, setMutedIds] = useState<ReadonlySet<string>>(new Set())
  const [muted, setMuted] = useState(false)
  const [deafened, setDeafened] = useState(false)
  const [notice, setNotice] = useState('')
  const [playbackBlocked, setPlaybackBlocked] = useState(false)

  const end = useCallback((message: string, tellServer: boolean) => {
    const session = current.current
    if (!session) return
    current.current = null
    const waitForLeave = tellServer && session.joinSent && send({ type: 'voice-leave' })
    if (waitForLeave) {
      clearTimeout(leaving.current ?? undefined)
      leaving.current = setTimeout(() => {
        leaving.current = null
        setPhase('idle')
      }, RESPONSE_MS)
    }
    session.abort.abort()
    clearRequest(session)
    clearInterval(session.poll)
    session.mic?.getTracks().forEach((track) => track.stop())
    session.meter?.source.disconnect()
    session.incoming.forEach(dropPlayback)
    session.producer?.close()
    session.consumer?.close()
    void session.context.close().catch(() => {})
    setPhase(waitForLeave ? 'leaving' : 'idle')
    setSelfId(undefined)
    setMuted(false)
    setDeafened(false)
    setMutedIds(new Set())
    setSpeaking(new Set())
    setPlaybackBlocked(false)
    setNotice(message)
  }, [send])

  const fail = useCallback((session: Session) => {
    if (current.current === session) end(notices.error, true)
  }, [end])

  const disconnect = useCallback(() => {
    if (leaving.current !== null) {
      clearTimeout(leaving.current)
      leaving.current = null
      setPhase('idle')
    }
    end(notices.error, false)
    room.current = CLOSED_ROOM
    setAvailability(CLOSED_ROOM)
  }, [end])

  const active = useCallback(() => {
    const session = current.current
    if (!session?.id) return
    const now = performance.now()
    if (now - session.lastAlive < VOICE_ALIVE_MS) return
    if (send({ type: 'voice-alive' })) session.lastAlive = now
  }, [send])

  const leave = useCallback(() => end('', true), [end])

  useEffect(() => {
    window.addEventListener('pointerdown', active)
    window.addEventListener('keydown', active)
    window.addEventListener('pagehide', leave)
    return () => {
      window.removeEventListener('pointerdown', active)
      window.removeEventListener('keydown', active)
      window.removeEventListener('pagehide', leave)
    }
  }, [active, leave])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 6_000)
    return () => clearTimeout(timer)
  }, [notice])

  const request = useCallback((session: Session, event: Request, retries = 0) => {
    if (!send(event)) return fail(session)
    session.pending = { event, retries, timer: setTimeout(() => fail(session), RESPONSE_MS) }
    if (event.type === 'voice-join') session.joinSent = true
  }, [send, fail])

  const sync = useCallback((session: Session) => {
    if (!session.id) return
    const want = session.deafened
      ? []
      : room.current.members.map(({ id }) => id).filter((id) => id !== session.id && !session.mutedIds.has(id)).sort()
    const wanted = new Set(want)
    for (const playback of session.incoming.values()) playback.audio.muted = !wanted.has(playback.id)
    // Siste ønskeliste leses på nytt når serveren har bekreftet pågående forhandling.
    const key = JSON.stringify(want)
    if (session.syncing || key === session.want) return
    session.want = key
    session.syncing = true
    request(session, { type: 'voice-sync', want })
  }, [request])

  const play = useCallback((session: Session, playback: Playback) =>
    playback.audio.play().catch((error: unknown) => {
      if (current.current === session && playback.audio.srcObject && error instanceof DOMException && error.name === 'NotAllowedError')
        setPlaybackBlocked(true)
    }), [])

  const refreshPlayback = useCallback((session: Session) => {
    const mapping = new Map(session.tracks.map(({ mid, id }) => [mid, id]))
    const transceivers = session.consumer?.getTransceivers() ?? []
    const receivers = new Map(transceivers.map(({ mid, receiver }) => [mid, receiver.track]))
    for (const [mid, playback] of session.incoming) {
      if (mapping.get(mid) === playback.id && receivers.get(mid) === playback.track && playback.track.readyState === 'live') continue
      dropPlayback(playback)
      session.incoming.delete(mid)
    }
    for (const [mid, track] of receivers) {
      if (mid === null || session.incoming.has(mid) || track.kind !== 'audio' || track.readyState !== 'live') continue
      const id = mapping.get(mid)
      if (!id) continue
      const stream = new MediaStream([track])
      // Medieelementet spiller lyden og holder lydsporet aktivt for måleren i Chrome.
      const audio = new Audio()
      audio.autoplay = true
      audio.muted = session.deafened || session.mutedIds.has(id) || !room.current.members.some((member) => member.id === id)
      audio.srcObject = stream
      const playback = { id, track, audio, meter: meter(session.context, stream) }
      session.incoming.set(mid, playback)
      void play(session, playback)
    }
  }, [play])

  const resumePlayback = useCallback(() => {
    const session = current.current
    if (!session) return
    setPlaybackBlocked(false)
    void session.context.resume().catch(() => {})
    for (const playback of session.incoming.values()) void play(session, playback)
  }, [play])

  const join = async () => {
    if (!room.current.open || current.current || leaving.current !== null) return
    let context: AudioContext
    try {
      context = new AudioContext()
      // Safari krever at lydkonteksten startes før første await i klikket.
      void context.resume().catch(() => {})
    } catch {
      setNotice(notices.error)
      return
    }
    const session: Session = {
      context, abort: new AbortController(), incoming: new Map(), tracks: [],
      mutedIds: new Set(), speaking: new Set(), muted: false, deafened: false,
      joinSent: false, syncing: false, lastAlive: 0,
    }
    current.current = session
    setNotice('')
    setPhase('joining')

    let mic: MediaStream
    try {
      mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      })
    } catch {
      if (current.current === session) end('Fikk ikke tilgang til mikrofonen.', false)
      return
    }
    if (current.current !== session) {
      mic.getTracks().forEach((track) => track.stop())
      return
    }

    session.mic = mic
    try {
      session.meter = meter(context, mic)
      const producer = session.producer = new RTCPeerConnection(ICE)
      const consumer = session.consumer = new RTCPeerConnection(ICE)
      for (const peer of [producer, consumer]) {
        peer.onconnectionstatechange = () => {
          if (peer.connectionState === 'failed') fail(session)
        }
      }
      consumer.ontrack = () => {
        if (current.current !== session) return
        try {
          refreshPlayback(session)
        } catch {
          fail(session)
        }
      }
      const [track] = mic.getAudioTracks()
      track.onended = () => fail(session)
      const transceiver = producer.addTransceiver(track, { direction: 'sendonly', sendEncodings: [{ maxBitrate: 32_000 }] })
      const parameters = transceiver.sender.getParameters()
      if (parameters.encodings.length) {
        parameters.encodings[0].maxBitrate = 32_000
        await transceiver.sender.setParameters(parameters)
      }
      const offer = await producer.createOffer()
      await producer.setLocalDescription(offer)
      await gatherIce(producer, session.abort.signal)
      if (current.current !== session) return
      const sdp = producer.localDescription?.sdp
      if (!sdp || transceiver.mid === null) return fail(session)
      request(session, { type: 'voice-join', sdp, mid: transceiver.mid })
    } catch {
      fail(session)
    }
  }

  const receive = useCallback(async (event: VoiceServerEvent) => {
    if (event.type === 'voice') {
      room.current = { members: event.members, open: event.open }
      setAvailability(room.current)
      const session = current.current
      if (session) {
        const stillHere = new Set(event.members.map(({ id }) => id))
        const muted = new Set([...session.mutedIds].filter((id) => stillHere.has(id)))
        if (muted.size !== session.mutedIds.size) {
          session.mutedIds = muted
          setMutedIds(muted)
        }
        sync(session)
      }
      return
    }
    if (event.type === 'voice-left') {
      if (leaving.current !== null) {
        clearTimeout(leaving.current)
        leaving.current = null
        setPhase('idle')
        if (event.reason !== 'leave') setNotice(notices[event.reason])
      } else {
        end(notices[event.reason], false)
      }
      return
    }
    const session = current.current
    if (!session) return

    try {
      if (event.type === 'voice-joined' && session.pending?.event.type === 'voice-join' && session.producer) {
        clearRequest(session)
        await session.producer.setRemoteDescription({ type: 'answer', sdp: event.sdp })
        if (current.current !== session) return
        session.id = event.id
        session.lastAlive = performance.now()
        session.poll = setInterval(() => {
          const now = performance.now()
          const next = new Set<string>()
          if (session.meter && talking(session.meter, now, !session.muted && !session.deafened)) {
            next.add(event.id)
            active()
          }
          for (const { id, meter, audio } of session.incoming.values()) {
            const audible = !audio.muted && !audio.paused && room.current.members.some((member) => member.id === id && !member.muted)
            if (talking(meter, now, audible)) next.add(id)
          }
          if (next.size === session.speaking.size && [...next].every((id) => session.speaking.has(id))) return
          session.speaking = next
          setSpeaking(next)
        }, 100)
        setSelfId(event.id)
        setPhase('joined')
        sync(session)
      } else if (event.type === 'voice-offer' && session.pending?.event.type === 'voice-sync' && session.consumer) {
        const peer = session.consumer
        clearRequest(session)
        session.tracks = event.tracks
        await peer.setRemoteDescription({ type: 'offer', sdp: event.sdp })
        if (current.current !== session) return
        refreshPlayback(session)
        const answer = await peer.createAnswer()
        await peer.setLocalDescription(answer)
        await gatherIce(peer, session.abort.signal)
        if (current.current !== session) return
        const sdp = peer.localDescription?.sdp
        if (!sdp) return fail(session)
        request(session, { type: 'voice-answer', sdp })
      } else if (event.type === 'voice-synced' && session.syncing && session.pending) {
        clearRequest(session)
        session.tracks = event.tracks
        refreshPlayback(session)
        session.syncing = false
        sync(session)
      }
    } catch {
      fail(session)
    }
  }, [active, end, fail, refreshPlayback, request, sync])

  const receiveError = useCallback((reason: VoiceError, message: string) => {
    const session = current.current
    if (!session) {
      if (leaving.current !== null && reason !== 'voice-busy') {
        clearTimeout(leaving.current)
        leaving.current = null
        setPhase('idle')
      }
      return
    }
    const pending = session.pending
    if (reason === 'voice-busy' && pending && pending.retries < 3) {
      clearTimeout(pending.timer)
      pending.retries += 1
      pending.timer = setTimeout(() => request(session, pending.event, pending.retries), 250 * pending.retries)
      return
    }
    end(message, session.id !== undefined)
  }, [end, request])

  const applyMic = (session: Session) => {
    const muted = session.muted || session.deafened
    session.mic?.getAudioTracks().forEach((track) => { track.enabled = !muted })
    send({ type: 'voice-mute', muted })
    setMuted(muted)
  }

  const toggleMic = () => {
    const session = current.current
    if (!session?.id) return
    if (session.deafened) {
      session.deafened = false
      session.muted = false
      setDeafened(false)
    } else {
      session.muted = !session.muted
    }
    applyMic(session)
    sync(session)
  }

  const toggleDeafen = () => {
    const session = current.current
    if (!session?.id) return
    session.deafened = !session.deafened
    setDeafened(session.deafened)
    applyMic(session)
    sync(session)
  }

  const togglePerson = (id: string) => {
    const session = current.current
    if (!session?.id || session.id === id) return
    const next = new Set(session.mutedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    session.mutedIds = next
    setMutedIds(next)
    sync(session)
  }

  return {
    ...availability, phase, selfId, speaking, mutedIds, muted, deafened, notice, playbackBlocked,
    join, leave, toggleMic, toggleDeafen, togglePerson, resumePlayback, disconnect, receive, receiveError,
  }
}

export type Voice = ReturnType<typeof useVoice>

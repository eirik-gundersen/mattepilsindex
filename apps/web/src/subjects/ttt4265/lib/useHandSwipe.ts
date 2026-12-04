// Håndsveip med kameraet, uten at bildet vises. MediaPipe finner hånda lokalt i nettleseren, og
// ingen bilder forlater maskinen. Biblioteket (~140 kB), WASM (~9 MB) og modellen (~8 MB) lastes
// først når brukeren slår det på, og bare i nettleseren (dynamisk import i effekten, aldri under SSR).
import type { HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState } from 'react'
import { SwipeDetector, type Palm, type Swipe } from './swipe'

export type HandStatus = 'av' | 'starter' | 'klar' | 'hand' | 'feil'

// Må være samme versjon som i package.json: WASM-filene hører til JS-biblioteket.
export const MEDIAPIPE_VERSION = '0.10.21'
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
// Håndleddet og knokene: midten av håndflata, som ikke flytter seg når fingrene bøyes.
const PALM = [0, 5, 9, 13, 17]
// Minste tid mellom to deteksjoner (ms), så modellen ikke kjører oftere enn kameraet gir bilder.
const MIN_GAP = 30

type Vision = typeof import('@mediapipe/tasks-vision')
type WasmFileset = Awaited<ReturnType<Vision['FilesetResolver']['forVisionTasks']>>
type Delegate = 'GPU' | 'CPU'

// Biblioteket og WASM lastes én gang per side og gjenbrukes når man slår av og på.
let vision: Promise<{ lib: Vision; files: WasmFileset }> | null = null
function loadVision() {
  if (!vision) {
    vision = import('@mediapipe/tasks-vision').then(async (lib) => ({ lib, files: await lib.FilesetResolver.forVisionTasks(WASM) }))
    vision.catch(() => (vision = null))
  }
  return vision
}

/** `card` er det gjeldende kortet: bytter det, glemmes en halvferdig bevegelse, så den ikke treffer neste kort. */
export function useHandSwipe(on: boolean, onSwipe: (s: Swipe) => void, card?: string): HandStatus {
  const [status, setStatus] = useState<HandStatus>('av')
  const cb = useRef(onSwipe)
  cb.current = onSwipe
  const detectorRef = useRef<SwipeDetector | null>(null)

  useEffect(() => {
    if (!on) {
      setStatus('av')
      return
    }
    // Uten sikker side (https eller localhost) finnes ikke mediaDevices.
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('feil')
      return
    }
    setStatus('starter')

    let stopped = false
    let stream: MediaStream | null = null
    let landmarker: HandLandmarker | null = null
    let delegate: Delegate = 'GPU'
    let raf = 0
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true

    // Stenger alt. Kan kalles flere ganger; det som blir ferdig etterpå, stenges når det kommer.
    function stop() {
      stopped = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
      stream = null
      landmarker?.close()
      landmarker = null
      video.srcObject = null
    }

    function fail(err: unknown) {
      if (stopped) return
      console.warn('Håndsveip:', err)
      stop()
      setStatus('feil')
    }

    async function create(d: Delegate) {
      const { lib, files } = await loadVision()
      const made = await lib.HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate: d },
        runningMode: 'VIDEO',
        numHands: 1,
        // Lavere enn standard (0,5), så sporingen holder på hånda når den er uskarp midt i en sveip.
        minHandPresenceConfidence: 0.4,
        minTrackingConfidence: 0.3,
      })
      if (stopped) return made.close()
      landmarker?.close()
      landmarker = made
    }

    // GPU kan feile både når modellen lages og første gang den kjører. Da prøver vi CPU.
    function toCpu(err: unknown) {
      if (delegate === 'CPU') return fail(err)
      delegate = 'CPU'
      landmarker?.close()
      landmarker = null
      return create('CPU').catch(fail)
    }

    const camera = navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false })
      .then((media) => {
        if (stopped) return media.getTracks().forEach((t) => t.stop())
        stream = media
        // Kameraet kan forsvinne underveis (trukket ut, tilgang fjernet).
        media.getVideoTracks()[0]?.addEventListener('ended', () => fail(new Error('Kameraet ble stengt')))
      })
    const model = create('GPU').catch(toCpu)

    Promise.all([camera, model])
      .then(async () => {
        if (stopped || !stream) return
        video.srcObject = stream
        await video.play()
        if (stopped) return
        setStatus('klar')
        raf = requestAnimationFrame(tick)
      })
      .catch(fail)

    const detector = new SwipeDetector()
    detectorRef.current = detector
    let lastFrame = -1
    let lastTs = 0
    let seen = false

    // rAF står stille i skjulte faner, så modellen kjører bare når siden vises.
    function tick(now: number) {
      if (stopped) return
      raf = requestAnimationFrame(tick)
      if (!landmarker || document.hidden || video.readyState < 2) return
      if (video.currentTime === lastFrame || now - lastTs < MIN_GAP) return
      lastFrame = video.currentTime
      // detectForVideo krever strengt økende tidsstempler.
      const ts = Math.max(now, lastTs + 1)
      lastTs = ts
      let hand: NormalizedLandmark[] | undefined
      try {
        hand = landmarker.detectForVideo(video, ts).landmarks[0]
      } catch (err) {
        toCpu(err)
        return
      }
      const p = hand ? palm(hand, video.videoHeight / video.videoWidth || 0.75) : null
      // «hand» betyr åpen hånd i bildet, altså klar til å sveipe.
      if (!!p?.open !== seen) {
        seen = !!p?.open
        setStatus(seen ? 'hand' : 'klar')
      }
      const swipe = detector.push(p, ts)
      if (swipe) cb.current(swipe)
    }

    return stop
  }, [on])

  useEffect(() => {
    detectorRef.current?.clear()
  }, [card])

  return status
}

/** Midten av håndflata og størrelsen, i andeler av bildebredden. x speilvendes, så høyre er brukerens høyre. */
function palm(hand: NormalizedLandmark[], aspect: number): Palm {
  const x = 1 - avg(PALM.map((i) => hand[i].x))
  const y = avg(PALM.map((i) => hand[i].y)) * aspect
  // Håndledd til midterste knoke.
  const scale = Math.hypot(hand[0].x - hand[9].x, (hand[0].y - hand[9].y) * aspect)
  return { x, y, scale, open: isOpen(hand) }
}

// Fingertupp og leddet under (PIP) for pekefinger, langfinger, ringfinger og lillefinger.
const FINGERS = [
  [8, 6],
  [12, 10],
  [16, 14],
  [20, 18],
] as const

/** Åpen hånd: minst tre av fire fingre er strukket, altså tuppen lenger fra håndleddet enn leddet under. */
function isOpen(hand: NormalizedLandmark[]) {
  const d = (i: number) => Math.hypot(hand[i].x - hand[0].x, hand[i].y - hand[0].y)
  return FINGERS.filter(([tip, pip]) => d(tip) > 1.1 * d(pip)).length >= 3
}

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

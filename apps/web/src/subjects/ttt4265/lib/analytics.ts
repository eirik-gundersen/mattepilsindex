// Hendelsene TTT4265 sender til PostHog, i tillegg til sidevisningene (src/shared/analytics.ts).
// Bare id-er, nivåer og tall. Notater, kommentarer og annen fritekst sendes aldri.
//
//  hendelse          når                                         egenskaper
//  ──────────────────────────────────────────────────────────────────────────────────────────────
//  video_startet     første avspilling per besøk på videosiden   video, modul
//  video_sett        videoen blir merket som sett                video, modul, kilde ('auto' | 'manuell'),
//                                                                side ('video' | 'oversikt'), dekning (0–100)
//  sporsmal_vurdert  egenvurdering av et spørsmål                tema, sporsmal, niva (0–2, null = fjernet),
//                                                                kilde ('flashcards' | 'liste')
//  muntlig_fullfort  en muntlig runde blir lagret                tema, bredde, dybde, kommunikasjon (1–3),
//                                                                forberedelse_s, presentasjon_s, vektet, nytt_trekk
import { track } from '#/shared/analytics'
import { getVideo } from '../data/videos'
import type { Round, Score } from './oral'
import type { Level } from './store'
import type { WatchProgress } from './videoWatch'

const moduleOf = (video: string) => getVideo(video)?.module ?? null

/** Andel av videoen som er spilt av, i hele prosent. */
const coverage = (watch: WatchProgress | undefined) => (watch ? Math.round(watch.bins.length / 2) : 0)

export function trackVideoStarted(video: string) {
  track('video_startet', { video, modul: moduleOf(video) })
}

export function trackVideoSeen(video: string, kilde: 'auto' | 'manuell', side: 'video' | 'oversikt', watch: WatchProgress | undefined) {
  track('video_sett', { video, modul: moduleOf(video), kilde, side, dekning: coverage(watch) })
}

export function trackQuestionRated(tema: string, sporsmal: string, niva: Level | undefined, kilde: 'flashcards' | 'liste') {
  track('sporsmal_vurdert', { tema, sporsmal, niva: niva ?? null, kilde })
}

export function trackOralDone(round: Round, scores: Record<'bredde' | 'dybde' | 'kommunikasjon', Score>) {
  track('muntlig_fullfort', {
    tema: round.topic,
    ...scores,
    forberedelse_s: Math.round(round.prep.acc / 1000),
    presentasjon_s: Math.round(round.talk.acc / 1000),
    vektet: round.weighted,
    nytt_trekk: round.first !== undefined,
  })
}

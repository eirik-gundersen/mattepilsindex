// Hendelsene TTT4265 sender til PostHog, i tillegg til sidevisningene (src/shared/analytics.ts).
// Bare id-er, nivåer og tall. Notater, kommentarer og annen fritekst sendes aldri.
//
//  hendelse          når                                         egenskaper
//  ──────────────────────────────────────────────────────────────────────────────────────────────
//  video_startet     første avspilling per besøk på videosiden   video, modul
//  video_sett        videoen blir merket som sett                video, modul, kilde ('auto' | 'manuell'),
//                                                                side ('video' | 'oversikt'), dekning (0–100)
//  sporsmal_vurdert  egenvurdering av et spørsmål                tema, sporsmal, niva (0–2, null = fjernet),
//                                                                kilde ('flashcards' | 'liste' | 'sveip',
//                                                                sveip = håndsveip med kameraet i flashcards)
//  muntlig_fullfort  en muntlig runde blir lagret                tema, bredde, dybde, kommunikasjon (1–3),
//                                                                forberedelse_s, presentasjon_s, vektet, nytt_trekk,
//                                                                notat (om runden fikk et notat)
//  notat_lagt_til    et sidenotat blir lagt til                  side ('/tema/4' osv.), type ('markering' | 'notat'),
//                                                                sitat (om det er notert til en tekst), tegn
//  videonotat_lagt_til  et notat til en video blir lagt til      video, modul, tidspunkt (om det har et), tegn
//  notatside_laget   en ny notatside                             kilde ('tom' | 'samling'),
//                                                                samling ('side' | 'video' | 'ov', null = tom)
//  notatside_skrevet første endring i en notatside per visning   (ingen)
import { track } from '#/shared/analytics'
import { getVideo } from '../data/videos'
import type { Round, Score } from './oral'
import type { Level } from './store'
import type { WatchProgress } from '#/shared/video/watch'

const moduleOf = (video: string) => getVideo(video)?.module ?? null

/** Andel av videoen som er spilt av, i hele prosent. */
const coverage = (watch: WatchProgress | undefined) => (watch ? Math.round(watch.bins.length / 2) : 0)

export function trackVideoStarted(video: string) {
  track('video_startet', { video, modul: moduleOf(video) })
}

export function trackVideoSeen(video: string, kilde: 'auto' | 'manuell', side: 'video' | 'oversikt', watch: WatchProgress | undefined) {
  track('video_sett', { video, modul: moduleOf(video), kilde, side, dekning: coverage(watch) })
}

export function trackQuestionRated(tema: string, sporsmal: string, niva: Level | undefined, kilde: 'flashcards' | 'liste' | 'sveip') {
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
    notat: round.note.trim() !== '',
  })
}

export function trackNoteAdded(side: string, tekst: string, sitat: boolean) {
  track('notat_lagt_til', { side, type: tekst ? 'notat' : 'markering', sitat, tegn: tekst.length })
}

export function trackVideoNoteAdded(video: string, tekst: string, tidspunkt: boolean) {
  track('videonotat_lagt_til', { video, modul: moduleOf(video), tidspunkt, tegn: tekst.trim().length })
}

export function trackPageCreated(samling: 'side' | 'video' | 'ov' | null) {
  track('notatside_laget', { kilde: samling ? 'samling' : 'tom', samling })
}

export function trackPageWritten() {
  track('notatside_skrevet', {})
}

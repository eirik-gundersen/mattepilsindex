// Besøkstelling med PostHog: sidevisninger, tid på hver side (pageleave) og gjengangere.
//
// - Én anonym ID per nettleser, delt mellom mattepils.no og alle subdomener (cookie på .mattepils.no).
//   Derfor ser PostHog at samme person går fra forsiden til et fag, og når hen kommer tilbake.
// - Ingen identify: vi vet aldri hvem noen er.
// - Alt går via /ingest i samme Worker (src/server.ts), så adblockere ikke stopper det.
// - Hver hendelse får `subject` (fagkoden, eller 'forside'), så PostHog kan dele opp per fag.
// - Kjører ikke i dev.
import posthog from 'posthog-js'
import { parseHost } from '#/hosts'
import { INGEST_PATH, POSTHOG_KEY } from '#/shared/posthog'

let started = false

export function startAnalytics() {
  if (started || import.meta.env.DEV) return
  started = true
  posthog.init(POSTHOG_KEY, {
    api_host: INGEST_PATH,
    ui_host: 'https://eu.posthog.com',
    defaults: '2026-08-30',
    capture_pageview: 'history_change',
    capture_pageleave: true,
    cross_subdomain_cookie: true,
    person_profiles: 'always',
  })
  posthog.register({ subject: parseHost(location.host).subject ?? 'forside' })
}

export type TrackProps = Record<string, string | number | boolean | null>

/**
 * Sender en egen hendelse, f.eks. at en video er sett. Fagene samler sine hendelser i én fil
 * (se src/subjects/ttt4265/lib/analytics.ts). Bare id-er, nivåer og tall, aldri fritekst brukeren har skrevet.
 * I dev skrives hendelsen til konsollen i stedet.
 */
export function track(event: string, properties: TrackProps) {
  if (typeof window === 'undefined') return
  if (import.meta.env.DEV) {
    console.debug('[analytics]', event, properties)
    return
  }
  if (started) posthog.capture(event, properties)
}

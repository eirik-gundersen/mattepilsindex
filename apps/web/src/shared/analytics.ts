// Besøkstelling med PostHog: sidevisninger, tid på hver side (pageleave) og gjengangere.
//
// - Én anonym ID per nettleser, delt mellom mattepils.no og alle subdomener (cookie på .mattepils.no).
//   Derfor ser PostHog at samme person går fra forsiden til et fag, og når hen kommer tilbake.
// - Ingen identify: vi vet aldri hvem noen er.
// - Alt går via /ingest i samme Worker (src/server.ts), så adblockere ikke stopper det.
// - Hver hendelse får `subject` (fagkoden, eller 'forside'), så PostHog kan dele opp per fag.
// - Kjører ikke i dev.
import posthog from 'posthog-js'
import { INGEST_PATH, parseHost } from '#/hosts'

/** Prosjektnøkkelen fra PostHog (Project settings). Den er offentlig og trygg å ha i repoet. */
const POSTHOG_KEY = 'phc_zp9zmdhb9tezxMgwtgCrLDVY7aDgYhf5Y3z7kPDdF6ML'

let started = false

export function startAnalytics() {
  if (started || !POSTHOG_KEY || import.meta.env.DEV) return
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

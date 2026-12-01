// PostHog-oppsett som både nettleseren (src/shared/analytics.ts) og Workeren (src/server.ts) bruker.
// Bare konstanter: ingen posthog-js og ingen cloudflare:workers, så filen kan brukes begge steder.

/** Prosjektnøkkelen fra PostHog (Project settings). Den er offentlig og trygg å ha i repoet. */
export const POSTHOG_KEY = 'phc_zp9zmdhb9tezxMgwtgCrLDVY7aDgYhf5Y3z7kPDdF6ML'

/** PostHog EU. */
export const POSTHOG_HOST = 'https://eu.i.posthog.com'

/** Stien på alle verter som src/server.ts sender videre til PostHog. */
export const INGEST_PATH = '/ingest'

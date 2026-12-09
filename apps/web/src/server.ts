// Serverinngang. Det meste går rett til TanStack Start; dette tar seg av vertene først:
//
//  0. /ingest/… går til PostHog (besøkstelling, src/shared/analytics.ts).
//  1. Gamle adresser (ttk.mattepils.no): nettleseren får en side som tar med fremgangen fra localStorage
//     over til den nye adressen. Alt annet (bots, .txt-filer) får 301.
//  2. mattepils.no/ttk4115/… → 301 til ttk4115.mattepils.no/…
//  3. Filer på rot av et fag (ttk4115.mattepils.no/llms.txt) hentes fra public/ttk4115/.
//  4. Chatboter får markdown for siden de ber om (src/shared/context). Det samme får alle som legger .md bak adressen.
//  5. /chat på et fag er live chat (WebSocket). Alle fag deler ett rom; serveren sier hvilket fag meldingene kommer fra (src/chat).
//  6. POST /api/latex formaterer matte som LaTeX med AI (src/shared/latex), på alle verter.
//  7. /api/konto håndterer konto og online lagring (src/konto), på alle verter.
//
// Hver tekst- og markdownhenting i 3 og 4 telles i PostHog som `markdown_fetch`.
import { env, waitUntil } from 'cloudflare:workers'
import { createServerEntry, createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server'
import { LEGACY_HOSTS, parseHost, subjectOfPath } from './hosts'
import { appSubjects } from './subjects'
import { accountIdFromCookie, kontoHandler } from './konto/handler'
import { makeTools, renderFull, renderIndex, renderPage } from './shared/context/context'
import { contexts } from './shared/context/registry'
import { handoffPage } from './shared/handoff'
import { latexHandler } from './shared/latex/handler'
import { gifHandler } from './chat/gif'
import { INGEST_PATH, POSTHOG_HOST, POSTHOG_KEY } from './shared/posthog'

// Durable Objects må eksporteres fra serverinngangen.
export { Feedback } from './feedback/store'
export { ChatRoom } from './chat/room'
export { AiBudget } from './ai/budget'

const start = createStartHandler(defaultStreamHandler)

// Brukeragenter som chatboter og AI-søk bruker når de henter en lenke for en bruker.
const AI_AGENT =
  /ChatGPT-User|OAI-SearchBot|GPTBot|Claude-User|Claude-SearchBot|ClaudeBot|Claude-Web|anthropic-ai|Perplexity|Google-Extended|Gemini|GoogleAgent|Applebot-Extended|MistralAI|cohere-ai|YouBot|DuckAssistBot|meta-externalagent|Meta-ExternalFetcher|Bytespider|PhindBot|Kagi|CCBot|Amazonbot|NovaAct/i

function wantsMarkdown(req: Request) {
  if (AI_AGENT.test(req.headers.get('user-agent') ?? '')) return true
  const accept = req.headers.get('accept') ?? ''
  return /text\/(markdown|plain)/.test(accept) && !/text\/html/.test(accept)
}

function wantsHtml(req: Request) {
  return req.method === 'GET' && (req.headers.get('accept') ?? '').includes('text/html') && !wantsMarkdown(req)
}

function markdown(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/markdown; charset=utf-8', vary: 'User-Agent, Accept', 'cache-control': 'public, max-age=300' },
  })
}

// PostHog i EU. Samme opprinnelse som siden, så adblockere ikke stopper tellingen.
async function ingest(request: Request, url: URL) {
  const rest = url.pathname.slice(INGEST_PATH.length)
  const origin = rest.startsWith('/static/') ? 'https://eu-assets.i.posthog.com' : POSTHOG_HOST
  const headers = new Headers(request.headers)
  headers.delete('cookie')
  const ip = request.headers.get('cf-connecting-ip')
  if (ip) headers.set('x-forwarded-for', ip)
  return fetch(new Request(`${origin}${rest}${url.search}`, { method: request.method, headers, body: request.body, redirect: 'manual' }))
}

// Teller at en chatbot (eller en person) hentet tekst eller markdown. Ingen person i PostHog:
// hendelsene grupperes per chatbot, og `agent` er null når brukeragenten ikke er en kjent chatbot.
// Sendes etter at svaret er gått, så det forsinker ingenting.
function logMarkdown(request: Request, url: URL, subject: string, path: string, status = 200) {
  if (request.method !== 'GET' || import.meta.env.DEV) return
  const ua = request.headers.get('user-agent') ?? ''
  const agent = ua.match(AI_AGENT)?.[0] ?? null
  const body = JSON.stringify({
    api_key: POSTHOG_KEY,
    event: 'markdown_fetch',
    distinct_id: agent ?? 'markdown',
    properties: {
      $process_person_profile: false,
      $current_url: url.href,
      $host: url.host,
      $pathname: path,
      subject,
      status,
      agent,
      user_agent: ua.slice(0, 300),
    },
  })
  waitUntil(fetch(`${POSTHOG_HOST}/i/v0/e/`, { method: 'POST', headers: { 'content-type': 'application/json' }, body }).catch(() => {}))
}

async function asset(url: URL, path: string) {
  const res = await env.ASSETS.fetch(new URL(path, url))
  return res.ok ? res : null
}

export default createServerEntry({
  async fetch(request) {
    const url = new URL(request.url)
    const host = parseHost(url.host)
    const isRead = request.method === 'GET' || request.method === 'HEAD'

    if (url.pathname.startsWith(`${INGEST_PATH}/`)) return ingest(request, url)
    if (url.pathname === '/api/latex') return latexHandler(request)
    if (url.pathname === '/api/gif') return gifHandler(request)
    if (url.pathname === '/api/konto' || url.pathname.startsWith('/api/konto/')) return kontoHandler(request)

    // 1. Gamle adresser
    const legacy = host.base && host.sub ? LEGACY_HOSTS[host.sub] : undefined
    if (legacy) {
      const target = `${url.protocol}//${legacy}.${host.base}${url.pathname}${url.search}`
      if (wantsHtml(request)) {
        return new Response(handoffPage(legacy, target), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
        })
      }
      return Response.redirect(target, 301)
    }

    // 2. Fagsti på rotdomenet
    const pathSubject = subjectOfPath(url.pathname)
    if (host.base && !host.sub && pathSubject && isRead) {
      const rest = url.pathname.slice(pathSubject.length + 1) || '/'
      return Response.redirect(`${url.protocol}//${pathSubject}.${host.base}${rest}${url.search}`, 301)
    }

    // På fagets subdomene, eller /<fag> på ukjente verter (workers.dev).
    const subject = host.subject ?? (host.base ? null : pathSubject)

    // 5. Live chat
    if (subject && appSubjects.includes(subject) && request.headers.get('upgrade') === 'websocket') {
      const path = host.subject ? url.pathname : url.pathname.slice(subject.length + 1)
      if (path === '/chat') {
        // Faget settes her, ikke av nettleseren, så ingen kan skrive «fra» et annet fag.
        const to = new URL(request.url)
        to.searchParams.set('fra', subject)
        // Kontoen (fra cookien) settes også her, så ingen kan låne en annens brukernavn.
        to.searchParams.delete('konto')
        const konto = await accountIdFromCookie(request)
        if (konto) to.searchParams.set('konto', konto)
        return env.CHAT.getByName('alle').fetch(new Request(to, request))
      }
    }
    if (subject && isRead) {
      // Stien inne i faget og adressen faget har utad.
      const path = host.subject ? url.pathname : url.pathname.slice(subject.length + 1) || '/'
      const base = host.subject ? url.origin : `${url.origin}/${subject}`
      const isFile = /\.[a-z0-9]+$/i.test(path)

      // 3. Filer i public/<fag>/ nås fra rot av faget, f.eks. /llms.txt og /llm/2024.txt
      if (isFile && host.subject && pathSubject !== subject) {
        const res = await asset(url, `/${subject}${path}`)
        if (res) {
          if (/\.(txt|md)$/i.test(path)) logMarkdown(request, url, subject, path)
          return res
        }
      }

      // 4. Markdown for chatboter: samme adresse, eller adressen med .md bak
      const ctx = contexts[subject]
      if (ctx) {
        const tools = makeTools(base, async (file) => (await asset(url, `/${subject}/${file}`))?.text() ?? null)
        if (path === '/llms.txt' || path === '/llms-full.txt') {
          logMarkdown(request, url, subject, path)
          return markdown(path === '/llms.txt' ? renderIndex(ctx, tools) : await renderFull(ctx, tools))
        }
        if (path.endsWith('.md') || (!isFile && wantsMarkdown(request))) {
          const page = path === '/index.md' ? '/' : path.replace(/\.md$/, '')
          const body = await renderPage(ctx, page, tools)
          if (body) {
            logMarkdown(request, url, subject, path)
            return markdown(body)
          }
          if (path.endsWith('.md')) {
            logMarkdown(request, url, subject, path, 404)
            return markdown(`# Fant ikke siden\n\nSe oversikten: ${tools.url('/llms.txt')}\n`, 404)
          }
        }
      } else if ((path === '/' || path === '/index.md') && wantsMarkdown(request)) {
        // Fag uten context.ts (ttk4115): forsiden gir fagets statiske llms.txt.
        const res = await asset(url, `/${subject}/llms.txt`)
        if (res) {
          logMarkdown(request, url, subject, path)
          return markdown(await res.text())
        }
      }
    }

    return start(request)
  },
})

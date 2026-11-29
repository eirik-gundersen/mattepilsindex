// Serverinngang. Det meste går rett til TanStack Start; dette tar seg av vertene først:
//
//  1. Gamle adresser (ttk.mattepils.no): nettleseren får en side som tar med fremgangen fra localStorage
//     over til den nye adressen. Alt annet (bots, .txt-filer) får 301.
//  2. mattepils.no/ttk4115/… → 301 til ttk4115.mattepils.no/…
//  3. Chatboter som henter forsiden til et fag får fagets llms.txt i stedet for HTML.
//  4. Filer på rot av et fag (ttk4115.mattepils.no/llms.txt) hentes fra public/ttk4115/.
import { env } from 'cloudflare:workers'
import { createServerEntry, createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server'
import { LEGACY_HOSTS, parseHost, subjectOfPath } from './hosts'
import { handoffPage } from './shared/handoff'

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

async function asset(url: URL, path: string) {
  const res = await env.ASSETS.fetch(new URL(path, url))
  return res.ok ? res : null
}

export default createServerEntry({
  async fetch(request) {
    const url = new URL(request.url)
    const host = parseHost(url.host)
    const isRead = request.method === 'GET' || request.method === 'HEAD'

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
    if (subject && isRead) {
      const home = host.subject ? '/' : `/${subject}`
      // 3. Chatboter på forsiden av faget
      if ((url.pathname === home || url.pathname === '/index.md') && wantsMarkdown(request)) {
        const res = await asset(url, `/${subject}/llms.txt`)
        if (res) {
          return new Response(res.body, {
            headers: { 'content-type': 'text/markdown; charset=utf-8', vary: 'User-Agent, Accept', 'cache-control': 'no-store' },
          })
        }
      }
      // 4. Rotfiler for faget, f.eks. /llms.txt og /llm/2024.txt
      if (host.subject && /\.[a-z0-9]+$/i.test(url.pathname) && pathSubject !== subject) {
        const res = await asset(url, `/${subject}${url.pathname}`)
        if (res) return res
      }
    }

    return start(request)
  },
})

// GET /api/gif?q=… → { gifs: GifResult[] } eller { error }. Søk etter GIF-er til chatten (GifPicker.tsx), og de som er
// populære nå når q er tom. Går via serveren så API-nøkkelen (secret GIPHY_API_KEY) aldri når nettleseren, og bare
// GIF-er GIPHY har merket som barnevennlige (rating g) kommer med. Svarene caches, så samme søk ikke bruker kvoten
// til GIPHY på nytt. Uten nøkkelen er GIF av.
import { env } from 'cloudflare:workers'
import { normalizeQuery, parseGiphy, type Giphy, type GifResponse } from './giphy'

const LIMIT = 24
const SEARCH_TTL = 60 * 60
const TRENDING_TTL = 30 * 60

const json = (body: GifResponse, status = 200, maxAge = 0) =>
  Response.json(body, { status, headers: { 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store' } })

export async function gifHandler(request: Request): Promise<Response> {
  if (request.method !== 'GET') return new Response('Bruk GET', { status: 405 })
  // Bare fra våre egne sider (alle subdomenene er same-site), så andre ikke bruker kvoten.
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'same-site') return new Response('Ukjent opprinnelse', { status: 403 })
  const key = env.GIPHY_API_KEY
  if (!key) return json({ error: 'off' }, 503)

  const q = normalizeQuery(new URL(request.url).searchParams.get('q') ?? '')
  const cacheKey = new Request(`https://gif.cache.mattepils.no/${q ? `search?q=${encodeURIComponent(q)}` : 'trending'}`)
  const cache = (caches as unknown as { default: Cache }).default
  const hit = await cache.match(cacheKey)
  if (hit) return hit

  const api = new URL(`https://api.giphy.com/v1/gifs/${q ? 'search' : 'trending'}`)
  api.searchParams.set('api_key', key)
  api.searchParams.set('limit', String(LIMIT))
  api.searchParams.set('rating', 'g')
  api.searchParams.set('bundle', 'messaging_non_clips')
  if (q) {
    api.searchParams.set('q', q)
    api.searchParams.set('lang', 'no')
  }
  try {
    const res = await fetch(api)
    if (!res.ok) {
      console.error('giphy', res.status)
      return json({ error: 'error' }, 502)
    }
    const out = json({ gifs: parseGiphy((await res.json()) as Giphy) }, 200, q ? SEARCH_TTL : TRENDING_TTL)
    await cache.put(cacheKey, out.clone())
    return out
  } catch (err) {
    console.error('giphy', err)
    return json({ error: 'error' }, 502)
  }
}

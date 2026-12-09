// Svarene fra GIPHY slik chatten bruker dem (gif.ts på serveren og GifPicker.tsx i nettleseren). Ren kode, så tester kan
// bruke den.
import { GIF_ID } from './rules'

export type GifResult = { id: string; w: number; h: number; title: string }
export type GifResponse = { gifs: GifResult[] } | { error: 'off' | 'error' }

export const MAX_GIF_QUERY = 50

export type Giphy = { data?: { id?: unknown; title?: unknown; images?: { fixed_width?: { width?: unknown; height?: unknown } } }[] }

/** Det vi trenger fra svaret til GIPHY: id, størrelsen på 200w-versjonen og tittelen. */
export function parseGiphy(body: Giphy): GifResult[] {
  return (body.data ?? []).flatMap((g) => {
    const w = Number(g.images?.fixed_width?.width)
    const h = Number(g.images?.fixed_width?.height)
    if (typeof g.id !== 'string' || !GIF_ID.test(g.id) || !Number.isInteger(w) || !Number.isInteger(h) || w <= 0 || h <= 0) return []
    // GIPHY setter ofte « GIF» bak tittelen, og noen ganger « by brukernavn».
    const title = typeof g.title === 'string' ? g.title.replace(/\s+by\s+\S+$/i, '').replace(/\s*GIF$/i, '').trim().slice(0, 80) : ''
    return [{ id: g.id, w, h, title }]
  })
}

/** Søket slik det caches og sendes: små bokstaver, ett mellomrom, maks MAX_GIF_QUERY tegn. */
export const normalizeQuery = (q: string) => q.toLocaleLowerCase('nb').replace(/\s+/g, ' ').trim().slice(0, MAX_GIF_QUERY)

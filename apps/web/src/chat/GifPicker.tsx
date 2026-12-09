// GIF-velgeren i chatten: søk i GIPHY (via /api/gif, gif.ts), eller velg blant de populære når feltet er tomt. Står over
// skrivefeltet. Et trykk sender GIF-en. Esc eller et klikk utenfor lukker den. GIPHY krever at de nevnes («Fra GIPHY»).
import { useEffect, useRef, useState } from 'react'
import { MAX_GIF_QUERY, type GifResponse, type GifResult } from './giphy'
import { gifStill, gifUrl, type ChatGif } from './rules'

const DEBOUNCE_MS = 350

type Status = 'loading' | 'ok' | 'off' | 'error'

export function GifPicker({ onPick, onClose }: { onPick: (gif: ChatGif, title: string) => void; onClose: (refocus: boolean) => void }) {
  const [query, setQuery] = useState('')
  // De forrige treffene står til de nye er hentet, så rutenettet ikke blinker for hver bokstav.
  const [gifs, setGifs] = useState<GifResult[] | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const root = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const ctrl = new AbortController()
    const t = setTimeout(
      async () => {
        setStatus('loading')
        try {
          const res = await fetch(`/api/gif?q=${encodeURIComponent(query.trim())}`, { signal: ctrl.signal })
          const body = (await res.json()) as GifResponse
          if ('gifs' in body) {
            setGifs(body.gifs)
            setStatus('ok')
          } else setStatus(body.error === 'off' ? 'off' : 'error')
        } catch {
          if (!ctrl.signal.aborted) setStatus('error')
        }
      },
      query.trim() ? DEBOUNCE_MS : 0,
    )
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [query])

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element
      if (!root.current?.contains(t) && !t.closest?.('.lc-gif-btn')) close.current(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close.current(true)
      }
    }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div ref={root} className="lc-gifs" role="dialog" aria-label="Velg en GIF">
      <input
        className="lc-input lc-gif-search"
        type="search"
        autoFocus
        aria-label="Søk etter GIF"
        placeholder="Søk etter GIF …"
        value={query}
        maxLength={MAX_GIF_QUERY}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="lc-gif-grid" aria-busy={status === 'loading'}>
        {status === 'ok' && !gifs?.length && <p className="lc-gif-msg">Ingen GIF-er passer.</p>}
        {status === 'loading' && !gifs && <p className="lc-gif-msg">Henter …</p>}
        {status === 'off' && <p className="lc-gif-msg">GIF-er er ikke slått på ennå.</p>}
        {status === 'error' && <p className="lc-gif-msg">Fikk ikke hentet GIF-er. Prøv igjen.</p>}
        {(status === 'ok' || status === 'loading') &&
          gifs?.map((g) => (
            <button key={g.id} type="button" className="lc-gif-pick" title={g.title || 'GIF'} onClick={() => onPick({ id: g.id, w: g.w, h: g.h }, g.title)}>
              <picture>
                <source media="(prefers-reduced-motion: reduce)" srcSet={gifStill(g.id)} />
                <img src={gifUrl(g.id)} width={g.w} height={g.h} alt={g.title || 'GIF'} loading="lazy" decoding="async" />
              </picture>
            </button>
          ))}
      </div>
      <p className="lc-gif-credit">
        Fra{' '}
        <a href="https://giphy.com" target="_blank" rel="noreferrer">
          GIPHY
        </a>
      </p>
    </div>
  )
}

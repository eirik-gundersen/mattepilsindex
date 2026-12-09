// Et bilde som motivasjon når noen har svart feil tre ganger på rad (lib/motivation.ts). Et kort over siden, ikke
// fullskjerm, som lukkes med krysset eller Esc. Kommer høyst én gang i timen per nettleser (ui:motivasjon-vist).
import { useEffect, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { shouldShow, type AnswerEvent } from '../lib/motivation'
import { store } from '../lib/store'

export function Motivation() {
  const hydrated = useHydrated()
  const events = store.useRows<AnswerEvent>('events')
  const since = useRef(Date.now())
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!hydrated || open) return
    const now = Date.now()
    if (!shouldShow(events, { now, since: since.current, lastShown: store.get<number>('ui:motivasjon-vist', 0) })) return
    store.set('ui:motivasjon-vist', now)
    setOpen(true)
  }, [events, hydrated, open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.isComposing) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null
  return (
    <div className="hope" role="dialog" aria-labelledby="hope-title">
      <div className="hope-head">
        <span id="hope-title" className="hope-title">
          Tre feil på rad
        </span>
        <button type="button" className="hope-close" onClick={() => setOpen(false)} aria-label="Lukk" title="Lukk (Esc)">
          ×
        </button>
      </div>
      <img src="/tdt4160/ikke-gi-opp.webp" width={960} height={545} alt="Ikke gi opp håpet, Allah er der for deg" />
    </div>
  )
}

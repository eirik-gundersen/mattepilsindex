import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

/** Samme iframe blir stående i DOM-en mens rammen vokser og krymper. */
export function CinemaPlayer({ children }: { children: ReactNode }) {
  const [cinema, setCinema] = useState(false)
  const slot = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const before = useRef<DOMRect | null>(null)
  const animation = useRef<Animation | null>(null)

  function change(next: boolean) {
    before.current = stage.current?.getBoundingClientRect() ?? null
    animation.current?.cancel()
    setCinema(next)
    if (!next) toggle.current?.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    const element = stage.current
    if (!element) return
    const overflow = document.body.style.overflow
    const siblings: { element: HTMLElement; inert: boolean }[] = []
    if (cinema) {
      document.body.style.overflow = 'hidden'
      // Bare spilleren og lukkeknappene skal kunne få fokus i kinomodus.
      let branch: HTMLElement | null = slot.current
      while (branch && branch !== document.body) {
        for (const sibling of branch.parentElement?.children ?? []) {
          if (sibling !== branch && sibling instanceof HTMLElement) {
            siblings.push({ element: sibling, inert: sibling.inert })
            sibling.inert = true
          }
        }
        branch = branch.parentElement
      }
    }
    const from = before.current
    const to = element.getBoundingClientRect()
    before.current = null
    if (from && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frame = (r: DOMRect) => ({ position: 'fixed', zIndex: '31', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, right: 'auto', bottom: 'auto' })
      animation.current = element.animate([frame(from), frame(to)], {
        duration: 360,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      })
    }
    const escape = (event: KeyboardEvent) => {
      if (cinema && event.key === 'Escape') {
        event.preventDefault()
        change(false)
      }
    }
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('keydown', escape)
      document.body.style.overflow = overflow
      for (const sibling of siblings) sibling.element.inert = sibling.inert
      animation.current?.cancel()
    }
  }, [cinema])

  return (
    <div ref={slot} className="cinema-slot">
      <button className={`cinema-backdrop${cinema ? ' is-open' : ''}`} type="button" aria-label="Avslutt kinomodus" tabIndex={-1} disabled={!cinema} onClick={() => change(false)} />
      <div ref={stage} className={`cinema-stage${cinema ? ' is-cinema' : ''}`} role={cinema ? 'dialog' : undefined} aria-modal={cinema || undefined} aria-label={cinema ? 'Videospiller i kinomodus' : undefined}>
        <div className="cinema-toolbar">
          <button ref={toggle} type="button" className="btn btn-sm" aria-pressed={cinema} onClick={() => change(!cinema)}>
            <Icon name={cinema ? 'shrink' : 'expand'} />
            {cinema ? 'Liten visning' : 'Kinomodus'}
          </button>
        </div>
        <div className="player">{children}</div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

/** Spilleren vokser i sideflyten. Samme iframe blir stående under overgangen. */
export function CinemaPlayer({ children }: { children: ReactNode }) {
  const [cinema, setCinema] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!cinema) return
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCinema(false)
        toggle.current?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [cinema])

  return (
    <div className={`cinema-stage${cinema ? ' is-cinema' : ''}`}>
      <div className="player">{children}</div>
      <div className="cinema-toolbar">
        <button ref={toggle} type="button" className="btn btn-sm" aria-pressed={cinema} onClick={() => setCinema(!cinema)}>
          <Icon name={cinema ? 'shrink' : 'expand'} />
          {cinema ? 'Liten visning' : 'Kinomodus'}
        </button>
      </div>
    </div>
  )
}

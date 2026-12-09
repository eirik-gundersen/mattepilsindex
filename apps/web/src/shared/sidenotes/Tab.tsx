// Notatknappen i hjørnet. Trykk åpner panelet, dra flytter den, og høyreklikk gir en meny for å skjule den eller flytte
// den tilbake. Plassen og om den er skjult ligger i ui:notat-knapp (TabState i notes.ts). Skjult vises den igjen med
// <ShowNotesTab> i bunnteksten og på notatsidene, og tasten åpner notatene uansett.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { SideNotesApi } from './notes'

/** Så langt man må dra før det regnes som å flytte knappen og ikke som et trykk. */
const SLOP = 6

type Pos = { right: number; bottom: number }
type Drag = Pos & { id: number; x: number; y: number; moved: boolean }

const viewport = () => ({ w: document.documentElement.clientWidth, h: document.documentElement.clientHeight })

/** Holder hele knappen innenfor vinduet. */
function clamp(p: Pos, el: HTMLElement | null): Pos {
  const { w, h } = viewport()
  const width = el?.offsetWidth ?? 120
  const height = el?.offsetHeight ?? 44
  return {
    right: Math.round(Math.min(Math.max(p.right, 0), Math.max(w - width, 0))),
    bottom: Math.round(Math.min(Math.max(p.bottom, 0), Math.max(h - height, 0))),
  }
}

type Props = {
  api: SideNotesApi
  tabRef: RefObject<HTMLButtonElement | null>
  /** Tasten som åpner notatene, vist i menyen. */
  shortcut: string
  title: string
  onOpen: () => void
  onPointerEnter: () => void
  children: ReactNode
}

export function NotesTab({ api, tabRef, shortcut, title, onOpen, onPointerEnter, children }: Props) {
  const [state, setState] = api.useTab()
  const own = useRef<HTMLButtonElement | null>(null)
  const drag = useRef<Drag | null>(null)
  const dragged = useRef(false)
  const [live, setLive] = useState<Pos | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const saved = state.right !== undefined && state.bottom !== undefined ? { right: state.right, bottom: state.bottom } : null
  const moved = saved !== null

  // En flyttet knapp holdes innenfor vinduet når det blir mindre.
  const [, redraw] = useState(0)
  useEffect(() => {
    if (!moved) return
    const onResize = () => redraw((n) => n + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [moved])

  if (state.hidden) return null
  const pos = live ?? (saved && clamp(saved, own.current))

  function end() {
    drag.current = null
    setLive(null)
  }

  return (
    <>
      <button
        ref={(el) => {
          own.current = el
          tabRef.current = el
        }}
        type="button"
        className={`sn sn-tab${live ? ' is-dragging' : ''}`}
        style={pos ? { right: pos.right, bottom: pos.bottom } : undefined}
        aria-expanded={false}
        title={`${title}. Dra for å flytte, høyreklikk for å skjule.`}
        onPointerEnter={onPointerEnter}
        onPointerDown={(e) => {
          dragged.current = false
          if (e.button !== 0) return
          const r = e.currentTarget.getBoundingClientRect()
          const { w, h } = viewport()
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, right: w - r.right, bottom: h - r.bottom, moved: false }
          // Følg pekeren også når den raskt kommer utenfor knappen.
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || d.id !== e.pointerId) return
          const dx = e.clientX - d.x
          const dy = e.clientY - d.y
          if (!d.moved) {
            if (Math.hypot(dx, dy) < SLOP) return
            d.moved = true
            setMenu(null)
          }
          setLive(clamp({ right: d.right - dx, bottom: d.bottom - dy }, e.currentTarget))
        }}
        onPointerUp={(e) => {
          const d = drag.current
          if (!d?.moved) return end()
          dragged.current = true
          const p = clamp({ right: d.right - (e.clientX - d.x), bottom: d.bottom - (e.clientY - d.y) }, e.currentTarget)
          setState((s) => ({ ...s, ...p }))
          end()
        }}
        onPointerCancel={end}
        onClick={() => {
          // Klikket som kommer etter at knappen er dratt, åpner ikke panelet.
          if (dragged.current) dragged.current = false
          else onOpen()
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          end()
          const r = e.currentTarget.getBoundingClientRect()
          // Fra tastaturet (Shift + F10 eller menytasten) er det ingen musepeker.
          setMenu(e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top })
        }}
      >
        {children}
      </button>
      {menu && (
        <TabMenu
          at={menu}
          moved={moved}
          shortcut={shortcut}
          onHide={() => setState((s) => ({ ...s, hidden: true }))}
          onReset={() => setState(({ hidden }) => (hidden ? { hidden } : {}))}
          onClose={(refocus) => {
            setMenu(null)
            if (refocus) own.current?.focus({ preventScroll: true })
          }}
        />
      )}
    </>
  )
}

type MenuProps = {
  at: { x: number; y: number }
  moved: boolean
  shortcut: string
  onHide: () => void
  onReset: () => void
  onClose: (refocus: boolean) => void
}

function TabMenu({ at, moved, shortcut, onHide, onReset, onClose }: MenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  // onClose er en ny funksjon for hver opptegning; effekten under skal bare kjøre når menyen åpnes.
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const onClose = (refocus: boolean) => close.current(refocus)
    ref.current?.querySelector('button')?.focus({ preventScroll: true })
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose(true)
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const items = [...(ref.current?.querySelectorAll('button') ?? [])]
        const i = items.indexOf(document.activeElement as HTMLButtonElement)
        items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus()
      }
    }
    const onAway = () => onClose(false)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onAway)
    window.addEventListener('blur', onAway)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onAway)
      window.removeEventListener('blur', onAway)
    }
  }, [])

  // Menyen åpner seg mot midten av vinduet, så den ikke havner utenfor.
  const { w, h } = viewport()
  const style = {
    ...(at.x > w / 2 ? { right: Math.max(w - at.x, 8) } : { left: Math.max(at.x, 8) }),
    ...(at.y > h / 2 ? { bottom: Math.max(h - at.y + 4, 8) } : { top: Math.max(at.y + 4, 8) }),
  }

  return (
    <div ref={ref} className="sn sn-menu" role="menu" aria-label="Notatknappen" style={style}>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onHide()
          onClose(false)
        }}
      >
        <span>Skjul notatknappen</span>
        <span className="sn-menu-hint">
          Vis den igjen fra bunnteksten eller Notater. {shortcut.toUpperCase()} åpner notatene.
        </span>
      </button>
      {moved && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onReset()
            onClose(true)
          }}
        >
          Flytt tilbake til hjørnet
        </button>
      )}
    </div>
  )
}

/**
 * «Vis notatknappen» når den er skjult. `footer` ser ut som de andre knappene i bunnteksten (.fb-btn), `item` er det
 * samme i et listepunkt, og `page` er en linje på notatsidene.
 */
export function ShowNotesTab({ api, as = 'footer' }: { api: SideNotesApi; as?: 'footer' | 'item' | 'page' }) {
  const [state, setState] = api.useTab()
  if (!state.hidden) return null
  const show = () => setState(({ right, bottom }) => ({ right, bottom }))
  if (as === 'page')
    return (
      <p className="sn sn-restore">
        Notatknappen er skjult.{' '}
        <button type="button" className="sn-text" onClick={show}>
          Vis den igjen
        </button>
      </p>
    )
  const button = (
    <div className="fb">
      <button type="button" className="fb-btn" onClick={show}>
        Vis notatknappen
      </button>
    </div>
  )
  return as === 'item' ? <li>{button}</li> : button
}

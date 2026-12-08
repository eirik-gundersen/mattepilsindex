// Videospilleren med håndtak på begge sider: dra for å velge bredden selv. Spilleren holder seg midt på siden og
// vokser ut i margene, men aldri inn under chatten eller utenfor vinduet. Underveis fester den seg til «Normal»,
// «Passer skjermen» (hele videoen synlig i høyden) og «Full bredde». Dobbeltklikk på et håndtak gir normal størrelse.
// Bredden lagres i piksler som ui:video-bredde (0 = normal), siden den hører til skjermen og ikke til innholdet.
import { useRef, useState, type ReactNode } from 'react'
import { useHydrated } from '#/shared/state/store'
import { store } from '../lib/store'

const MIN = 320
const SNAP = 16
const STEP = 32

type Bounds = { base: number; min: number; max: number; fit: number; snaps: { w: number; label: string }[] }

export function ResizablePlayer({ children }: { children: ReactNode }) {
  const hydrated = useHydrated()
  const [stored, setStored] = store.useStored<number>('ui:video-bredde', 0)
  const want = hydrated && stored > 0 ? stored : 0
  const [drag, setDrag] = useState<{ w: number; label?: string } | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const start = useRef({ x: 0, w: 0, dir: 1, last: 0, bounds: null as Bounds | null })

  /** Plassen spilleren kan bruke nå: fra den vanlige bredden og ut til kanten av vinduet (eller chatten). */
  const bounds = (): Bounds | null => {
    const el = stage.current
    const parent = el?.parentElement
    if (!el || !parent) return null
    const ps = getComputedStyle(parent)
    const base = parent.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight)
    const bs = getComputedStyle(document.body)
    const free = document.documentElement.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight) - 48
    const max = Math.max(base, free)
    const min = Math.min(base, MIN)
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 56
    const fit = ((window.innerHeight - bar - 40) * 16) / 9
    const snaps = [{ w: base, label: 'Normal' }]
    if (max - base > 40) snaps.push({ w: max, label: 'Full bredde' })
    if (fit > min && fit < max && snaps.every((s) => Math.abs(s.w - fit) > 40)) snaps.push({ w: fit, label: 'Passer skjermen' })
    return { base, min, max, fit: Math.max(base, Math.min(max, fit)), snaps }
  }

  const fitTo = (w: number, b: Bounds) => {
    const c = Math.max(b.min, Math.min(b.max, w))
    const s = b.snaps.find((p) => Math.abs(p.w - c) <= SNAP)
    return s ? { w: s.w, label: s.label } : { w: c }
  }

  const save = (w: number, b: Bounds) => setStored(Math.abs(w - b.base) <= 1 ? 0 : Math.round(w))

  const onPointerDown = (dir: 1 | -1) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const b = bounds()
    if (!b || !stage.current) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const w = stage.current.getBoundingClientRect().width
    start.current = { x: e.clientX, w, dir, last: w, bounds: b }
    setDrag({ w: start.current.w })
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const { x, w, dir, bounds: b } = start.current
    if (!b) return
    // Spilleren vokser like mye på begge sider, så kanten du drar i følger musa.
    const next = fitTo(w + 2 * dir * (e.clientX - x), b)
    start.current.last = next.w
    setDrag(next)
  }
  const onPointerUp = () => {
    const { bounds: b, last } = start.current
    if (!b) return
    save(last, b)
    start.current.bounds = null
    setDrag(null)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const b = bounds()
    if (!b || !stage.current) return
    const now = stage.current.getBoundingClientRect().width
    const step = e.shiftKey ? STEP * 4 : STEP
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowUp' ? now + step
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? now - step
      : e.key === 'Home' ? b.min
      : e.key === 'End' ? b.max
      : e.key === 'Enter' ? b.base
      : undefined
    if (next === undefined) return
    e.preventDefault()
    save(Math.max(b.min, Math.min(b.max, next)), b)
  }

  const cinema = () => {
    const b = bounds()
    if (!b) return
    save(b.fit, b)
    // Rull så hele spilleren er synlig rett under menylinja.
    setTimeout(() => stage.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 340)
  }

  const live = drag?.w ?? want
  const grip = (dir: 1 | -1) => (
    <div
      className={`vp-grip vp-grip-${dir === 1 ? 'r' : 'l'}`}
      role="separator"
      aria-orientation="vertical"
      aria-label="Bredden på videoen"
      aria-valuetext={want ? `${want} piksler` : 'Normal'}
      tabIndex={0}
      title="Dra for å endre størrelsen. Dobbeltklikk for normal."
      onPointerDown={onPointerDown(dir)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => setStored(0)}
      onKeyDown={onKeyDown}
    >
      <i />
    </div>
  )

  return (
    <>
      <div
        ref={stage}
        className={`vp-stage${drag ? ' is-dragging' : ''}`}
        style={live ? ({ '--vp-want': `${live}px` } as React.CSSProperties) : undefined}
      >
        {grip(-1)}
        {children}
        {grip(1)}
        {drag && (
          <span className="vp-size" aria-hidden="true">
            {Math.round(drag.w)} × {Math.round((drag.w * 9) / 16)}
            {drag.label && <b>{drag.label}</b>}
          </span>
        )}
      </div>
      <div className="vp-tools">
        {want ? (
          <button type="button" className="vp-tool" onClick={() => setStored(0)}>
            Normal størrelse
          </button>
        ) : (
          <>
            <span className="vp-hint">Dra i kantene for å velge størrelse</span>
            <button type="button" className="vp-tool" onClick={cinema}>
              Kinomodus
            </button>
          </>
        )}
      </div>
    </>
  )
}

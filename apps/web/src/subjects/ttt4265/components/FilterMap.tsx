// Fremgangen som filter: hvert tema er en spektrallinje, og det man kan glir inn i passbåndet. Se lib/filterMap.ts.
// Bevegelsen starter der figuren sto sist, så temaet man nettopp vurderte flytter seg når man kommer tilbake.
import { Link } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { topics } from '../data/topics'
import { filterState, gain, type FilterState } from '../lib/filterMap'
import { levelSlug, useTopicLevels } from '../lib/levels'
import { levelText } from './Level'

const ids = topics.map((t) => t.id)
const SLOT = 32
const PAD = 22
const W = ids.length * SLOT + 2 * PAD
const R = 13

type Frame = { fc: number; n: number; x: number[] }
const frameOf = (s: FilterState): Frame => ({ fc: s.fc, n: s.n, x: ids.map((id) => s.slot[id]) })
const START = frameOf(filterState(ids, {}))

// Der figuren sto sist på denne fanen. Deles av alle visningene.
let last = START

const ease = (t: number) => 1 - (1 - t) ** 3
const mix = (a: number, b: number, t: number) => a + (b - a) * t

function useFrame(target: FilterState): Frame {
  const hydrated = useHydrated()
  const [frame, setFrame] = useState(START)
  const current = useRef(START)
  const key = `${target.fc}|${target.n}|${ids.map((id) => target.slot[id]).join()}`

  useEffect(() => {
    if (!hydrated) return
    const to = frameOf(target)
    const from = current.current === START ? last : current.current
    const show = (f: Frame) => {
      current.current = last = f
      setFrame(f)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show(to)
    const t0 = performance.now()
    let id = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - t0) / 900))
      const k = ease(t)
      show(t === 1 ? to : { fc: mix(from.fc, to.fc, k), n: mix(from.n, to.n, k), x: to.x.map((v, i) => mix(from.x[i], v, k)) })
      if (t < 1) id = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(id)
    // key dekker alt i target.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hydrated])

  return frame
}

/** `current` fremhever ett tema og gir den lave varianten uten tall og tekst. */
export function FilterMap({ current }: { current?: string }) {
  const levels = useTopicLevels()
  const target = useMemo(() => filterState(ids, levels), [levels])
  const { fc, n, x } = useFrame(target)
  const small = current !== undefined

  const base = small ? 62 : 214
  const top = small ? 16 : 34
  const px = (f: number) => PAD + f * SLOT
  const py = (g: number) => base - g * (base - top)
  const at = (f: number) => py(gain(f, fc, n))

  const end = ids.length
  const curve = Array.from({ length: 161 }, (_, i) => {
    const f = (end * i) / 160
    return `${px(f).toFixed(1)} ${at(f).toFixed(1)}`
  }).join('L')
  const knee = Math.min(fc, end)

  return (
    <figure className={`fmap${small ? ' fmap-small' : ''}`}>
      <svg viewBox={`0 0 ${W} ${small ? 80 : 258}`} role="group" aria-label={`${target.known} av ${ids.length} temaer i passbåndet`}>
        <path className="fmap-pass" d={`M${px(0)} ${base}L${curve}L${px(end)} ${base}Z`} />
        <path className="fmap-axis" d={`M${px(0)} ${top - 12}V${base}H${W - 4}`} />
        {!small && fc > 0.4 && fc < end && (
          <g className="fmap-knee">
            <path d={`M${px(knee)} ${top - 12}V${base}`} />
            <text x={px(knee) + 8} y={top - 14}>
              f<tspan dy="4" fontSize="11">c</tspan>
            </text>
          </g>
        )}
        {!small && (
          <>
            <text className="fmap-label" x={px(0)} y={base + 34}>Passbånd</text>
            {fc < end && <text className="fmap-label" x={px(end)} y={base + 34} textAnchor="end">Sperrebånd</text>}
          </>
        )}
        <path className="fmap-curve" d={`M${curve}`} />
        {topics.map((t, i) => {
          const f = x[i] + 0.5
          const cx = px(f)
          const cy = at(f)
          const on = t.id === current
          const r = small ? (on ? 9 : 5) : R
          const body = (
            <>
              <path className="fmap-stem" d={`M${cx} ${base}V${cy}`} />
              <circle cx={cx} cy={cy} r={r} />
              {(!small || on) && (
                <text x={cx} y={cy} dominantBaseline="central" textAnchor="middle" fontSize={small ? 10 : 14}>
                  {t.id}
                </text>
              )}
            </>
          )
          const cls = `fmap-dot lvl-${levelSlug(levels[t.id])}${on ? ' on' : ''}`
          if (small) return <g key={t.id} className={cls}>{body}</g>
          return (
            <Link key={t.id} to="/ttt4265/tema/$id" params={{ id: t.id }} className={cls} aria-label={`${t.id}. ${t.title.replace(/\$/g, '')}: ${levelText(levels[t.id])}`}>
              <title>{`${t.title.replace(/\$/g, '')} · ${levelText(levels[t.id])}`}</title>
              {body}
            </Link>
          )
        })}
      </svg>
    </figure>
  )
}

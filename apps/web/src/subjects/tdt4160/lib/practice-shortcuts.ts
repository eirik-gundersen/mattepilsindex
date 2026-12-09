// Tastene i øvingen: Z, X og C (eller 1–3) vurderer (kan ikke, usikker, kan), N eller → gir neste, ← forrige der det
// finnes (flashkortene), og F eller mellomrom viser eller skjuler fasiten. Z, X og C ligger ved siden av hverandre under venstre hånd. Brukes av oppgavene, kontrollspørsmålene og flashkortene. Hintet under er PracticeKeys.tsx.
import { useEffect } from 'react'
import type { Level } from './store'

const ratings: Partial<Record<string, Level>> = { z: 0, x: 1, c: 2, '1': 0, '2': 1, '3': 2 }

export type PracticeAction = { type: 'rate'; level: Level } | { type: 'next' } | { type: 'prev' } | { type: 'toggle' }

/** Hva en tast betyr i øvingen, eller undefined hvis tasten skal gjøre det den ellers gjør (f.eks. i et tekstfelt). */
export function practiceAction(event: KeyboardEvent): PracticeAction | undefined {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return undefined
  const target = event.target
  if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], dialog, [role="dialog"]'))) return undefined

  const key = event.key.toLowerCase()
  const level = ratings[key]
  if (level !== undefined) return { type: 'rate', level }
  if (key === 'n' || key === 'arrowright') return { type: 'next' }
  if (key === 'arrowleft') return { type: 'prev' }
  if (key === 'f' || (key === ' ' && !(target instanceof Element && target.closest('button, a, summary, [role="button"]')))) return { type: 'toggle' }
  return undefined
}

/** Gjør det tasten betyr. true hvis den ble brukt. Uten `onPrev` gjør ← det den ellers gjør. */
export function runPracticeKey(event: KeyboardEvent, onNext: () => void, toggleAnswer: () => void, rate: (level: Level) => void, onPrev?: () => void) {
  const action = practiceAction(event)
  if (!action || (action.type === 'prev' && !onPrev)) return false
  event.preventDefault()
  if (action.type === 'rate') rate(action.level)
  else if (action.type === 'next') onNext()
  else if (action.type === 'prev') onPrev?.()
  else toggleAnswer()
  return true
}

/** Tastene for hele siden. Uten `onNext` er de av (f.eks. før siden er klar). */
export function usePracticeShortcuts(onNext: (() => void) | undefined, toggleAnswer: () => void, rate: (level: Level) => void, onPrev?: () => void) {
  useEffect(() => {
    if (!onNext) return
    const onKey = (event: KeyboardEvent) => runPracticeKey(event, onNext, toggleAnswer, rate, onPrev)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onNext, toggleAnswer, rate, onPrev])
}

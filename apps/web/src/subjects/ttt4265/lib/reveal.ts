// Et sitat kan stå i et svar som er skjult. Før det letes opp, bes siden om å vise det.
import { useEffect, useRef } from 'react'

const listeners = new Set<(section: string | undefined) => void>()

/** `section` er id-en til delen sitatet står i, f.eks. «svar-arbeidspunkt». */
export const reveal = (section: string | undefined) => listeners.forEach((l) => l(section))

export function useReveal(fn: (section: string | undefined) => void) {
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  useEffect(() => {
    const l = (s: string | undefined) => ref.current(s)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])
}

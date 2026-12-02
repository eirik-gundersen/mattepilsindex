import { useEffect } from 'react'
import type { Level } from './store'

const ratings: Partial<Record<string, Level>> = { '1': 0, '2': 1, '3': 2 }

export function usePracticeShortcuts(onNext: (() => void) | undefined, toggleAnswer: () => void, rate: (level: Level) => void) {
  useEffect(() => {
    if (!onNext) return
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], dialog, [role="dialog"]'))) return

      const key = event.key.toLowerCase()
      const level = ratings[key]
      if (level !== undefined) {
        event.preventDefault()
        rate(level)
      } else if (key === 'n' || key === 'arrowright') {
        event.preventDefault()
        onNext()
      } else if (key === 'f' || (key === ' ' && !(target instanceof Element && target.closest('button, a, summary, [role="button"]')))) {
        event.preventDefault()
        toggleAnswer()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onNext, toggleAnswer, rate])
}

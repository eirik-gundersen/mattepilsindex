// Felles oppførsel for knappene i bunnteksten som åpner et panel (som FeedbackButton): fokus inn ved åpning,
// Escape lukker, og fokus tilbake til knappen.
import { useEffect, useRef, useState } from 'react'

export function usePanel<T extends HTMLElement>(onClose?: () => void) {
  const [open, setOpen] = useState(false)
  const first = useRef<T>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) first.current?.focus()
  }, [open])

  const close = () => {
    setOpen(false)
    onClose?.()
    toggle.current?.focus()
  }

  return {
    open,
    first,
    toggle,
    close,
    onToggle: () => (open ? close() : setOpen(true)),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape' && open) close()
    },
  }
}

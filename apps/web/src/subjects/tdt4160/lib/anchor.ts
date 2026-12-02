import { useLocation } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

/** Ruteren fanger lenker mellom sider, hashchange fanger lokale ankerlenker. */
export function usePageAnchor() {
  const routeHash = useLocation({ select: (location) => location.hash })
  const [anchor, setAnchor] = useState('')

  useEffect(() => {
    const read = () => setAnchor(window.location.hash.slice(1))
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [routeHash])

  return anchor
}

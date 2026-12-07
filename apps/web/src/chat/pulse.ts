// Puls rundt hele skjermen når noen tagger deg i live chat. Stilen ligger i chat.css (.lc-pulse).
// Er fanen skjult, venter pulsen til den blir synlig igjen, så man faktisk ser den.

let waiting = false

export function pulseScreen() {
  if (typeof document === 'undefined') return
  if (document.hidden) {
    if (waiting) return
    waiting = true
    const show = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', show)
      waiting = false
      start()
    }
    document.addEventListener('visibilitychange', show)
    return
  }
  start()
}

function start() {
  document.querySelector('.lc-pulse')?.remove()
  const el = document.createElement('div')
  el.className = 'lc-pulse'
  el.setAttribute('aria-hidden', 'true')
  document.body.appendChild(el)
  const remove = () => el.remove()
  el.addEventListener('animationend', remove)
  // Om animasjonen aldri starter (f.eks. uten CSS), forsvinner den likevel.
  setTimeout(remove, 8000)
}

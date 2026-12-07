// Én knapp som åpner Claude eller ChatGPT i en ny fane med en ferdig bestilling om én oppgave.
// Første gang velger man chatbot i en liten meny. Etterpå åpner knappen den valgte direkte, og høyreklikk
// (eller langt trykk) åpner menyen igjen. Valget ligger i lageret som ui:ki.
// Chatboten leser siden som markdown (src/shared/context), så bestillingen trenger bare lenken og spørsmålet.
import { useEffect, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { store } from '../lib/store'

const site = 'https://tdt4160.mattepils.no'
const MAX = 1500

/** «Les <side>.md og jeg trenger hjelp med <hva>: <tekst>». Teksten kortes ned så lenken ikke blir for lang. */
export function askPrompt(path: string, what: string, text: string) {
  const t = text.trim().replace(/\n{3,}/g, '\n\n')
  const body = t.length > MAX ? `${t.slice(0, MAX)} …` : t
  return `Les ${site}${path}.md og jeg trenger hjelp med ${what}:\n\n${body}`
}

const bots = {
  claude: { name: 'Claude', url: (q: string) => `https://claude.ai/new?q=${encodeURIComponent(q)}` },
  chatgpt: { name: 'ChatGPT', url: (q: string) => `https://chatgpt.com/?q=${encodeURIComponent(q)}` },
}
type Bot = keyof typeof bots | ''

export function AskAI({ prompt, label }: { prompt: string; label: string }) {
  const hydrated = useHydrated()
  const [stored, setBot] = store.useStored<Bot>('ui:ki', '')
  const bot = hydrated && stored in bots ? (stored as keyof typeof bots) : ''
  const [menu, setMenu] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!menu) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [menu])

  const openMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    setMenu(true)
  }

  return (
    <span className="ask-ai" ref={ref}>
      {bot ? (
        <a
          className="btn btn-sm"
          href={bots[bot].url(prompt)}
          target="_blank"
          rel="noopener noreferrer"
          onContextMenu={openMenu}
          title={`Spør ${bots[bot].name} om ${label}. Høyreklikk for å bytte chatbot.`}
        >
          Spør {bots[bot].name}
        </a>
      ) : (
        <button type="button" className="btn btn-sm" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} onContextMenu={openMenu}>
          Spør KI
        </button>
      )}
      {menu && (
        <span className="ask-ai-menu" role="menu">
          {(Object.keys(bots) as (keyof typeof bots)[]).map((k) => (
            <a
              key={k}
              role="menuitem"
              className={k === bot ? 'on' : undefined}
              href={bots[k].url(prompt)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setBot(k)
                setMenu(false)
              }}
            >
              {bots[k].name}
            </a>
          ))}
          <span className="ask-ai-hint">Du kan bytte senere ved å høyreklikke på knappen.</span>
        </span>
      )}
    </span>
  )
}

// Én knapp som åpner Claude eller ChatGPT i en ny fane med en ferdig bestilling om én oppgave, eller bare kopierer den.
// Første gang velger man i en liten meny. Etterpå gjør knappen det man valgte direkte, og høyreklikk (eller langt
// trykk) åpner menyen igjen. Valget ligger i lageret som ui:ki.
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
type BotId = keyof typeof bots
type Choice = BotId | 'kopier'
const isChoice = (v: string): v is Choice => v === 'kopier' || v in bots

export function AskAI({ prompt, label }: { prompt: string; label: string }) {
  const hydrated = useHydrated()
  const [stored, setChoice] = store.useStored<Choice | ''>('ui:ki', '')
  const choice = hydrated && isChoice(stored) ? stored : ''
  const [menu, setMenu] = useState(false)
  const [copied, setCopied] = useState(false)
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
  const copy = () => {
    navigator.clipboard?.writeText(prompt).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }
  const hint = 'Høyreklikk for å bytte.'

  return (
    <span className="ask-ai" ref={ref}>
      {choice === 'kopier' ? (
        <button type="button" className="ask-ai-btn" onClick={copy} onContextMenu={openMenu} title={`Kopier bestillingen om ${label}. ${hint}`}>
          {copied ? 'Kopiert ✓' : 'Kopier prompt'}
        </button>
      ) : choice ? (
        <a
          className="ask-ai-btn"
          href={bots[choice].url(prompt)}
          target="_blank"
          rel="noopener noreferrer"
          onContextMenu={openMenu}
          title={`Spør ${bots[choice].name} om ${label}. ${hint}`}
        >
          Spør {bots[choice].name} <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <button type="button" className="ask-ai-btn" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} onContextMenu={openMenu}>
          Spør KI
        </button>
      )}
      {menu && (
        <span className="ask-ai-menu" role="menu">
          {(Object.keys(bots) as BotId[]).map((k) => (
            <a
              key={k}
              role="menuitem"
              className={k === choice ? 'on' : undefined}
              href={bots[k].url(prompt)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setChoice(k)
                setMenu(false)
              }}
            >
              {bots[k].name}
            </a>
          ))}
          <button
            type="button"
            role="menuitem"
            className={choice === 'kopier' ? 'on' : undefined}
            onClick={() => {
              setChoice('kopier')
              setMenu(false)
              copy()
            }}
          >
            Bare kopier prompten
          </button>
          <span className="ask-ai-hint">Du kan bytte senere ved å høyreklikke på knappen.</span>
        </span>
      )}
    </span>
  )
}

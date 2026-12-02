// Live chat til venstre på siden: alle som er inne på faget, med tilfeldige navn som «Søvnig Kapybara».
// Kan minimeres til en fane nederst til venstre. På brede skjermer flytter den innholdet til siden (chat.css).
// Fagene tar den med i layouten sin og gir den lageret sitt: `chat-id` (hvem du er) og `ui:chat` (åpen eller lukket).
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useHydrated, type Store } from '#/shared/state/store'
import { appSubjects } from '#/subjects'
import { MAX_LENGTH, nameFromSeed, nameHue, newSeed, type ChatMessage, type ServerEvent } from './rules'

type Status = 'kobler' | 'tilkoblet' | 'frakoblet'

/** Åpen som standard på skjermer der det er plass ved siden av innholdet. */
const WIDE = '(min-width: 1100px)'

const errors: Record<Extract<ServerEvent, { type: 'error' }>['reason'], string> = {
  limit: 'Rolig nå, vent litt før du sender mer.',
  invalid: 'Meldingen kunne ikke sendes.',
  duplicate: 'Du sendte akkurat det samme.',
}

const time = (at: number) => new Date(at).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })

export function LiveChat({ store, title = 'Live chat' }: { store: Store; title?: string }) {
  const hydrated = useHydrated()
  const [seed, setSeed] = store.useStored<string>('chat-id', '')
  const [stored, setOpen] = store.useStored<boolean | null>('ui:chat', null)
  const [wide, setWide] = useState(false)
  const open = hydrated && (stored ?? wide)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [online, setOnline] = useState(0)
  const [status, setStatus] = useState<Status>('kobler')
  const [unread, setUnread] = useState(0)
  const [notice, setNotice] = useState('')
  const [draft, setDraft] = useState('')
  const ws = useRef<WebSocket | null>(null)
  const openRef = useRef(open)
  openRef.current = open
  const log = useRef<HTMLOListElement>(null)
  const stick = useRef(true)

  // Hvem du er: en tilfeldig id som huskes. Navnet regnes ut fra den på serveren.
  useEffect(() => {
    if (hydrated && !seed) setSeed(newSeed())
  }, [hydrated, seed, setSeed])

  useEffect(() => {
    const mq = matchMedia(WIDE)
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // Innholdet flytter seg til siden når chatten er åpen på brede skjermer.
  useEffect(() => {
    const root = document.documentElement
    if (open) root.dataset.chat = 'open'
    else delete root.dataset.chat
    return () => {
      delete root.dataset.chat
    }
  }, [open])

  // Tilkoblingen, med ny tilkobling og økende ventetid hvis den faller ut.
  useEffect(() => {
    if (!seed) return
    let closed = false
    let retry = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let ping: ReturnType<typeof setInterval> | undefined

    const connect = () => {
      setStatus('kobler')
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      // På fagets subdomene er stien /chat. Uten subdomene (workers.dev) ligger faget under /<fag>.
      const sub = location.hostname.split('.')[0]
      const first = location.pathname.split('/')[1]
      const prefix = !appSubjects.includes(sub) && appSubjects.includes(first) ? `/${first}` : ''
      const socket = new WebSocket(`${proto}://${location.host}${prefix}/chat?id=${seed}`)
      ws.current = socket
      socket.onopen = () => {
        retry = 0
        setStatus('tilkoblet')
        ping = setInterval(() => socket.readyState === WebSocket.OPEN && socket.send('ping'), 30_000)
      }
      socket.onmessage = (e) => {
        if (e.data === 'pong') return
        let ev: ServerEvent
        try {
          ev = JSON.parse(e.data)
        } catch {
          return
        }
        if (ev.type === 'hello') {
          setMessages(ev.messages)
          setOnline(ev.online)
        } else if (ev.type === 'msg') {
          setMessages((m) => [...m.slice(-199), ev.message])
          if (!openRef.current) setUnread((n) => n + 1)
        } else if (ev.type === 'online') setOnline(ev.online)
        else if (ev.type === 'error') setNotice(errors[ev.reason])
      }
      socket.onclose = () => {
        clearInterval(ping)
        if (closed) return
        setStatus('frakoblet')
        timer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** retry++))
      }
    }
    connect()
    return () => {
      closed = true
      clearTimeout(timer)
      clearInterval(ping)
      ws.current?.close()
    }
  }, [seed])

  useEffect(() => {
    if (open) setUnread(0)
  }, [open])

  // Hold lista nederst, med mindre brukeren har scrollet opp for å lese.
  useEffect(() => {
    const el = log.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages, open])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(t)
  }, [notice])

  const me = seed ? nameFromSeed(seed) : ''

  const send = () => {
    const text = draft.trim()
    if (!text || ws.current?.readyState !== WebSocket.OPEN) return
    ws.current.send(JSON.stringify({ type: 'send', text }))
    setDraft('')
    stick.current = true
  }

  if (!hydrated) return null

  if (!open)
    return (
      <button type="button" className="lc-tab" onClick={() => setOpen(true)} aria-label={`Åpne ${title.toLowerCase()}${unread ? `, ${unread} nye meldinger` : ''}`}>
        <span className={`lc-dot ${status}`} aria-hidden="true" />
        {title}
        {online > 0 && <span className="lc-online">{online} på nett</span>}
        {unread > 0 && <span className="lc-badge">{unread > 99 ? '99+' : unread}</span>}
      </button>
    )

  return (
    <aside className="lc" aria-label={title}>
      <div className="lc-head">
        <span className={`lc-dot ${status}`} aria-hidden="true" />
        <h2 className="lc-title">{title}</h2>
        <span className="lc-online">{status === 'tilkoblet' ? `${online} på nett` : status === 'kobler' ? 'Kobler til …' : 'Frakoblet'}</span>
        <button type="button" className="lc-min" onClick={() => setOpen(false)} aria-label="Minimer chatten" title="Minimer">
          _
        </button>
      </div>
      <ol
        className="lc-log"
        ref={log}
        role="log"
        aria-label="Meldinger"
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
      >
        {!messages.length && <li className="lc-empty">Ingen meldinger ennå. Si hei!</li>}
        {messages.map((m) => (
          <li key={m.id} className={`lc-msg ${m.name === me ? 'lc-me' : ''}`}>
            <span className="lc-meta">
              <b className="lc-name" style={{ '--lc-hue': nameHue(m.name) } as CSSProperties}>
                {m.name}
              </b>
              <time className="lc-time" dateTime={new Date(m.at).toISOString()}>
                {time(m.at)}
              </time>
            </span>
            <span className="lc-text">{m.text}</span>
          </li>
        ))}
      </ol>
      <form
        className="lc-form"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <label className="lc-who" htmlFor="lc-input">
          Du er <b style={{ '--lc-hue': nameHue(me) } as CSSProperties}>{me}</b>
        </label>
        <div className="lc-row">
          <input
            id="lc-input"
            className="lc-input"
            value={draft}
            maxLength={MAX_LENGTH}
            placeholder={status === 'tilkoblet' ? 'Skriv en melding …' : 'Venter på tilkobling …'}
            autoComplete="off"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="lc-send" disabled={!draft.trim() || status !== 'tilkoblet'}>
            Send
          </button>
        </div>
        <p className="lc-notice" role="status">
          {notice}
        </p>
      </form>
    </aside>
  )
}

// Live chat til venstre på siden: alle som er inne på et fag (ett rom for alle fag), med tilfeldige navn som «Søvnig Kapybara».
// Meldinger fra andre fag merkes med fagkode.
// Kan minimeres til en fane nederst til venstre. På brede skjermer flytter den innholdet til siden (chat.css).
// Fagene tar den med i layouten sin og gir den lageret sitt: `chat-id` (hvem du er) og `ui:chat` (åpen eller lukket).
import { useNavigate } from '@tanstack/react-router'
import { Component, Fragment, Suspense, useCallback, useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { useHydrated, type Store } from '#/shared/state/store'
import { appSubjects } from '#/subjects'
import { layoutRows } from './layout'
import { BOT_NAME, completeMention, fixMentions, mentionAt, mentionsBot, splitMention, suggestsBot } from './pilsbot'
import { MAX_LENGTH, nameFromSeed, nameHue, newSeed, type ChatMessage, type Person, type ServerEvent } from './rules'
import { readSharedSeed, writeSharedSeed } from './identity'
import { onShareToChat, type SnapshotPage, type SnapshotTools } from './snapshot'
import { Participants } from './Participants'
import { VoiceChannel, VoiceTab } from './VoiceChannel'
import { useVoice } from './useVoice'
import type { VoiceClientEvent, VoiceError } from './voice'

type Status = 'kobler' | 'tilkoblet' | 'frakoblet'

/** Åpen som standard på skjermer der det er plass ved siden av innholdet. */
const WIDE = '(min-width: 1100px)'

const errors: Record<Extract<ServerEvent, { type: 'error' }>['reason'], string> = {
  limit: 'Rolig nå, vent litt før du sender mer.',
  invalid: 'Meldingen kunne ikke sendes.',
  duplicate: 'Du sendte akkurat det samme.',
  'too-big': 'Notatsiden er for stor til å deles. Prøv med færre bilder.',
  'bot-busy': 'Pilsbot svarer noen andre. Ett spørsmål av gangen.',
  'bot-limit': 'Pilsbot gidder ikke mer av deg nå. Vent et par minutter.',
  'bot-empty': 'Pilsbot har drukket opp dagens kvote. Prøv igjen i morgen.',
  'bot-error': 'Pilsbot fikk hjerneteppe. Prøv igjen senere.',
  'voice-off': 'Talekanalen er stengt.',
  'voice-full': 'Talekanalen er full.',
  'voice-limit': 'For mange forsøk. Vent litt før du prøver igjen.',
  'voice-budget': 'Talekanalen er stengt resten av perioden.',
  'voice-error': 'Talekanalen falt ut.',
  'voice-busy': 'Talekanalen er opptatt. Prøv igjen om litt.',
}

const time = (at: number) => new Date(at).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })

/** Hvis visningen ikke kan lastes (f.eks. rett etter en deploy), feiler bare dialogen, ikke hele siden. */
class ViewerBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="lc-empty">
        <p>Kunne ikke vise notatsiden. Siden er trolig oppdatert siden du åpnet den.</p>
        <button type="button" className="lc-send" onClick={() => location.reload()}>
          Last inn på nytt
        </button>
      </div>
    )
  }
}

/** Fanen hopper én gang (ikke hvis brukeren har slått av animasjoner). */
function bounce(el: HTMLElement | null) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  el.animate(
    [
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-10px) scale(1.06)', offset: 0.3 },
      { transform: 'translateY(0) scale(1)', offset: 0.55 },
      { transform: 'translateY(-4px) scale(1.02)', offset: 0.75 },
      { transform: 'translateY(0) scale(1)' },
    ],
    { duration: 750, easing: 'ease-out' },
  )
}

/** En delt notatside som er åpnet. `page` er undefined mens den hentes, og null hvis den ikke finnes lenger. */
type Viewing = { id: number; title: string; name: string; page?: SnapshotPage | null }

/**
 * `below`: CSS-selektor til en header som chatten skal ligge rett under. Når headeren scrolles ut av syne, glir chatten
 * opp til toppen, så det aldri blir et tomt felt over den.
 */
export function LiveChat({ store, title = 'Live chat', snapshots, below }: { store: Store; title?: string; snapshots?: SnapshotTools; below?: string }) {
  const hydrated = useHydrated()
  const [seed, setSeed] = store.useStored<string>('chat-id', '')
  const [stored, setOpen] = store.useStored<boolean | null>('ui:chat', null)
  /** Id-en til den nyeste meldingen man har sett med chatten åpen. Det som er nyere og fra andre, er ulest. */
  const [seen, setSeen] = store.useStored<number | null>('ui:chat-sett', null)
  const [wide, setWide] = useState(false)
  const open = hydrated && (stored ?? wide)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [online, setOnline] = useState(0)
  const [people, setPeople] = useState<Person[]>([])
  const [status, setStatus] = useState<Status>('kobler')
  const [notice, setNotice] = useState('')
  const [draft, setDraft] = useState('')
  const ws = useRef<WebSocket | null>(null)
  const sendVoice = useCallback((event: VoiceClientEvent) => {
    const socket = ws.current
    if (socket?.readyState !== WebSocket.OPEN) return false
    try {
      socket.send(JSON.stringify(event))
      return true
    } catch {
      return false
    }
  }, [])
  const voice = useVoice(sendVoice)
  const { receive, receiveError, disconnect } = voice
  const openRef = useRef(open)
  openRef.current = open
  const tab = useRef<HTMLButtonElement>(null)
  const minimize = useRef<HTMLButtonElement>(null)
  const moveFocus = useRef(false)
  const log = useRef<HTMLOListElement>(null)
  const panel = useRef<HTMLElement>(null)
  const stick = useRef(true)
  const [viewing, setViewing] = useState<Viewing | null>(null)
  const pages = useRef(new Map<number, SnapshotPage | null>())
  const viewingRef = useRef(viewing)
  viewingRef.current = viewing

  // Hvem du er: en tilfeldig id som huskes. Navnet regnes ut fra den på serveren. Id-en deles mellom fagene
  // gjennom en cookie (identity.ts), så man heter det samme overalt.
  useEffect(() => {
    if (!hydrated) return
    const shared = readSharedSeed()
    if (shared && shared !== seed) return setSeed(shared)
    const mine = seed || newSeed()
    if (!seed) setSeed(mine)
    // Skrives hver gang, så cookien ikke går ut så lenge man er innom.
    writeSharedSeed(mine)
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
        if (closed || ws.current !== socket) return
        retry = 0
        setStatus('tilkoblet')
        ping = setInterval(() => socket.readyState === WebSocket.OPEN && socket.send('ping'), 30_000)
      }
      socket.onmessage = (e) => {
        if (closed || ws.current !== socket || e.data === 'pong') return
        let ev: ServerEvent
        try {
          ev = JSON.parse(e.data)
        } catch {
          return
        }
        if (ev.type === 'hello') {
          setMessages(ev.messages)
          setOnline(ev.online)
          setPeople(ev.people ?? [])
        } else if (ev.type === 'msg') {
          setMessages((m) => [...m.slice(-199), ev.message])
          // Ny melding fra noen andre mens chatten er lukket: fanen hopper én gang.
          if (!openRef.current && ev.message.name !== nameFromSeed(seed)) bounce(tab.current)
        } else if (ev.type === 'online') {
          setOnline(ev.online)
          setPeople(ev.people ?? [])
        }
        else if (ev.type === 'snapshot') {
          pages.current.set(ev.id, ev.page)
          if (viewingRef.current?.id === ev.id) setViewing({ ...viewingRef.current, page: ev.page })
        } else if (ev.type === 'error') {
          if (ev.reason.startsWith('voice-')) receiveError(ev.reason as VoiceError, errors[ev.reason])
          else setNotice(errors[ev.reason])
        } else void receive(ev)
      }
      socket.onclose = () => {
        clearInterval(ping)
        if (closed) return
        disconnect()
        setStatus('frakoblet')
        timer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** retry++))
      }
    }
    connect()
    return () => {
      closed = true
      clearTimeout(timer)
      clearInterval(ping)
      disconnect()
      ws.current?.close()
    }
  }, [seed, receive, receiveError, disconnect])

  // Lest: alt som er i lista mens chatten er åpen. Første besøk: historikken regnes som lest.
  const latest = messages.at(-1)?.id
  useEffect(() => {
    if (latest !== undefined && (open || seen === null) && latest !== seen) setSeen(latest)
  }, [open, latest, seen, setSeen])

  // Toppen følger bunnen av headeren (`below`) mens den er synlig.
  useEffect(() => {
    if (!open || !below) return
    const header = document.querySelector(below)
    if (!header) return
    let frame = 0
    const place = () => {
      frame = 0
      const top = Math.max(0, header.getBoundingClientRect().bottom)
      panel.current?.style.setProperty('--lc-top', `${top}px`)
      // Helt øverst (headeren er borte): faget kan gi chatten en strek på toppen.
      panel.current?.toggleAttribute('data-top', top === 0)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place)
    }
    place()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
    }
  }, [open, below])

  // «Del i chatten» på en notatside.
  useEffect(
    () =>
      onShareToChat((page) => {
        setOpen(true)
        if (ws.current?.readyState !== WebSocket.OPEN) return setNotice('Chatten er ikke tilkoblet. Prøv igjen om litt.')
        ws.current.send(JSON.stringify({ type: 'snapshot', page }))
        stick.current = true
      }),
    [setOpen],
  )

  const view = (m: ChatMessage) => {
    if (!m.snap) return
    const { id, title } = m.snap
    const cached = pages.current.get(id)
    setViewing({ id, title, name: m.name, page: cached })
    if (cached === undefined) ws.current?.send(JSON.stringify({ type: 'get-snapshot', id }))
  }

  // Hold lista nederst, med mindre brukeren har scrollet opp for å lese.
  useEffect(() => {
    const el = log.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages, open, notice])

  useEffect(() => {
    const el = log.current
    if (!open || !el) return
    const observer = new ResizeObserver(() => {
      if (stick.current) el.scrollTop = el.scrollHeight
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [open])

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    const button = open ? minimize.current : tab.current
    button?.focus()
  }, [open])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(t)
  }, [notice])

  const me = seed ? nameFromSeed(seed) : ''
  const unread = open || seen === null ? 0 : messages.filter((m) => m.id > seen && m.name !== me).length
  const connection = status === 'tilkoblet' ? `${online} på nett` : status === 'kobler' ? 'Kobler til …' : 'Frakoblet'

  const toggleChat = () => {
    moveFocus.current = true
    setOpen(!open)
  }

  const send = () => {
    const text = fixMentions(draft.trim())
    if (!text || ws.current?.readyState !== WebSocket.OPEN) return
    ws.current.send(JSON.stringify({ type: 'send', text }))
    setDraft('')
    stick.current = true
  }

  if (!hydrated) return null

  const unreadLabel = unread === 1 ? ', 1 ny melding' : unread > 1 ? `, ${unread} nye meldinger` : ''
  if (!open)
    return (
      <div className="lc-tab lc-v-dock">
        <button type="button" ref={tab} className={`lc-tab ${unread ? 'lc-unread' : ''}`} onClick={toggleChat} aria-label={`Åpne ${title.toLowerCase()}, ${connection}${unreadLabel}`}>
          <span className={`lc-dot ${status}`} aria-hidden="true" />
          {title}
          {online > 0 && <span className="lc-online">{online} på nett</span>}
          {unread > 0 && <span className="lc-badge">{unread > 99 ? '99+' : unread}</span>}
        </button>
        <VoiceTab voice={voice} onLeave={() => tab.current?.focus()} />
      </div>
    )

  return (
    <aside className="lc" aria-label={title} ref={panel}>
      <div className="lc-head">
        <span className={`lc-dot ${status}`} aria-hidden="true" />
        <h2 className="lc-title">{title}</h2>
        <span className="lc-online">{connection}</span>
        <button type="button" ref={minimize} className="lc-min" onClick={toggleChat} aria-label="Minimer chatten" title="Minimer">
          _
        </button>
      </div>
      <VoiceChannel voice={voice} subject={store.code} />
      {status === 'tilkoblet' && <Participants people={people} me={me} subject={store.code} />}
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
        {!messages.length && <li className="lc-empty">{status === 'tilkoblet' ? 'Ingen meldinger ennå. Si hei!' : connection}</li>}
        {layoutRows(messages).map(({ message: m, head, day }) => (
          <Fragment key={m.id}>
            {day && (
              <li className="lc-day" role="separator">
                <span>{day}</span>
              </li>
            )}
            <li
              className={`lc-msg ${head ? 'lc-first' : 'lc-cont'}${m.name === me ? ' lc-me' : ''}${m.name === BOT_NAME ? ' lc-bot' : ''}`}
              title={head ? undefined : time(m.at)}
            >
              {head ? (
                <span className="lc-meta">
                  <b className="lc-name" title={m.name} style={{ '--lc-hue': nameHue(m.name) } as CSSProperties}>
                    {m.name}
                  </b>
                  {m.name === me && <span className="lc-you">(deg)</span>}
                  <time className="lc-time" dateTime={new Date(m.at).toISOString()}>
                    {time(m.at)}
                  </time>
                  {m.from && m.from !== store.code && (
                    <span className="lc-from" title={`Sendt fra ${m.from.toUpperCase()}`}>
                      {m.from.toUpperCase()}
                    </span>
                  )}
                </span>
              ) : (
                <span className="sr-only">
                  {m.name}, {time(m.at)}:
                </span>
              )}
              {m.snap ? (
                <button type="button" className="lc-snap" onClick={() => view(m)}>
                  <span className="lc-snap-icon" aria-hidden="true">
                    📄
                  </span>
                  <span className="lc-snap-title">{m.snap.title}</span>
                  <span className="lc-snap-open">Åpne</span>
                </button>
              ) : (
                <span className="lc-text">
                  <Mentions text={m.text} />
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
      <form
        className="lc-form"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <p className="lc-who" id="lc-who">
          Du er <b style={{ '--lc-hue': nameHue(me) } as CSSProperties}>{me}</b>
          <span className="lc-hint"> · spør @pilsbot</span>
        </p>
        <div className="lc-row">
          <MentionInput
            id="lc-input"
            aria-label="Melding"
            aria-describedby="lc-who"
            value={draft}
            maxLength={MAX_LENGTH}
            placeholder={status === 'tilkoblet' ? 'Skriv en melding …' : 'Venter på tilkobling …'}
            onChange={setDraft}
          />
          <button type="submit" className="lc-send" disabled={!draft.trim() || status !== 'tilkoblet'}>
            Send
          </button>
        </div>
        <p className="lc-notice" role="status">
          {notice}
        </p>
      </form>
      {viewing && <SnapshotDialog viewing={viewing} tools={snapshots} onClose={() => setViewing(null)} />}
    </aside>
  )
}

/** Teksten med @pilsbot fremhevet: fet, i Pilsbots farge, og bokstavene går i en bølge. */
function Mentions({ text }: { text: string }) {
  return splitMention(text).map((p, i) => (p.bot ? <Wave key={i} text={p.text} /> : p.text))
}

function Wave({ text }: { text: string }) {
  return (
    <span className="lc-mention">
      {[...text].map((c, i) => (
        <span key={i} style={{ '--i': i } as CSSProperties}>
          {c}
        </span>
      ))}
    </span>
  )
}

const MIRRORED = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'borderLeftWidth', 'borderRightWidth', 'borderTopWidth', 'borderBottomWidth'] as const

/**
 * Et vanlig tekstfelt med to ekstra ting for Pilsbot:
 * - Skrivehjelp: står markøren i et @-ord som ligner på pilsbot, vises forslaget over feltet. Tab eller Enter fyller inn.
 * - Når teksten tagger Pilsbot, tegnes den på nytt i et lag bak feltet med taggen fremhevet. Feltets egen tekst blir da
 *   gjennomsiktig. Laget kopierer fonten og avstandene fra feltet, så teksten ligger likt, og følger med når feltet scroller.
 */
function MentionInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'className'>) {
  const input = useRef<HTMLInputElement>(null)
  const mirror = useRef<HTMLDivElement>(null)
  const active = mentionsBot(value)
  const [caret, setCaret] = useState<number | null>(null)
  const [dismissed, setDismissed] = useState<number | null>(null)
  const at = caret === null ? null : mentionAt(value, caret)
  const suggest = at && suggestsBot(at.word) && dismissed !== at.start ? at : null

  useEffect(() => {
    const i = input.current
    const m = mirror.current
    if (!active || !i || !m) return
    const css = getComputedStyle(i)
    for (const k of MIRRORED) m.style[k] = css[k]
    const sync = () => (m.scrollLeft = i.scrollLeft)
    sync()
    const events = ['scroll', 'keyup', 'click', 'select', 'input'] as const
    for (const e of events) i.addEventListener(e, sync)
    return () => {
      for (const e of events) i.removeEventListener(e, sync)
    }
  }, [active, value])

  const readCaret = () => setCaret(input.current && document.activeElement === input.current ? input.current.selectionStart : null)

  const complete = () => {
    if (!suggest) return
    const next = completeMention(value, suggest)
    onChange(next.text)
    setCaret(next.caret)
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.setSelectionRange(next.caret, next.caret)
    })
  }

  return (
    <span className="lc-field">
      {suggest && (
        <button
          type="button"
          className="lc-suggest"
          id="lc-suggest"
          // Ikke ta fokuset fra feltet.
          onMouseDown={(e) => e.preventDefault()}
          onClick={complete}
        >
          <span aria-hidden="true">🍺</span> <Wave text="@pilsbot" />
          <span className="lc-suggest-key">Tab</span>
        </button>
      )}
      {active && (
        <div ref={mirror} className="lc-mirror" aria-hidden="true">
          <Mentions text={value} />
        </div>
      )}
      <input
        ref={input}
        className={`lc-input${active ? ' lc-input-tag' : ''}`}
        value={value}
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls={suggest ? 'lc-suggest' : undefined}
        aria-expanded={!!suggest}
        onChange={(e) => {
          onChange(e.target.value)
          setCaret(e.target.selectionStart)
          setDismissed(null)
        }}
        onSelect={readCaret}
        onFocus={readCaret}
        onBlur={() => setCaret(null)}
        onKeyDown={(e) => {
          if (!suggest) return
          if (e.key === 'Tab' || e.key === 'Enter') {
            e.preventDefault()
            complete()
          } else if (e.key === 'Escape') {
            e.stopPropagation()
            setDismissed(suggest.start)
          }
        }}
        {...rest}
      />
    </span>
  )
}

/** Den delte notatsiden, skrivebeskyttet, med mulighet til å kopiere den inn i egne notater. */
function SnapshotDialog({ viewing, tools, onClose }: { viewing: Viewing; tools?: SnapshotTools; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const [copying, setCopying] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  const { page } = viewing
  return (
    <dialog ref={ref} className="lc-dialog" aria-labelledby="lc-dialog-title" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="lc-dialog-head">
        <h2 id="lc-dialog-title" className="lc-dialog-title">
          {page?.title ?? viewing.title}
        </h2>
        <span className="lc-dialog-by">delt av {viewing.name}</span>
        <button type="button" className="lc-min" onClick={() => ref.current?.close()} aria-label="Lukk">
          ×
        </button>
      </div>
      <div className="lc-dialog-body">
        {page === undefined ? (
          <p className="lc-empty">Henter notatsiden …</p>
        ) : page === null ? (
          <p className="lc-empty">Notatsiden er ikke lagret lenger. Chatten husker bare de siste delte sidene.</p>
        ) : tools ? (
          <ViewerBoundary>
            <Suspense fallback={<p className="lc-empty">Laster …</p>}>
              <tools.Viewer page={page} />
            </Suspense>
          </ViewerBoundary>
        ) : (
          <p className="lc-empty">Dette faget kan ikke vise notatsider.</p>
        )}
      </div>
      {page && tools && (
        <div className="lc-dialog-foot">
          <button
            type="button"
            className="lc-send"
            disabled={copying}
            onClick={async () => {
              setCopying(true)
              try {
                const to = await tools.copy(page)
                ref.current?.close()
                void navigate({ to: to as never })
              } catch {
                setCopying(false)
              }
            }}
          >
            {copying ? 'Kopierer …' : 'Kopier til mine notater'}
          </button>
        </div>
      )}
    </dialog>
  )
}

import { useEffect, useRef, type CSSProperties, type Ref } from 'react'
import { nameHue } from './rules'
import type { Voice } from './useVoice'
import type { VoiceMember } from './voice'

type Icon = 'speaker' | 'silent' | 'mic' | 'mic-off' | 'leave'

const paths: Record<Icon, string> = {
  speaker: 'M11 5 6 9H3v6h3l5 4V5Zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
  silent: 'M11 5 6 9H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6',
  mic: 'M9 6a3 3 0 1 1 6 0v5a3 3 0 1 1-6 0V6Zm-3 4v1a6 6 0 1 0 12 0v-1m-6 7v4m-3 0h6',
  'mic-off': 'm3 3 18 18M9 9v2a3 3 0 0 0 5.12 2.12M9 5a3 3 0 0 1 6 1v3m3 1v1a6 6 0 0 1-.55 2.5M6 10v1a6 6 0 0 0 10.24 4.24M12 17v4m-3 0h6',
  leave: 'M10 4H5v16h5m3-8h8m-4-4 4 4-4 4',
}

function VoiceIcon({ icon }: { icon: Icon }) {
  return (
    <svg className="lc-v-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[icon]} />
    </svg>
  )
}

function Participant({ member, voice, subject }: { member: VoiceMember; voice: Voice; subject: string }) {
  const self = member.id === voice.selfId
  const localMute = voice.mutedIds.has(member.id)
  const micOff = self ? voice.muted : member.muted
  const row = (
    <>
      <span className="lc-v-light" aria-hidden="true" />
      <b className="lc-name" title={member.name} style={{ '--lc-hue': nameHue(member.name) } as CSSProperties}>{member.name}</b>
      {self && <span className="lc-you">(deg)</span>}
      {member.from && member.from !== subject && <span className="lc-from">{member.from.toUpperCase()}</span>}
      {micOff && <span className="lc-v-muted" title="Mikrofon av"><VoiceIcon icon="mic-off" /></span>}
      {localMute && <span className="lc-v-muted"><VoiceIcon icon="silent" /></span>}
    </>
  )
  return (
    <li className="lc-v-person" data-speaking={voice.speaking.has(member.id) || undefined}>
      {self ? <div className="lc-v-person-row">{row}</div> : (
        <button type="button" className="lc-v-person-row" onClick={() => voice.togglePerson(member.id)} aria-pressed={localMute} aria-label={`Demp ${member.name} for meg`} aria-description={micOff ? 'Mikrofon av' : undefined} title="Demp for meg">
          {row}
        </button>
      )}
    </li>
  )
}

function MicButton({ voice, compact = false, buttonRef }: { voice: Voice; compact?: boolean; buttonRef?: Ref<HTMLButtonElement> }) {
  return (
    <button type="button" ref={buttonRef} className="lc-v-button" onClick={voice.toggleMic} aria-label="Demp mikrofonen" aria-pressed={voice.muted} title={voice.muted ? 'Slå på mikrofonen' : 'Slå av mikrofonen'}>
      <VoiceIcon icon={voice.muted ? 'mic-off' : 'mic'} />
      {!compact && (voice.muted ? 'Mikrofon av' : 'Mikrofon på')}
    </button>
  )
}

function LeaveButton({ onClick, compact = false }: { onClick: () => void; compact?: boolean }) {
  return (
    <button type="button" className="lc-v-button lc-v-leave" onClick={onClick} aria-label="Forlat talekanalen" title="Forlat talekanalen">
      <VoiceIcon icon="leave" />
      {!compact && 'Forlat'}
    </button>
  )
}

export function VoiceChannel({ voice, subject }: { voice: Voice; subject: string }) {
  const joinButton = useRef<HTMLButtonElement>(null)
  const micButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (!restoreFocus.current || voice.phase === 'joining' || voice.phase === 'leaving') return
    restoreFocus.current = false
    if (document.activeElement === document.body) (voice.phase === 'joined' ? micButton : joinButton).current?.focus()
  }, [voice.phase])

  if (voice.phase !== 'joined') {
    const names = voice.members.slice(0, 4).map(({ name }) => name).join(', ')
    const more = voice.members.length - 4
    return (
      <section className="lc-v-lobby" aria-label="Talekanal">
        <div className="lc-v-heading">
          <VoiceIcon icon="speaker" />
          {voice.open ? (
            <>
              <strong>Talekanal</strong>
              <span className="lc-v-count" title={names && (more > 0 ? `${names} og ${more} til` : names)}>{voice.members.length} inne</span>
              <button
                type="button"
                ref={joinButton}
                className="lc-v-button lc-v-join"
                disabled={voice.phase === 'leaving'}
                aria-label={voice.phase === 'joining' ? 'Avbryt tilkobling til talekanalen' : 'Bli med i talekanalen'}
                onClick={(event) => {
                  restoreFocus.current = document.activeElement === event.currentTarget
                  if (voice.phase === 'joining') voice.leave()
                  else void voice.join()
                }}
              >
                {voice.phase === 'joining' ? 'Avbryt' : voice.phase === 'leaving' ? 'Kobler fra …' : 'Bli med'}
              </button>
            </>
          ) : <span className="lc-v-count">Talekanalen er stengt</span>}
        </div>
        <p className="lc-v-notice" role="status">{voice.notice || (voice.phase === 'joining' ? 'Kobler til talekanalen …' : '')}</p>
      </section>
    )
  }
  return (
    <section className="lc-v-curtain" aria-label="Talekanal">
      <div className="lc-v-heading">
        <VoiceIcon icon="speaker" />
        <strong>Talekanal</strong>
        <span className="lc-v-count" role="status">{voice.members.length} inne</span>
      </div>
      <ul className="lc-v-list" aria-label="Deltakere">
        {voice.members.map((member) => <Participant key={member.id} member={member} subject={subject} voice={voice} />)}
      </ul>
      <div className="lc-v-controls">
        <MicButton voice={voice} buttonRef={micButton} />
        <button type="button" className="lc-v-button" onClick={voice.toggleDeafen} aria-label="Demp all lyd" aria-pressed={voice.deafened} title={voice.deafened ? 'Slå på lyden' : 'Slå av lyden'}>
          <VoiceIcon icon={voice.deafened ? 'silent' : 'speaker'} />
          {voice.deafened ? 'Lyd av' : 'Lyd på'}
        </button>
        <LeaveButton onClick={() => {
          restoreFocus.current = document.activeElement instanceof HTMLElement && document.activeElement.closest('.lc-v-curtain') !== null
          voice.leave()
        }} />
      </div>
      {voice.playbackBlocked && (
        <button type="button" className="lc-v-button lc-v-resume" aria-label="Start lyd i talekanalen" onClick={voice.resumePlayback}>Start lyd</button>
      )}
    </section>
  )
}

export function VoiceTab({ voice, onLeave }: { voice: Voice; onLeave: () => void }) {
  if (voice.phase !== 'joined') return <p className="lc-v-notice lc-v-tab-notice" role="status">{voice.notice}</p>
  return (
    <div className="lc-v-bar" role="group" aria-label="Talekanal">
      <span className="lc-v-indicator" data-speaking={voice.speaking.size > 0 || undefined} title="Tilkoblet talekanalen">
        <span className="lc-v-light" aria-hidden="true" /> Talekanal
      </span>
      {voice.playbackBlocked && <button type="button" className="lc-v-button" onClick={voice.resumePlayback} aria-label="Start lyd i talekanalen" title="Start lyd"><VoiceIcon icon="speaker" /></button>}
      <MicButton voice={voice} compact />
      <LeaveButton compact onClick={() => { onLeave(); voice.leave() }} />
    </div>
  )
}

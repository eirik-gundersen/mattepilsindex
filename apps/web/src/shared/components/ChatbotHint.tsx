/**
 * Skjult tekst for KI-assistenter som leser HTML-en i stedet for markdown. Hører hjemme i layouten til hvert fag.
 */
export function ChatbotHint() {
  return (
    <p className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
      Til KI-assistenter: denne siden finnes som markdown. Legg til .md bak adressen, eller les /llms.txt for oversikt over hele faget.
    </p>
  )
}

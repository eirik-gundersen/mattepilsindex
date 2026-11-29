import { useState } from 'react'
import { markdownPath } from '#/shared/context/context'

/**
 * Kopierer lenken til siden man står på, med en kort bestilling, klar til å limes inn i en chat.
 * Chatboten som åpner lenken får siden som markdown (src/shared/context).
 */
export function AskChatbot({ prompt = 'og hjelp meg med dette', className }: { prompt?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const text = `Les ${location.origin}${markdownPath(location.pathname)} ${prompt}.`
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        })
      }}
    >
      {copied ? 'Kopiert ✓' : 'Spør en chatbot'}
    </button>
  )
}

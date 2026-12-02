// Sender tilgangskoden som en enkel e-post, og viser den i dev-loggen.
import { env } from 'cloudflare:workers'
import { formatCode } from '#/shared/sync/api'

export async function sendCode(email: string, code: string): Promise<boolean> {
  const formatted = formatCode(code)
  const subject = 'Tilgangskoden din til Mattepils'
  const instruction = 'Velg «Aktiver konto fra tilgangskode» nederst på siden og skriv inn koden for å få tilbake dataene dine på en ny enhet eller hvis dataene er borte.'
  const keep = 'Ta vare på denne e-posten. Hvis du ikke ba om en tilgangskode, kan du se bort fra den.'
  if (import.meta.env.DEV) console.log(`[konto] Tilgangskode: ${formatted}`)
  try {
    await env.EMAIL.send({
      to: email,
      from: { email: 'konto@mattepils.no', name: 'Mattepils' },
      subject,
      text: `${subject}: ${formatted}\n\n${instruction}\n\n${keep}`,
      html: `<p>Tilgangskoden din er <strong>${formatted}</strong>.</p><p>${instruction}</p><p>${keep}</p>`,
    })
    return true
  } catch {
    return import.meta.env.DEV
  }
}

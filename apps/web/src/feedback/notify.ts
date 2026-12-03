// Sender en e-post til eieren når det kommer en ny tilbakemelding.
// Mottakeren står i D1-tabellen settings (key 'feedback_email'), ikke i koden, fordi repoet er offentlig.
// Uten den raden sendes ingenting.
import { env } from 'cloudflare:workers'

/** Så mange varsler per døgn (UTC). Sammen med kontogrensen (2500 i måneden) holder det seg under de 3000 gratis i måneden. */
export const NOTIFY_PER_DAY = 15

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export async function notifyOwner(text: string, site: string | null): Promise<void> {
  try {
    const to = await env.DB.prepare("SELECT value FROM settings WHERE key = 'feedback_email'").first<string>('value')
    if (!to) return
    const where = site && /^[a-z0-9.-]{1,80}(:\d+)?$/i.test(site) ? ` (${site})` : ''
    await env.EMAIL.send({
      to,
      from: { email: 'konto@mattepils.no', name: 'Mattepils' },
      subject: `Ny tilbakemelding${where}`,
      text: `${text}\n\nAlle tilbakemeldinger: https://mattepils.no/tilbakemeldinger`,
      html: `<p style="white-space:pre-wrap">${escape(text)}</p><p><a href="https://mattepils.no/tilbakemeldinger">Alle tilbakemeldinger</a></p>`,
    })
  } catch (e) {
    // Tabellen finnes ikke ennå, eller e-posten feilet. Tilbakemeldingen er lagret uansett.
    if (import.meta.env.DEV) console.log('[tilbakemelding] varsel ikke sendt:', e)
  }
}

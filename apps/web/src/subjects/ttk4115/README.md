# stabil – TTK4115 eksamensøving

Prioritert eksamensøving i TTK4115 Lineær systemteori (NTNU), bygget med TanStack Start og deployet på Cloudflare Workers.

Alle eksamenssett fra 2003 til 2025 er delt inn i 33 oppgavetyper. De er rangert i fire nivåer (Må kunne, Sannsynlig, Bør gjøre og Hvis du har tid) etter hvor ofte de har kommet på eksamen. Inspirert av [mattepils.no/prioritert](https://mattepils.no/prioritert).

- **Prioritert:** metode, feller og lenker til alle eksamensoppgavene av hver type. Fremgangen vises som poler i s-planet.
- **Flervalg:** drill av de 18 flervalgsoppgavene fra 2023–2025, med fasit.
- **Gamle eksamener:** hver oppgave for seg med løsningsforslag, eller hele settet med fire timers nedtelling.
- **Fremgang:** statistikk, notater og eksport/import.

- **Til chatbot:** `/llms.txt` (pensumkart med lenker) og `/llms-full.txt` (alt i én fil) kan limes inn som lenke i en chatbot. Renskrevne eksamener 2021–2025 ligger i `apps/web/content/ttk4115/eksamener/`. Lag filene på nytt med `bun run llms` i `apps/web` (rå tekst for eldre sett krever `../tekst`).

All tilstand lagres i nettleseren (localStorage). Se `src/subjects/ttk4115/lib/db.ts` for hva som lagres.

## Kjøre lokalt og deploy

Se `AGENTS.md` på rot. Faget kjører i `apps/web` sammen med forsiden og nås på http://ttk4115.localhost:3000 i dev.

## Innhold

| Fil | Hva |
| --- | --- |
| `src/subjects/ttk4115/data/topics.ts` | Den prioriterte lista: nivå, metode, feller og hvilke eksamensoppgaver som hører til |
| `src/subjects/ttk4115/data/mc.ts` | Fasit til flervalgsoppgavene |
| `src/subjects/ttk4115/data/exams.json` | Sideintervall per oppgave i eksamen og løsningsforslag (generert) |
| `public/ttk4115/sider/` | Eksamenssidene som bilder (generert) |

### Lage data og bilder på nytt fra PDF-ene

PDF-ene ligger ikke i repoet. Med eksamens-PDF-ene (`Exam_(ÅÅÅÅ).pdf`, `Exam_(ÅÅÅÅ)_solution.pdf`, …) i en mappe:

    python3 scripts/ttk4115/index_exams.py <pdf-mappe> src/subjects/ttk4115/data/exams.json
    # for hver PDF: pdftoppm -jpeg -jpegopt quality=72 -scale-to-x 1100 -scale-to-y -1 <pdf> public/ttk4115/sider/<navn uten parenteser>/p
    # gi filene nytt navn fra p-01.jpg til 1.jpg, deretter:
    python3 scripts/ttk4115/trim_pages.py public/ttk4115/sider

Krever `poppler-utils` (pdftotext, pdfinfo, pdftoppm) og Pillow.

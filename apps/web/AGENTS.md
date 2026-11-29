# apps/web

TanStack Start på Cloudflare Workers. Én app har forsiden (`src/routes/index.tsx`) og alle Start-fagene.

## Hvordan et fag henger sammen

Hvert fag i appen bruker fagkoden (små bokstaver, f.eks. `ttk4115`) og har nøyaktig disse delene:

| Del | Hva |
|---|---|
| `src/subjects.ts` | Fagregisteret. Én linje per fag. Forsiden, rutingen og sjekkene leser herfra |
| `src/routes/<kode>/` | Sidene. `route.tsx` er layouten for faget: tittel, CSS, header og footer med `<SwitchSubject />` |
| `src/subjects/<kode>/` | Fagets egen kode: `components/`, `data/`, `lib/store.ts`, `context.ts` og `styles.css` |
| `public/<kode>/` | Statiske filer som bilder og `llms.txt` |
| `wrangler.jsonc` | `<kode>.mattepils.no` i `routes` |

**Subdomene og sti.** Ruteren skriver om `ttk4115.mattepils.no/flervalg` til den interne stien `/ttk4115/flervalg` (`src/hosts.ts`). I koden lenker du derfor alltid med den interne stien: `<Link to="/ttk4115/flervalg">`. Ruteren lager riktig adresse ut fra den. En lenke til `/` går til forsiden på mattepils.no.

**Statiske filer.** Cloudflare serverer filer fra `public/` før Workeren kjører, og ser bare på stien, ikke på vertsnavnet. Filer for et fag ligger derfor alltid under `public/<kode>/` og lenkes som `/<kode>/sider/1.jpg`. På rot av `public/` ligger bare forsidens egne filer (`favicon.svg`). Filer som skal nås på rot av fagets subdomene (`/llms.txt`, `/llm/…`) legger du i `public/<kode>/`, og `src/server.ts` henter dem derfra.

**State.** All tilstand i et fag går gjennom `src/subjects/<kode>/lib/store.ts`, som lager fagets lager med `createStore('<kode>')` fra `src/shared/state/store.ts`. Komponentene bruker lageret og aldri `localStorage` direkte. Regler og planen for sync står i `../../docs/state.md`. Les den før du lager nye samlinger.

**LLM-kontekst.** Hver side skal kunne limes inn i en chat. `src/subjects/<kode>/context.ts` har én oppføring per side i `src/routes/<kode>/`, med samme sti, og lager markdown fra de samme datafilene som siden bruker. Serveren sender den til chatboter på samme adresse, til alle på adressen med `.md` bak, og lager `/llms.txt` og `/llms-full.txt` ut fra den (`src/shared/context/`). Markdown skal ha det en chatbot trenger for å hjelpe med siden: oppgavetekst, fasit, metode og lenker til beslektede sider. Innhold som bare finnes som bilde, skal også finnes som tekst i `public/<kode>/` og leses med `file()`. `bun run check` feiler hvis en side mangler i konteksten eller blir større enn 100 kB. Bruk `<AskChatbot />` der brukeren kan trenge hjelp. TTK4115 er eldre og har en statisk `public/ttk4115/llms.txt` i stedet.

**Felles kode** ligger i `src/shared/`. Lag en felles komponent først når et fag nummer to trenger den, og flytt den da fra faget der den oppsto.

## Nytt fag

1. Fra rot: `bun new-subject <kode> "<navn>"`.
2. Bytt ut eksempelinnholdet i `src/subjects/<kode>/data/` og sidene i `src/routes/<kode>/` med faget, og gi hver side sin markdown i `context.ts`.
3. Dokumenter samlingene og nøklene faget lagrer, i tabellen øverst i `src/subjects/<kode>/lib/store.ts`.
4. `bun run check`, `bun run test` og `bun run build` går gjennom, og `http://<kode>.localhost:3000` viser faget i `bun run dev`.

Faget er ferdig når alle fire punktene er gjort.

## Innhold

- All tekst i appen er på norsk og kort. Pek til eksamensoppgavene og fasitene i stedet for å skrive lange forklaringer.
- TTK4115 er referansefaget: se der for mønstre som oppgavestatus, flervalg, eksamen på tid, notater og eksport/import.

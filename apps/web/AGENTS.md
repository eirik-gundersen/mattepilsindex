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

**Statiske filer.** Cloudflare serverer filer fra `public/` før Workeren kjører, og ser bare på stien, ikke på vertsnavnet. Filer for et fag ligger derfor alltid under `public/<kode>/` og lenkes som `/<kode>/sider/1.jpg`. På rot av `public/` ligger bare forsidens egne filer (`favicon.svg` og `robots.txt`). Filer som skal nås på rot av fagets subdomene (`/llms.txt`, `/llm/…`) legger du i `public/<kode>/`, og `src/server.ts` henter dem derfra.

**State.** All tilstand i et fag går gjennom `src/subjects/<kode>/lib/store.ts`, som lager fagets lager med `createStore('<kode>')` fra `src/shared/state/store.ts`. Komponentene bruker lageret og aldri `localStorage` direkte. Regler og planen for sync står i `../../docs/state.md`. Les den før du lager nye samlinger.

**LLM-kontekst.** Hver side skal kunne limes inn i en chat. `src/subjects/<kode>/context.ts` har én oppføring per side i `src/routes/<kode>/`, med samme sti, og lager markdown fra de samme datafilene som siden bruker. Serveren sender den til chatboter på samme adresse, til alle på adressen med `.md` bak, og lager `/llms.txt` og `/llms-full.txt` ut fra den (`src/shared/context/`). Markdown skal ha det en chatbot trenger for å hjelpe med siden: oppgavetekst, fasit, metode og lenker til beslektede sider. Innhold som bare finnes som bilde, skal også finnes som tekst i `public/<kode>/` og leses med `file()`. `bun run check` feiler hvis en side mangler i konteksten eller blir større enn 100 kB. Bruk `<AskChatbot />` der brukeren kan trenge hjelp. TTK4115 er eldre og har en statisk `public/ttk4115/llms.txt` i stedet.

**Tilbakemeldinger.** Knappen på forsiden og i TTT4265 sender til et Durable Object (`src/feedback/`), og lista ligger på `/tilbakemeldinger`. Den er ikke lenket og ikke beskyttet, så den skal aldri vise noe om avsenderen. Hver ny tilbakemelding sendes også på e-post til eieren (`src/feedback/notify.ts`, maks 15 i døgnet). Adressen står i D1-tabellen `settings` (key `feedback_email`), aldri i koden. Uten den raden sendes ingenting.

**Live chat.** `src/chat/` er en chat til venstre på siden for alle som er inne på et fag. Alle fag deler ett rom: et Durable Object (`ChatRoom`, navnet `alle`) som `src/server.ts` sender WebSocket-forespørsler på `/chat` til, med faget meldingen kommer fra. Hver melding viser fagkoden. Hvem man er, kommer fra en tilfeldig id i fagets lager (`chat-id`), som også deles i cookien `mp_chat` på `.mattepils.no` (`src/chat/identity.ts`), så man er den samme i alle fag. **Brukernavn** (`src/chat/usernames.ts`): alle må ha et. Uten ett dekker en dialog hele siden i alle fag med chat, enten chatten er åpen eller ikke, og den kan ikke lukkes før navnet er lagret. Gamle meldinger har fortsatt navnene serveren regnet ut fra id-en («Søvnig Kapybara»). Navnet ligger i tabellen `users` i `ChatRoom`. Er man logget inn (online lagring), slår `src/server.ts` opp kontoen fra cookien, og navnet hører til kontoen og følger med til alle enheter. Ellers hører det til id-en og kan gå tapt på en ny enhet. Navnet er unikt (store og små bokstaver regnes som like), kan byttes én gang per 7 dager med «Bytt brukernavn» i bunnteksten (`<RenameButton />` fra `src/chat/RenameButton.tsx`, som ber chatten åpne dialogen), og navn som ligner Pilsbot er reservert. **Tagging**: `@brukernavn` i en melding får skjermen til den som er tagget til å pulsere (`src/chat/pulse.ts`), også når de kommer tilbake senere. Skrivefeltet foreslår navn og retter skrivefeil, som for Pilsbot. **GIF** (`GifPicker.tsx`, `gif.ts`, `giphy.ts`): GIF-knappen ved skrivefeltet søker i GIPHY via `/api/gif`, bare med rating g. Meldingen lagrer bare GIPHY-id-en og størrelsen (`cleanGif`), og adressen lages av `gifUrl`. Nøkkelen er secret `GIPHY_API_KEY` (lokalt i `.dev.vars`). Mangler den, vises ikke knappen. Rommet husker de siste 200 meldingene og bremser spam per tilkobling og per IP. IP-en skrives aldri til lageret. Rommet sender også hvem som er på nett (navn og fagkoder, aldri IP) til lista «På nett» under talekanalen (`Participants.tsx`). **Pilsbot** (`src/chat/pilsbot.ts`) svarer i chatten når noen skriver `@pilsbot`, med de siste 20 meldingene. Den er snill i 80 % av svarene og frekk i 20 % (`RUDE_SHARE`), trukket på nytt for hvert svar, og svarer alltid på rim (2–4 linjer). Et riktig fagsvar går foran rimet. Et fag tar den med ved å legge `<LiveChat store={store} />` i `route.tsx` og `@import "../../chat/chat.css"` i `styles.css`, og kan style klassene `lc-*`.

**Talekanal.** Chatten har én talekanal (som et rom i Discord) for alle fag. Lyden går gjennom Cloudflare Realtime SFU, og `ChatRoom` er signalering og kostnadsvakt over den samme WebSocketen. Protokollen, grensene og vakten står i `src/chat/voice.ts`, serveren i `room.ts` og `sfu.ts`, og klienten i `useVoice.ts` og `VoiceChannel.tsx`. Realtime har gratiskvote men ingen utgiftsgrense, så vakten stenger talekanalen ved 400 GB per kalendermåned og 25 GB per døgn. Den bruker det største av to tall: sitt eget anslag (fast rate per lydstrøm) og Cloudflares målte trafikk for hele kontoen (GraphQL, hvert 5. minutt). Får den ikke målt, stenger den. Ikke øk taket. Id-ene står i `vars` i `wrangler.jsonc`, og de to tokenene er secrets: `REALTIME_SFU_APP_TOKEN` og `CF_ANALYTICS_TOKEN` (Account Analytics: Read). Mangler ett av dem, er talekanalen av. Lokalt ligger de i `.dev.vars`.

**AI.** Alt som bruker Workers AI, går gjennom `run()` i `src/ai/budget.ts`: Pilsbot og «Formater i LaTeX» (`src/shared/latex/`: `<LatexButton>` ved tekstfelt, `/api/latex` på serveren, og et punkt i «/»-menyen på notatsidene). Begge bruker DeepSeek V4.1 Flash (`MODEL`). Kontoen er på Workers Paid, og Cloudflare har ingen utgiftsgrense der, så `AiBudget` holder ett felles døgnbudsjett (`DAILY_NEURONS` i `src/ai/model.ts`, 9 000 av gratiskvoten på 10 000 neurons). Ikke øk det over gratiskvoten, og bruk aldri `env.AI` direkte. Lokalt er AI av; `PILSBOT_DEV=1 bun run dev` slår den på (krever `wrangler login`).

**Online lagring.** `src/shared/sync/` (klient og knapper) og `src/konto/` (serveren på `/api/konto`, med D1 `DB`, R2 `KONTO` og e-post `EMAIL`). Brukeren skrur det på med e-post og får en tilgangskode; fagets lager sendes som snapshot og slås sammen per nøkkel. Et fag tar det med ved å lage `createSync(store, files)` i `lib/store.ts`, legge `<SyncButton>` og `<RestoreButton>` i bunnteksten og importere `sync.css`. Design og grenser: `../../docs/sync.md`.

**Sidenotater** (`src/shared/sidenotes/`): marker tekst og noter til den, i et panel til høyre som blir stående mens man bytter side. TTT4265 og TDT4160 har dem. Et fag tar dem med ved å lage `createSideNotes(store, { base })` i `lib/notes.ts`, en `components/NotesPanel.tsx` som sender `label` (navnet på en side) til det felles panelet og lastes med `lazyFresh`, og en `components/SideNotes.tsx` med `<SideNotes>` fra shared i `route.tsx` (ikke på notatsidene), og ved å importere `sidenotes.css`. Knappen i hjørnet kan dras og skjules med høyreklikk (`Tab.tsx`), så faget legger også `<ShowNotesTab>` i bunnteksten og på notatsidene, der den vises igjen. Farger, lag og plassering settes med `--sn-*` (se toppen av `sidenotes.css`). Lagring: `../../docs/state.md`.

**Videonotater** (`src/shared/video/comments.ts` og `Comments.tsx`): notater under et opptak, med tidspunkt. Begynner man å skrive mens videoen spilles, får notatet tidspunktet fra Panopto (`playbackTime`), og et trykk på tidspunktet starter spilleren der. Lenker med `?t=` gjør det samme. TTT4265 og TDT4160 har dem, i samlingen `comments` med `video` lik videoens id (i TDT4160 opptaket, f.eks. `f4-1`). Et fag lager `createComments(store)` i `lib/comments.ts`. På et tema viser sidenotatpanelet også notatene fra videoene til temaet (`useRelated`).

**Samlingen på notatsidene** (`src/shared/notebook/NotesRail.tsx`): sidenotater, videonotater og annet faget legger til, gruppert på hvor de hører til. Et notat kan dras inn i en notatside eller settes inn med «Sett inn», og «Lag side» lager en side av en gruppe. Faget lager oppføringene med `sideNoteEntries`, `commentEntry` (`rail.ts`, med test) og egne (TTT4265: øvingen), sender `groupEntries(...)` til `<NotesRail>` i `components/NotesRail.tsx`, og styler klassene `nbr-*`. Lenkene i blokkene lages i `src/shared/notebook/notes.ts`. TTT4265 og TDT4160 har den.

**Felles kode** ligger i `src/shared/`. Lag en felles komponent først når et fag nummer to trenger den, og flytt den da fra faget der den oppsto.

## Nytt fag

1. Fra rot: `bun new-subject <kode> "<navn>"`.
2. Bytt ut eksempelinnholdet i `src/subjects/<kode>/data/` og sidene i `src/routes/<kode>/` med faget, og gi hver side sin markdown i `context.ts`.
3. Dokumenter samlingene og nøklene faget lagrer, i tabellen øverst i `src/subjects/<kode>/lib/store.ts`.
4. Lag fagets eget favicon i `public/<kode>/favicon.svg` (se Favicon under).
5. `bun run check`, `bun run test` og `bun run build` går gjennom, og `http://<kode>.localhost:3000` viser faget i `bun run dev`.

Faget er ferdig når alle fem punktene er gjort.

## Favicon

Hvert fag har sitt eget favicon i `public/<kode>/favicon.svg`, og layouten lenker til det. Det skal se ut som det hører til samme familie som de andre: en flis med en glatt funksjonskurve over, gjerne med markerte punkter. Se `public/favicon.svg` (forsiden), `public/ttk4115/favicon.svg` og `../../sites/tma4420/public/favicon.svg`. Gi hvert fag sin egen farge og sin egen kurve, som sier noe om faget. Krav:

- `viewBox="0 0 64 64"`, ingen tekst eller fonter, ingen eksterne filer, filtre eller blur.
- Lesbart i 16 × 16: få elementer, streker på minst 4 enheter og høy kontrast. Det skal også fungere på både lyse og mørke faner.

Malen lager en plassholder med fagkoden som tekst. `bun run check` feiler til den er byttet ut.

## Innhold

- All tekst i appen er på norsk og kort. Pek til eksamensoppgavene og fasitene i stedet for å skrive lange forklaringer.
- TTK4115 er referansefaget: se der for mønstre som oppgavestatus, flervalg, eksamen på tid, notater og eksport/import.

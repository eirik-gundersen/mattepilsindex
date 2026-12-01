# Overgang til den nye appen

Gjort: mattepils.no og ttt4265.mattepils.no ligger på `mattepilsindex`, og push til `main` deployer (steg 1, 4 og 6). Resten gjenstår.

| Adresse | I dag | Etter overgangen |
|---|---|---|
| mattepils.no | `mattepilsindex` (forsiden) | uendret |
| ttt4265.mattepils.no | `mattepilsindex` | uendret |
| ttk.mattepils.no | Worker `ttk4115` | `mattepilsindex`, sender videre til ttk4115.mattepils.no og tar med fremgangen |
| ttk4115.mattepils.no | finnes ikke | `mattepilsindex` |
| tfy.mattepils.no, tfy4115.mattepils.no | Worker `4115` (Astro) | uendret; tfy4115 er hovedadressen |
| tma4420.mattepils.no | finnes ikke (4420.vercel.app) | Astro-appen flyttet til en egen Worker |
| tma4410.mattepils.no | Vercel | uendret |

## Rekkefølge

1. **Deploy uten domener.** `bun run build && bun run deploy` fra rot. Test på `mattepilsindex.<konto>.workers.dev`: forsiden ligger på `/` og faget på `/ttk4115`.
2. **Chatboter slipper inn.** Sjekk i Cloudflare-dashbordet for `mattepils.no` at AI Crawl Control og Bot Fight Mode ikke blokkerer ChatGPT-User, Claude-User og lignende. Ellers får de 403 før Worker-en ser forespørselen. Test med `curl -A Claude-User https://<fag>.mattepils.no/` etter steg 3.
3. **ttk4115.mattepils.no.** Ta inn linjen for `ttk4115.mattepils.no` i `routes` i `wrangler.jsonc` og deploy. Klikk gjennom faget der.
4. **mattepils.no.** Fjern A-recorden for root (`216.198.79.1`) i Cloudflare-DNS. Ta inn linjen for `mattepils.no` og deploy. Fjern domenet fra Vercel-prosjektet `mattepils`. `www` peker fortsatt på Vercel: bestem om den skal sendes videre til mattepils.no.
5. **ttk.mattepils.no.** Først: test flyttingen med ekte data i Safari, Firefox og Chrome. Fremgangen sendes i adressen (`#flytt=…`), og `events` (opptil 3000) og `mc-history` kan bli store. Deretter: fjern domenet fra Worker-en `ttk4115`, ta inn linjen for `ttk.mattepils.no` og deploy. Fra nå av får besøkende på den gamle adressen fremgangen sin med over (`src/shared/handoff.ts`). Worker-en `ttk4115` kan slettes når det har gått en stund.
6. **Workers Builds.** Koble Worker-en `mattepilsindex` (navnet må stemme med `name` i `apps/web/wrangler.jsonc`, og gjør det) til dette repoet med root directory `/`, build-kommandoen `bun run build`, deploy-kommandoen `bun run deploy` og kommandoen for andre brancher `bun run upload`. `npx wrangler` virker ikke: Bun installerer wrangler bare i `apps/web`, og `wrangler.jsonc` ligger der. Builden trenger ikke submodulene i `sites/`.
7. **tma4420.** Flytt Astro-appen til en egen Worker med domenet `tma4420.mattepils.no`, og endre `site` i `astro.config.mjs` (lenkene i `/context` bygges fra den). Fjern `url` på tma4420 i `apps/web/src/subjects.ts`.

## Fremgang som følger adressen

localStorage hører til adressen. Den som har øvd på ttk.mattepils.no, har fremgangen sin der. Etter steg 5 følger den med automatisk når personen åpner den gamle adressen én gang. Den som allerede har startet på ttk4115.mattepils.no, får ikke data overført (den nye adressen overskrives aldri). Da er eneste vei å eksportere under Fremgang på ttk.mattepils.no **før** steg 5 og importere på den nye adressen.

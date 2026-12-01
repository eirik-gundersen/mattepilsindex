# Mattepils

Eksamensøving per fag. Forsiden ligger på mattepils.no, og hvert fag har sitt eget subdomene: `<fagkode>.mattepils.no`.

## Oppsett

- `apps/web/`: én TanStack Start-app på én Cloudflare Worker. Den har forsiden og alle fag som er bygget med Start. Les `apps/web/AGENTS.md` før du endrer noe der eller lager et nytt fag.
- `sites/`: git submodules for fag som har eget repo og egen deploy (Astro-appene tma4420 og tfy4115, og tma4410 på Vercel). De er bare med for å kunne leses. Endringer gjøres i fagets eget repo.
- `templates/subject/`: malen `bun new-subject` lager nye fag fra.
- `docs/`: `overgang.md` (flyttingen av domener til denne appen) og `state.md` (lagring og planen for sync).

Bun er pakkebehandler og kjører scriptene. Koden i appen kjører på workerd, så Bun-API-er (`Bun.*`, `bun:*`) hører bare hjemme i scripts og tester.

## Kommandoer (fra rot)

- `bun install`
- `bun run dev`: http://localhost:3000 er forsiden, og `http://<fagkode>.localhost:3000` er et fag.
- `bun run check`: bygger (det lager `routeTree.gen.ts` for nye ruter), typechecker og sjekker fagregisteret.
- `bun run test`
- `bun run build`
- `bun run deploy` (trengs ikke til vanlig: push til `main` deployer, se Grenser)
- `bun new-subject <fagkode> "<navn>"`

## Grenser

- Når oppgaven er ferdig og `bun run check`, `bun run test` og `bun run build` går gjennom: commit og push til `main` uten å spørre. Cloudflare bygger og deployer fra `main`, så en push legger ut forsiden og alle Start-fagene på en gang. Ta bare med filene som hører til oppgaven (andre kan jobbe i samme mappe), hent og rebase på `origin/main` først, og sjekk siden etterpå. Ikke push halvferdig arbeid.
- DNS, domener (`routes` i `wrangler.jsonc`) og sletting av Workere gjøres bare når brukeren ber om det i samme samtale.
- Repoet er offentlig. Canvas-eksport, PDF-er og annet privat materiale skal ikke inn.

# Mattepils

Eksamensøving per fag. Forsiden ligger på mattepils.no, og hvert fag har sitt eget subdomene.

```sh
git clone --recurse-submodules https://github.com/kristiangjestad/mattepilsindex.git
bun install
bun run dev          # http://localhost:3000 og http://ttk4115.localhost:3000
bun new-subject tma4130 "Matematikk 4N"
```

## Kjernefunksjoner for nye fag

Et nytt fag laget med `bun new-subject` kan ta i bruk det de andre fagene allerede har, uten å skrive det på nytt:

- **Lokalt lager** (`src/shared/state/`): fremgang, notater og bilder i nettleseren, med tidsstempel per nøkkel.
- **Online lagring** (`src/shared/sync/`): frivillig sikkerhetskopi med tilgangskode på e-post. Kontoen gjelder alle fag.
- **Notatsider** (`src/shared/notebook/`): egen editor med formler, bilder og deling i chatten.
- **Live chat og Pilsbot** (`src/chat/`): ett felles rom for alle fag, med en AI-bot som svarer på `@pilsbot`.
- **Formater i LaTeX** (`src/shared/latex/`): AI gjør matte skrevet som tekst om til formler.
- **LLM-kontekst** (`src/shared/context/`): hver side finnes som markdown for chatboter, med `/llms.txt`.
- **Formler og markdown** (`Tex`, `Md` i `src/shared/components/`), tilbakemeldinger og besøkstelling.

Hvordan et fag kobler seg på hver av dem, står i [apps/web/AGENTS.md](apps/web/AGENTS.md). Oversikten over repoet står i [AGENTS.md](AGENTS.md).

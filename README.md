# Mattepils

Eksamensøving per fag. Forsiden ligger på mattepils.no, og hvert fag har sitt eget subdomene.

```sh
git clone --recurse-submodules https://github.com/kristiangjestad/mattepilsindex.git
bun install
bun run dev          # http://localhost:3000 og http://ttk4115.localhost:3000
bun new-subject tma4130 "Matematikk 4N"
```

Oversikten over repoet står i [AGENTS.md](AGENTS.md), og hvordan appen og fagene henger sammen i [apps/web/AGENTS.md](apps/web/AGENTS.md).

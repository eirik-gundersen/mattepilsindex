# Lagring og sync

## Nå: lokalt lager per fag

Hvert fag har et eget lager: `createStore('<kode>')` i `apps/web/src/shared/state/store.ts`. Det ligger i localStorage under prefikset `<kode>:`. Hvert subdomene er en egen origin, så hvert fag har uansett sin egen localStorage.

Lageret har to slags data:

- **Nøkler** (`store.get`, `store.set`, `store.useStored`): én verdi per nøkkel. TTK4115 lagrer alt slik, for eksempel `problems` som én `Record` med alle oppgavene.
- **Rader** (`store.put`, `store.row`, `store.useRows`): én nøkkel per rad, `<samling>/<id>`, med `id` og `updatedAt`. **Nye fag lagrer data slik.** Når to enheter endrer hver sin rad, overskriver de ikke hverandre.
- **Hendelser** (`store.log`): rader i samlingen `events` som aldri endres, bare legges til. Bruk dem til ting som skjer, som forsøk, svar og besøk, og regn ut tellere og statistikk fra dem.
- Nøkler som starter med `ui:` er visningsvalg (åpen/lukket, filtre) og skal ikke synkes.

Hendelser og `__t` vokser med én oppføring per hendelse eller nøkkel. Logg ting brukeren gjør, ikke ting som skjer hvert sekund. Trenger et fag hyppig logging, må lageret få en grense først.

Hver endring stempler nøkkelen med tidspunktet i `__t`. Sletting lagrer tidsstempelet uten verdi. Det er alt en sync trenger.

## Senere: sync mot database (en retning, ikke en spesifikasjon)

Online lagring med snapshots er laget (se `sync.md`). Planen under er for full sync mellom enheter som brukes samtidig.

En enkel versjon av hvordan Linear gjør det, for én person med flere enheter:

- Siste endring vinner, per nøkkel eller rad, ikke for hele lageret. Ingen vekting.
- **Pull:** ved sidelasting, når fanen får fokus og hvert minutt mens den er synlig. Klienten spør etter «endringer siden løpenummer N». Serveren deler ut løpenumrene, så klokkene på enhetene ikke spiller inn.
- **Push:** nøkler med `__t` nyere enn forrige vellykkede push, hvert 10. sekund og når fanen skjules (`sendBeacon`).
- Hendelser slås sammen, de overskriver aldri. En tom ny enhet skal aldri slette data på serveren. Sletting skjer bare med eksplisitt tidsstempel.
- Backend: D1 med `user_id`, `subject`, `key`, `value`, `updated_at` og `seq`, og endepunktene `GET /sync/pull?since=N` og `POST /sync/push` i samme Worker.
- Innlogging må avgjøres før sync kan slås på.

Sync skal kunne legges til som et eget modul ved siden av `store.ts` uten at fagene endres. Hold derfor all tilgang til state inne i lageret.

## TTT4265: automatisk «sett» på videoer

`videos/<id>.watch` lagrer et begrenset sammendrag: videolengde og hvilke av 200 deler som er avspilt. Ingen løpende hendelseslogg. Endringer skrives normalt hvert tiende sekund, ved avsluttet visning og når videoen blir merket som sett.

Bare sammenhengende fremdrift som passer med faktisk medgått tid og avspillingshastighet teller. Søking, pauser og meldingsopphold over 15 sekunder gir ikke dekning av mellomrommet. Gjentakelser teller én gang. Dekningen beholdes mellom besøk i samme nettleser.

Sikkerhetsscoren er `sigmoid(-8 + 12 × dekning + 0,8 × dekning av siste tidel)`. Grensen er 0,95, med minst 80 % dekning. Dette er en vektet heuristikk, ikke en målt statistisk sannsynlighet eller et tilfeldig valg. I praksis trengs omtrent 85–92 % dekning, avhengig av hvor mye av avslutningen som er avspilt.

`seenBy: 'auto'` viser at avkrysningen kom automatisk. Et manuelt klikk på videosiden eller oversikten setter `seenBy: 'manual'` og overstyrer automatikken, også når boksen fjernes. Eldre rader med eksplisitt `seen` regnes også som manuelle. Sporingen gjelder den innebygde spilleren; Canvas og separate Panopto-faner kan ikke spores her.

## Sidenotater (TTT4265 og TDT4160)

Koden er felles i `apps/web/src/shared/sidenotes/`, og hvert fag har sin egen samling i sitt lager. Ett notat er én rad i `notes`, og hører til en side (`page`, f.eks. `/tema/4`). `section` er id-en til delen av siden. Er det notert til markert tekst, er `quote` teksten med formler som `$tex$`, og `before` noen tegn foran. `quote.ts` leser siden på samme form og finner igjen stedet. Er innholdet endret så sitatet ikke finnes, beholdes notatet i panelet uten utheving. Derfor trengs ingen posisjoner i DOM-en, og uthevingen (CSS Custom Highlight API) endrer den ikke. Nettlesere uten støtte viser bare notatene i panelet.

Innhold fra et tema som vises på en annen side (øving), er merket med `data-note-page`, så notatene havner på temaet. I TDT4160 er hver eksamensoppgave merket slik, så notater til en oppgave under Øv havner på eksamenen. I en muntlig runde i TTT4265 er notatene om temaet skjult til fasiten vises.

Notatknappen i hjørnet kan dras et annet sted og skjules med høyreklikk. Plassen (avstand i piksler fra høyre og nedre kant) og om den er skjult ligger i `ui:notat-knapp`, og synkes ikke. Skjult vises den igjen fra bunnteksten og notatsidene (`<ShowNotesTab>`).

Utkastet ligger i `ui:notat-utkast`. I TTT4265 gjelder dette også: notatfeltet som før lå på temasidene (`topics/<tema>.note`), kopieres til raden `notes/tema-<tema>` én gang og blir ellers liggende urørt.

## TTT4265: notatsider

Én rad per side i `pages`, med tittel (`title`), `blocks` som BlockNote-JSON og `trashedAt` for sider i papirkurven. Sider ligger i papirkurven i 30 dager.

Bilder lagres i IndexedDB per fag (`<kode>:filer`). Lageret forsøker å skalere ned rasterbilder til maks 1800 px. Blokkene refererer til bildene med `fil:<id>`, som løses opp til object-URL-er ved visning. Når en side slettes for godt, slettes filer som ingen gjenværende sider bruker.

Bildene ligger utenfor localStorage-eksporten. En sync må laste opp filene separat. Filinnholdet endres aldri, så hver fil trenger bare å lastes opp én gang.

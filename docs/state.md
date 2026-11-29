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

En enkel versjon av hvordan Linear gjør det, for én person med flere enheter:

- Siste endring vinner, per nøkkel eller rad, ikke for hele lageret. Ingen vekting.
- **Pull:** ved sidelasting, når fanen får fokus og hvert minutt mens den er synlig. Klienten spør etter «endringer siden løpenummer N». Serveren deler ut løpenumrene, så klokkene på enhetene ikke spiller inn.
- **Push:** nøkler med `__t` nyere enn forrige vellykkede push, hvert 10. sekund og når fanen skjules (`sendBeacon`).
- Hendelser slås sammen, de overskriver aldri. En tom ny enhet skal aldri slette data på serveren. Sletting skjer bare med eksplisitt tidsstempel.
- Backend: D1 med `user_id`, `subject`, `key`, `value`, `updated_at` og `seq`, og endepunktene `GET /sync/pull?since=N` og `POST /sync/push` i samme Worker.
- Innlogging må avgjøres før sync kan slås på.

Sync skal kunne legges til som et eget modul ved siden av `store.ts` uten at fagene endres. Hold derfor all tilgang til state inne i lageret.

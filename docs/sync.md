# Online lagring

Frivillig sikkerhetskopi av fremgangen i et fag, med en tilgangskode på e-post. Erstatter planen for full sync i `state.md` for nå.

## Antakelser

- Én person bruker én konto, og jobber på én enhet om gangen. Vi trenger ingen sanntidssync eller konflikthåndtering utover «nyeste endring per nøkkel vinner».
- Appen jobber som før mot localStorage og IndexedDB. Serveren får bare snapshots.

## Flyt

1. **Skru på online lagring** (nederst i faget): man skriver e-posten. Serveren lager en konto og en tilgangskode, sender koden på e-post fra `konto@mattepils.no` og setter cookien `mp_konto`. Lagringen starter med en gang; e-posten bekreftes ikke.
2. **Aktiver konto fra tilgangskode** (ved «Tilbakemelding»): man limer inn koden. Serveren setter cookien, klienten henter snapshoten og slår den sammen med det som ligger lokalt.
3. **Glemt koden**: man skriver e-posten, og alle kontoer med den e-posten får nye koder på e-post. Gamle koder slutter å virke. Svaret er det samme om e-posten finnes eller ikke.
4. Samme e-post kan ha flere kontoer. «Skru på» med en e-post som finnes fra før lager en ny konto, aldri tilgang til den gamle. Ellers kunne hvem som helst skrive inn en annens e-post og få dataene.

## Konto og cookie

- Koden er 16 tegn Crockford base32 (80 bit), vist som `XXXX-XXXX-XXXX-XXXX`. Serveren lagrer bare SHA-256 av koden.
- Cookien `mp_konto` holder koden: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=400 dager` og `Domain=.mattepils.no` i produksjon, så den gjelder alle fag. JavaScript ser den aldri; klienten spør `GET /api/konto`.
- D1 (`mattepils-konto`, binding `DB`): `accounts(id, email, code_hash UNIQUE, created_at, last_seen_at, bytes)`, `mail_log(id, account_id, kind, sent_at)` og `attempts(key, at)` for grenser. E-postene ligger i klartekst fordi «glemt koden» trenger dem.
- R2 (`mattepils-konto`, binding `KONTO`): `kontoer/<id>/fag/<fag>.json` (Snapshot) og `kontoer/<id>/filer/<fag>/<filid>`.

## Snapshot og sammenslåing

- Et snapshot er hele fagets lager: `{ v: 1, subject, data, times, savedAt }`. `times` er `__t` fra lageret, også for slettede nøkler. Nøkler som starter med `ui:` eller `sync:` tas aldri med.
- Sammenslåing (aktivering og ved sidelasting): for hver nøkkel vinner den med nyest tidsstempel. Er den nyeste en sletting, slettes nøkkelen.
- Klienten sender snapshot 20 sekunder etter siste endring, og når fanen skjules. Filer i IndexedDB lastes opp når de mangler på serveren, og hentes når et snapshot peker på filer som mangler lokalt.

## Grenser (ingen regninger)

Kontoen er på Workers Paid uten tak, så serveren har egne grenser:

- E-post: 3 000 er inkludert per måned. Serveren sender maks 2 500 per kalendermåned (talt i `mail_log`), maks 3 per e-postadresse per døgn, og maks 5 «skru på»/«glemt» per IP per time.
- Aktivering: maks 10 forsøk per IP per 10 minutter.
- Lagring: maks 6 MB per snapshot, 5 MB per fil og 200 MB per konto. Maks én snapshot per fag per 10 sekunder per konto.
- R2 og D1 holder seg godt innenfor gratisnivåene med disse grensene.

## Personvern

- Vi lagrer e-post, tidspunkter og dataene i faget. Ingen IP-er lagres i klartekst (grensene bruker en hash).
- «Slett konto» sletter raden i D1, alle objekter i R2 og cookien. Dataene på enheten blir liggende.

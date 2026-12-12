# Prioritetinis taisymo planas

**Data:** 2026-12-12

**Žymėjimas:**
- ✅ – ištaisyta šakoje `audit/security-and-quality` ir patikrinta testais;
- 🟡 – ištaisyta, bet dar neįdiegta į gamybą;
- ⬜ – neatlikta.

## A. Būtina prieš platesnį paleidimą (sąlygos statusui „READY WITH CONDITIONS“)

| # | Veiksmas | Susiję ID | Kas atlieka | Būsena |
|---|---|---|---|---|
| A1 | Pritaikyti migraciją `20261213000100_audit_hardening.sql` gamybinėje DB | SEC-01, SEC-05, SEC-07, DB-02 | Asistentas, gavęs savininko patvirtinimą | ✅ pritaikyta ir patikrinta 2026-12-12 |
| A2 | Įdiegti šakos `audit/security-and-quality` kodą: sujungti į `main` → Vercel diegimas | SEC-02, SEC-04, MAIL-01/02, DB-04, UX-01, UX-05, GDPR-01 | Asistentas, gavęs patvirtinimą | ✅ `main` → Vercel diegimas READY 2026-12-12 |
| A3 | Po diegimo patikrinti gamyboje: kvietimą, užklausą su failu, rezultato atsisiuntimą, slaptažodžio atkūrimą | – | Savininkas + asistentas | Dalinai: atvirojo nukreipimo pataisa, antraštės ir klaidų nebuvimas patikrinti; naudotojo veiksmus turi patikrinti savininkas |
| A4 | Atšaukti pokalbyje atskleistą Brevo SMTP raktą, sukurti naują, atnaujinti Vercel `SMTP_PASSWORD` ir Supabase SMTP | INFRA (§7.1) | Savininkas | ✅ atlikta 2026-12-12: naujas raktas Vercel ir Supabase, abu laiškų tipai patikrinti, senas raktas ištrintas (savininko patvirtinimas) |
| A5 | Įjungti `main` šakos apsaugą: privalomas CI, draudimas įrašyti tiesiogiai (force push) | INFRA-02 | Savininkas (GitHub nustatymai) | ⬜ |
| A6 | Supabase Auth: įjungti „Leaked password protection“ | SEC-09 | Savininkas (Supabase skydelis) | ⬜ |
| A7 | Atsarginių kopijų planas: Pro planas su PITR arba reguliarus `pg_dump` ir saugyklos eksportas. Bent kartą išbandyti atkūrimą | INFRA-08 | Savininkas | ⬜ |
| A8 | Teisinis privatumo politikos, DPA ir nepilnamečių duomenų įvertinimas. Nustatyti saugojimo terminus | GDPR §4, GDPR-05 | Savininkas + teisininkas / DAP | ⬜ |

**Diegimo tvarka A1–A2:**

1. Migracija.
2. Patikra, kad senas kodas veikia (migracija suderinama atgal).
3. Kodo sujungimas.
4. Dūmų (smoke) testas.

Migracijos atšaukimas, jei prireiktų:

- `drop trigger request_files_verify / deliverables_verify`;
- grąžinti `grant insert on … to authenticated`.

## B. Per artimiausias 2–4 savaites

| # | Veiksmas | ID | Rimtumas |
|---|---|---|---|
| B1 | Atskirti peržiūros (preview) diegimus nuo gamybinės DB: atskiras Supabase projektas arba peržiūrų išjungimas. Pašalinti `SMTP_PASSWORD` ir `CRON_SECRET` iš peržiūros aplinkos | INFRA-05, SEC-08, GDPR-07 | P2/P3 |
| B2 | Nuosavas domenas + Brevo domeno patvirtinimas (SPF, DKIM, DMARC). Siuntėjas – ne Gmail | INFRA-09 | P2 |
| B3 | Klaidų stebėsena (pvz., Sentry) ir Cron „heartbeat“ / įspėjimai | INFRA-06 | P2 |
| B4 | Įtraukti e2e testus į CI (Playwright + vietinė Supabase, jau naudojama saugumo testams) | INFRA-04 | P3 |
| B5 | Įjungti Dependabot saugumo atnaujinimus. Repozitoriją padaryti privačią | INFRA-01, INFRA-03 | P3 |
| B6 | Patikrinti, ar Vercel Cron vykdomas: per pirmąsias 24 val. po diegimo stebėti žurnalus (Hobby saugo 1 val.) arba įdiegti „heartbeat“ | INFRA-06 | P3 |
| B7 | Testuoti iOS Safari ir Android Chrome naršyklėse realiuose įrenginiuose: failų įkėlimą, grotuvą, formas | UX-02 | P3 |

## C. Planuojami patobulinimai (P3–P4)

| # | Veiksmas | ID |
|---|---|---|
| C1 | Griežtas CSP su `nonce` per `proxy.ts` (`script-src 'self' 'nonce-…'`). Išbandyti su visais e2e testais | SEC-03 |
| C2 | Failų turinio patikra (magic bytes) ir antivirusinis skenavimas įkėlus failą (pvz., ClamAV funkcija) | SEC-06 |
| C3 | `createRequest` idempotentiškumo raktas (kliento UUID, `unique`) | DB-10 |
| C4 | Optimistinis užrakinimas administratoriaus redagavimui (`updated_at` patikra) | DB-08, UX-04 |
| C5 | `unique (request_id, version_number, file_name)` rezultatams arba serverio skaičiuojama versija | DB-06 |
| C6 | Paieškos termino validacija: leisti tik raides, skaičius, tarpus ir `-` | SEC-11 |
| C7 | Savitarnos duomenų eksportas mokytojui (JSON + failų archyvas) | GDPR-02 |
| C8 | Automatiniai testai: paskyros prisijungimo ribai, `updateSettings` saugyklos klaidai, el. laiškų pakartojimui (su Mailpit) | TEST-REPORT §4 |
| C9 | Rankinis prieinamumo testas su NVDA / VoiceOver | UX-03 |
| C10 | `pg_trgm` indeksai paieškai, kai duomenų bus > 10 000 užklausų. Peržiūrėti nenaudojamus indeksus | PERF-02, DB-09 |
| C11 | Jei bus įjungta atvira registracija – el. pašto patvirtinimas vietoj `email_confirm: true` | SEC-10 |
| C12 | Apkrovos testas atskiroje (ne gamybinėje) aplinkoje | PERFORMANCE §3 |
| C13 | Produkto sprendimas: ar mokytojas gali iš naujo atidaryti užbaigtą užklausą | DB-07 |
| C14 | Įvertinti Vercel Pro planą, jei naudojimas organizacinis | INFRA-07 |

## D. Jau atlikta šio audito metu

| ID | Problema | Įrodymas |
|---|---|---|
| P0-01 | `service_role` teisės (gamyboje) | Kvietimai ir laiškai veikia (savininko patvirtinimas) |
| SEC-01 | Failų įrašų apėjimas per PostgREST | 5 saugumo testai ✅ |
| SEC-02 | Atvirasis nukreipimas | Vieneto (krenta be pataisos) + e2e ✅ |
| SEC-04 | Paskirstytas spėjimas | Kodo pataisa; testo nėra (C8) |
| SEC-05 | `created_at` klastojimas | Saugumo testas ✅ |
| SEC-07 | Ribotuvo lenktynių sąlyga | Lygiagretumo testas ✅ |
| MAIL-01/02 | Prarasti laiškai, nėra laukimo laikų | Integracinis bandymas ✅ |
| DB-02 | Trūkstamas indeksas | Migracija ✅ |
| DB-04 | Trynimo seka | E2E ✅ |
| UX-01 | Perpildymas mobiliuosiuose | 10 pločių e2e ✅ |
| UX-05 | Saugyklos ribos neatitikimas | Kodo pataisa; testo nėra (C8) |
| GDPR-01 | Paskyros trynimas | E2E ✅ |
| GDPR-03 | Tvarkytojai politikoje | Kodo peržiūra |

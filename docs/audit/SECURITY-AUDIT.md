# Kibernetinio saugumo auditas

**Data:** 2026-12-12 · **Šaka:** `audit/security-and-quality` · **Bazinė versija:** `main` @ `e1541f2`

## 1. Apimtis ir metodika

**Ką tikrinau:**

- Visą serverio kodą:
  - `src/server/actions/*` – visi serverio veiksmai;
  - `src/app/api/*` – maršrutai;
  - `src/app/auth/*` – prisijungimo nukreipimai;
  - `src/proxy.ts` – sesijų tarpinė programinė įranga;
  - `src/lib/*` – pagalbinės bibliotekos.
- Visas Supabase migracijas: RLS taisykles, SECURITY DEFINER funkcijas, teises (grants) ir Storage taisykles.
- Gamybines HTTP antraštes.
- Git istoriją, ar joje nėra paslapčių.
- Supabase saugumo patarėjo (security advisor) rezultatus gamybiniame projekte.

**Kaip tikrinau:**

- Įsilaužimo scenarijus bandžiau **tik izoliuotoje vietinėje aplinkoje**. Tai Supabase Docker konteineryje ir produkcinis Next.js build'as (`npm run build && npm start`).
- Gamybinėje sistemoje atlikau tik skaitymo patikras:
  - HTTP antraštes;
  - teisių (`grants`) užklausas `information_schema` lentelėse;
  - patarėjų (advisors) rezultatus.
- Jokių duomenų gamyboje nekeičiau ir netryniau.

**Ko netikrinau:**

- Automatinio pažeidžiamumų skenavimo (DAST) gamybai neleidau, nes jis galėtų pažeisti sistemą.
- Supabase Auth (GoTrue) vidinių ribų ir Vercel WAF gamyboje netikrinau.

Rimtumo skalė: P0 kritinė, P1 didelė, P2 vidutinė, P3 maža, P4 informacinė.

## 2. Patvirtintos problemos

### P0-01 – `service_role` neturėjo teisių lentelėms (rasta diegimo metu)

| Laukas | Reikšmė |
|---|---|
| Rimtumas | **P0** (veiklos sutrikimas) |
| Vieta | Supabase gamybinis projektas; `supabase/migrations/*` (trūko `grant ... to service_role`) |
| Aprašymas | Nauji Supabase debesies projektai pagal nutylėjimą nebesuteikia teisių `service_role` rolei. Visi serverio veiksmai, naudojantys administratoriaus klientą, gaudavo klaidą `42501 permission denied`. |
| Poveikis | Neveikė kvietimai, el. laiškų eilė ir failų saugojimo tvarkos taikymas. |
| Atkūrimas | Gamyboje: „Pakviesti mokytoją“ → klaida „Nepavyko sukurti pakvietimo“. Vercel žurnale – `42501`. |
| Kodėl testai neaptiko | Vietinis `supabase start` vis dar suteikia numatytąsias teises, todėl vietinė aplinka skyrėsi nuo debesies. |
| Sprendimas | Migracija `20261212000700_service_role_grants.sql` |
| Ištaisyta? | **Taip.** Pritaikyta gamyboje. Naudotojas patvirtino, kad kvietimo ir slaptažodžio atkūrimo laiškai ateina. |
| Testas | Rankinis gamyboje (kvietimas). Teisės patikrintos `information_schema.role_table_grants` lentelėje. |

### SEC-01 – Failo įrašą buvo galima sukurti tiesiogiai per PostgREST, apeinant serverio patikras

| Laukas | Reikšmė |
|---|---|
| Rimtumas | **P2** |
| Vieta | `supabase/migrations/20261212000200_rls_policies.sql:113–122` (`request_files_insert`); analogiškai `deliverables` |
| Aprašymas | Taisyklė tikrino tik `storage_path` prefiksą (`{uid}/...`). Prisijungęs mokytojas galėjo `POST /rest/v1/request_files` tiesiogiai ir įrašyti: bet kokį `file_name` (pvz. `.exe` arba su `/`), suklastotą `file_size` ir `file_type`, neegzistuojantį objektą, `message_id` iš kitos užklausos. Taip pat galėjo nurodyti `created_at` ir `id`. Plėtinio ir MIME patikros buvo tik serverio veiksme. |
| Poveikis | Administratorius matytų klaidinantį failo pavadinimą ar tipą („daina.mp3“, nors objektas – kitas). Būtų sugadinta ataskaitų ir dydžio statistika, atsirastų „vaiduoklių“ įrašų. Kitų naudotojų duomenų skaityti nebuvo galima, nes `can_access_request` riboja. |
| Atkūrimas | Vietinėje DB: mokytojo sesija → `supabase.from('request_files').insert({file_name:'x.exe', file_size:1, storage_path:'{uid}/r/nera.bin', ...})` – įrašas sukurtas. |
| Kodėl testai neaptiko | RLS testai tikrino tik **prieigą** prie kitų užklausų, bet ne įrašų turinio vientisumą. |
| Sprendimas | `20261213000100_audit_hardening.sql`: trigeris `verify_file_row()`. Jis reikalauja, kad objektas egzistuotų tinkamame `bucket` ir priklausytų `auth.uid()`. Plėtinys tikrinamas pagal leidžiamų sąrašą, o pavadinime negali būti `/`, `\` ir valdymo simbolių. Dydis ir tipas imami iš `storage.objects.metadata`, `created_at = now()`. `message_id` turi priklausyti tai pačiai užklausai. Teisės įterpti suteiktos tik nurodytiems stulpeliams. |
| Ištaisyta? | **Taip, šakoje ir vietinėje DB.** Gamyboje migracija **dar nepritaikyta** (reikia patvirtinimo). |
| Testas | `tests/security/rls.test.mjs` – 5 SEC-01 testai (`.exe`, neegzistuojantis objektas, dydis/tipas iš saugyklos, svetimos užklausos žinutė, svetimas objektas net administratoriaus sesijai) – praeina. |

### SEC-02 – Atvirasis nukreipimas (open redirect) prisijungimo nuorodose

| Laukas | Reikšmė |
|---|---|
| Rimtumas | **P2** |
| Vieta | `src/lib/auth-schemas.ts:45` (`safeNextPath`), naudojama `src/app/auth/confirm/route.ts:15`, `src/app/auth/callback/route.ts:9`, `src/app/(auth)/actions.ts:46` |
| Aprašymas | Funkcija atmesdavo `//` ir `/\`, bet ne `/%09/evil.example`. Naršyklės URL analizatorius (WHATWG) pašalina tabuliacijos ir naujos eilutės simbolius, todėl `/\t/evil.example` tampa `//evil.example` – kito domeno adresu. |
| Poveikis | Sukčiavimo (phishing) laiškas su tikru `pagalba-mokytojams.vercel.app` adresu galėtų po prisijungimo nukreipti į svetimą svetainę. |
| Atkūrimas | `GET /auth/confirm?token_hash=x&type=recovery&next=/%09/evil.example` → `Location` rodė į išorinį domeną (vietinis build'as). |
| Kodėl testai neaptiko | Vienetinių testų šiai funkcijai nebuvo. |
| Sprendimas | Atmetami valdymo simboliai ir `\`. Kelias analizuojamas per `new URL(next, base)`, reikalaujama to paties origin, grąžinamas tik `pathname+search+hash`. |
| Ištaisyta? | **Taip** |
| Testas | `tests/unit/safe-next-path.test.mjs` (3 testai; be pataisos 1 krenta – patikrinta per `git stash`). `tests/e2e/audit.spec.ts` „saugumo antraštės ir atvirasis nukreipimas“ (307, ne į išorinį domeną). |

### SEC-04 – Paskirstytas slaptažodžio spėjimas (brute force) iš daug IP adresų

| Laukas | Reikšmė |
|---|---|
| Rimtumas | **P3** |
| Vieta | `src/app/(auth)/actions.ts:36` |
| Aprašymas | Riba buvo tik `login:{ip}:{email}` (8 per 10 min.). Užpuolikas, keisdamas IP, galėjo bandyti neribotai. |
| Poveikis | Silpnų slaptažodžių atspėjimas. Šią riziką mažina Supabase Auth vidinės ribos. Slaptažodžio politika – min. 8 simboliai, raidės ir skaičiai (`src/lib/auth-schemas.ts:5–9`) – yra vidutinė, todėl ribojimas svarbus. |
| Atkūrimas | Analizuojant kodą (gamyboje nebandyta). |
| Kodėl testai neaptiko | Testai tikrino vieno IP ribą. |
| Sprendimas | Papildoma riba paskyrai: `login-account:{email}` – 30 per valandą. |
| Ištaisyta? | **Taip** |
| Testas | Patikrinta e2e metu: kartojant prisijungimus, vietinis ribotuvas užblokavo bandymus (teko išvalyti `rate_limit_events`). Atskiro automatinio testo paskyros ribai nėra – žr. REMEDIATION-PLAN. |

### SEC-05 – Naudotojas galėjo suklastoti `created_at` ir `id` stulpelius

| Laukas | Reikšmė |
|---|---|
| Rimtumas | **P4** |
| Vieta | Teisės `grant insert on request_files/request_links/deliverables to authenticated` (visi stulpeliai) |
| Poveikis | Galėjo būti suklaidinta failų chronologija, o saugojimo tvarka (retention) – apeita. |
| Sprendimas | Įterpimo teisės suteiktos tik reikalingiems stulpeliams. Be to, trigeris priverstinai nustato `created_at = now()`. |
| Ištaisyta? | **Taip** (šakoje ir vietinėje DB) |
| Testas | `rls.test.mjs` „SEC-05: created_at negalima suklastoti“ |

### SEC-07 – Ribotuvo lenktynių sąlyga (race condition)

| Laukas | Reikšmė |
|---|---|
| Rimtumas | **P3** |
| Vieta | `public.check_rate_limit` (pradinė schema) |
| Aprašymas | „Suskaičiuok, tada įterpk“ be užrakto. Lygiagrečios užklausos galėjo viršyti ribą. |
| Sprendimas | `pg_advisory_xact_lock(hashtextextended('rate:'||key,0))`. `EXECUTE` teisė atimta iš `anon` ir `authenticated`. |
| Ištaisyta? | **Taip** (šakoje ir vietinėje DB) |
| Testas | `rls.test.mjs` „SEC-07“: 12 lygiagrečių kvietimų su riba 3 → lygiai 3 `true`. |

> Pastaba: pradinė problema nustatyta analizuojant kodą. Testas patvirtina, kad po pataisos riba nepažeidžiama, bet lenktynių sąlygos iki pataisos atskiru testu neatkūriau.

## 3. Nustatytos, bet neištaisytos problemos

| ID | Problema | Rimtumas | Vieta | Kodėl neištaisyta |
|---|---|---|---|---|
| SEC-03 | CSP neturi `script-src`/`style-src`, todėl XSS atveju naršyklė neapsaugotų papildomai. Supabase SSR sesijos slapukai nėra `HttpOnly`: tai bibliotekos `@supabase/ssr` dizainas, naršyklės klientas juos skaito. | P3 | `next.config.ts:8` | Griežtam CSP reikia nonce per `proxy.ts`. Tai keičia visų puslapių atvaizdavimą (dinaminis režimas), todėl reikia atskiro testavimo. XSS rizika maža: React automatiškai koduoja tekstą, `dangerouslySetInnerHTML` nenaudojamas (patikrinta `grep`), o el. laiškų HTML koduojamas (`&lt;script&gt;` – patikrinta Mailpit). |
| SEC-06 | Failai tikrinami tik pagal plėtinį ir deklaruotą MIME. Nėra turinio (magic bytes) patikros ir antivirusinio skenavimo. | P3 | `src/lib/files.ts`, Storage `allowed_mime_types` | Reikia išorinės paslaugos (pvz., ClamAV). Rizika mažinama: failai pateikiami tik per trumpai galiojančias pasirašytas nuorodas iš Supabase Storage domeno, ne iš programos domeno (todėl negali vykdyti skriptų programos kontekste), o įkelti gali tik pakviesti naudotojai. |
| SEC-08 | Peržiūros (preview) diegimai naudoja **gamybinę** Supabase DB (`NEXT_PUBLIC_*` kintamieji nustatyti visoms aplinkoms). | P2/P3 | Vercel projekto aplinkos kintamieji | Reikia infrastruktūros sprendimo (atskiras Supabase projektas). Rizika mažinama: `SUPABASE_SECRET_KEY` nustatytas tik gamybai, o peržiūros apsaugotos Vercel SSO. Plačiau: INFRASTRUCTURE-AUDIT. |
| SEC-09 | Išjungta Supabase „Leaked password protection“ (HaveIBeenPwned patikra). | P3 | Supabase Auth nustatymai | Išorinis veiksmas: įjungiama Supabase skydelyje (gali priklausyti nuo plano). |
| SEC-10 | Registracijos veiksmas kuria naudotoją su `email_confirm: true`, t. y. el. paštas nepatvirtinamas. | P3 (sąlyginė) | `src/app/(auth)/actions.ts:74` | Šiuo metu **registracija išjungta**, mokytojai tik kviečiami (`:178` – kvietimui tai korektiška, nes el. paštą patvirtina kvietimo nuoroda). Jei registraciją kada nors įjungtumėte, reikia el. pašto patvirtinimo. |
| SEC-11 | Administratoriaus paieškos terminas įterpiamas į PostgREST `or()` filtrą. Valomi `%,()*\`, bet ne `"` ar `.`. | P4 | `src/lib/admin-requests.ts:47–49` | Prieinama tik administratoriui. Blogiausiu atveju – užklausos klaida, ne teisių išplėtimas (RLS galioja). |
| SEC-12 | Supabase Auth IP ribos (rate limits) gali taikytis Vercel serverio IP, nes prisijungimas vyksta per serverio veiksmą. | P4 (galima) | `signIn` serverio veiksmas | **Nepatvirtinta** – gamyboje netikrinta, kad nepažeisčiau paslaugos. |

## 4. Patikrinta ir veikia

- **Kiekvienas serverio veiksmas tikrina teises.**
  - Kiekviena `"use server"` funkcija `src/server/actions/*` kviečia `requireActor()` arba `requireAdmin()`. Patikrinta kodo peržiūra.
  - `/admin/*` puslapius saugo `requireAdminPage()` (`src/app/admin/layout.tsx:10`). E2E testas `workflow.spec.ts:87` tikrina, kad kitas mokytojas negauna svetimos užklausos ir negali patekti į `/admin/dashboard`.
- `src/app/(auth)/actions.ts` veiksmai (prisijungimas, kvietimo priėmimas, atkūrimas) sąmoningai vieši, bet ribojami pagal dažnį.
- **RLS izoliacija.** 36 saugumo testai su tikromis JWT sesijomis prieš vietinę DB patikrina, kad mokytojas nemato kito mokytojo užklausų, failų, žinučių ir pranešimų, negali keisti statuso ir negali pakelti savo rolės.
- **Failų atsisiuntimas.** `src/app/api/files/[kind]/[id]/route.ts`:
  - UUID validacija;
  - įrašas skaitomas naudotojo vardu, todėl galioja RLS;
  - pasirašyta nuoroda galioja 120 s atsisiuntimui ir 1800 s perklausai.
- **Cron maršrutas.** `src/app/api/cron/maintenance/route.ts` tikrina `CRON_SECRET` per `timingSafeEqual`, reikalauja min. 16 simbolių ir grąžina 401.
- **Paslaptys.**
  - Git istorijoje paslapčių nerasta (skenuota `git log -p` pagal raktų šablonus).
  - `.env*` failai įtraukti į `.gitignore`.
  - `SUPABASE_SECRET_KEY` naudojamas tik `src/lib/supabase/admin.ts`, kuris importuoja `server-only`.
  - Kliento JS paketuose slaptųjų raktų nerasta: `.next/static` paieška pagal `sb_secret_`, `SUPABASE_SECRET`, `SMTP_PASSWORD`, `CRON_SECRET` rado tik supabase-js bibliotekos prefikso patikrą, ne raktą.
- **HTTP antraštės gamyboje:** HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, dalinis CSP (`frame-ancestors 'none'`, `object-src 'none'`, `base-uri`, `form-action`).
- **SECURITY DEFINER funkcijos** turi `search_path = ''`. Patarėjas (advisor) praneša apie 8 funkcijas, kurias gali vykdyti `authenticated`. Peržiūrėjau kiekvieną: jos pačios tikrina `auth.uid()` ir (arba) `is_admin()` – tai sąmoningas sprendimas.
- **`rate_limit_events`** be RLS taisyklių – sąmoningai, nes lentelę pasiekia tik `service_role`. Tai patvirtina patarėjo pranešimas ir teisių užklausa.
- **Priklausomybės:** `npm audit` – 0 pažeidžiamumų (2026-12-12).
- **GitHub:** secret scanning ir push protection įjungti.

## 5. Nepatikrinta (nėra prieigos arba sąmoningai neatlikta)

- Dinaminis įsilaužimo testavimas (DAST) gamyboje – sąmoningai neatliktas.
- GitHub Dependabot įspėjimai – API užblokavo tinklo tarpinis serveris.
- Supabase Auth konfigūracija (JWT galiojimas, sesijų trukmė, MFA) – MCP įrankis šių nustatymų neteikia.
- Vercel Firewall / WAF taisyklės.

## 6. Išorinis veiksmas

- Brevo SMTP raktas buvo įklijuotas pokalbyje su asistentu. Raktas į ataskaitą **nekopijuojamas**. Rekomenduota jį nedelsiant atšaukti ir sugeneruoti naują. **Atlikta 2026-12-12** – senas raktas ištrintas, naujas veikia (savininko patvirtinimas).
- Įjungti „Leaked password protection“ (SEC-09).

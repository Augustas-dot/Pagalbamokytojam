# Infrastruktūros auditas: GitHub, Vercel, Supabase, SMTP, Cron, diegimo procesas

**Data:** 2026-12-12

**Šaltiniai:**
- GitHub API (repozitorija, šakų apsauga, saugumo nustatymai, CI paleidimai);
- Vercel MCP (projektas, aplinkos kintamųjų sąrašas **be reikšmių**, diegimai, žurnalai);
- Supabase MCP (migracijos, saugumo ir našumo patarėjai);
- `vercel.json`, `.github/workflows/ci.yml`.

> Šioje ataskaitoje nėra jokių paslapčių reikšmių. Aplinkos kintamieji nurodyti tik pavadinimais ir aplinkomis.

## 1. GitHub

| Patikra | Rezultatas | Vertinimas |
|---|---|---|
| Matomumas | **Viešas** | Kodas neturi paslapčių (patikrinta istorija). Tačiau viešai matomos ir DB schema, RLS taisyklės ir galimos silpnos vietos. Rekomenduoju padaryti privatų (INFRA-01). |
| `main` šakos apsauga | **Nėra** | Galima tiesiogiai įrašyti (push) į `main`, todėl Vercel iš karto įdiegtų netestuotą kodą (INFRA-02). |
| Secret scanning / push protection | Įjungta | ✓ |
| Dependabot saugumo atnaujinimai | Išjungti | INFRA-03 |
| Dependabot įspėjimai | **Nepatikrinta** – API užklausą užblokavo tinklo tarpinis serveris | – |
| CI | `ci.yml` paleidžiamas visoms šakoms. Žingsniai: tipų patikra, lint, vieneto testai, build, saugumo testai su vietine Supabase. Paskutiniai paleidimai sėkmingi. | ✓ |
| CI aprėptis | E2E (Playwright) testai CI **neleidžiami** – tik vietoje | INFRA-04 |

## 2. Vercel

| Patikra | Rezultatas |
|---|---|
| Planas | Hobby |
| Regionas | `fra1` (`vercel.json`) – tame pačiame regione kaip Supabase (Frankfurtas) ✓ |
| Gamybos adresas | `pagalba-mokytojams.vercel.app` (be nuosavo domeno) |
| Cron | `/api/cron/maintenance`, `17 3 * * *` (kartą per parą). Hobby planas leidžia tik kasdienius cron darbus; vykdymo laikas gali svyruoti iki valandos. |
| Žurnalų saugojimas | Hobby planas runtime žurnalus saugo **1 valandą**. Todėl Cron vykdymo ir nakties klaidų istorijos patikrinti negalėjau (INFRA-06). |

**Aplinkos kintamieji (be reikšmių):**

| Kintamasis | Tipas | Aplinkos |
|---|---|---|
| `SUPABASE_SECRET_KEY` | sensitive | **tik production** ✓ |
| `SMTP_PASSWORD` | sensitive | production, preview |
| `CRON_SECRET` | sensitive | production, preview |
| `SMTP_USER` | encrypted | production, preview |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | plain | production, preview |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `EMAIL_FROM` | plain | production, preview, development |

**INFRA-05 (P2/P3) – peržiūros (preview) diegimai jungiasi prie gamybinės DB.**

- `NEXT_PUBLIC_SUPABASE_URL` peržiūros aplinkoje rodo į gamybinį projektą. Todėl bet kurios šakos peržiūros diegimas naudoja **realius mokytojų duomenis** per naršyklės klientą (RLS galioja).
- Serverio raktas (`SUPABASE_SECRET_KEY`) peržiūrose nenustatytas, todėl kvietimai ir el. laiškų eilė ten neveiks. Bet peržiūroje esantis kodas, kuris dar neperžiūrėtas, vis tiek pasiekia gamybinę DB naudotojo vardu.
- Peržiūrose taip pat yra `SMTP_PASSWORD`: peržiūros kodas galėtų siųsti laiškus realiems adresatams.
- **Rekomendacija:** sukurti atskirą Supabase projektą peržiūroms (arba išjungti peržiūrų diegimus). Iš peržiūros aplinkos pašalinti `SMTP_PASSWORD` ir `CRON_SECRET`.
- **Rizikos mažinimas:** Vercel peržiūros apsaugotos prisijungimu (Deployment Protection / SSO).

**INFRA-07 (P4) – Vercel Hobby plano naudojimo sąlygos.** Hobby planas pagal Vercel sąlygas skirtas asmeniniam, nekomerciniam naudojimui. Jei platforma bus naudojama mokyklos ar organizacijos veiklai, reikia įvertinti, ar tinka Pro planas. Tai sprendžia savininkas, ne aš.

## 3. Supabase

| Patikra | Rezultatas |
|---|---|
| Regionas | Frankfurtas (ES) ✓ |
| Migracijos gamyboje | `…000100`–`…000700` ✓; `20261213000100_audit_hardening` ✓ (2026-12-12) |
| Saugumo patarėjas | Žr. SECURITY-AUDIT §4: visi pranešimai paaiškinti, išskyrus išjungtą „Leaked password protection“ (SEC-09) |
| Našumo patarėjas | 10 neindeksuotų išorinių raktų, 4 nenaudojami indeksai (DB-09) |
| Registracija | Išjungta (naudotojas patvirtino) ✓ |
| SMTP (Auth laiškai) | Sukonfigūruotas Brevo, lietuviškas slaptažodžio atkūrimo šablonas. Naudotojas patvirtino, kad laiškai ateina. |
| Atsarginės kopijos | **Nepatikrinta** (INFRA-08) |

**INFRA-08 (P2) – atsarginių kopijų ir atkūrimo plano nėra.**

- Nemokamame Supabase plane nėra atkūrimo į bet kurį laiko momentą (PITR). Kasdienių kopijų atsisiuntimas iš skydelio ribotas.
- Saugyklos failai (muzika, rezultatai) DB kopijose **nesaugomi**.
- Neaktyvūs nemokami projektai Supabase sąlygose gali būti pristabdyti. **Patikrinkite dabartines plano sąlygas.**
- **Rekomendacija:**
  - Pro planas arba reguliarus `pg_dump` su šifruota saugykla;
  - periodinis saugyklos failų eksportas;
  - bent vienas dokumentuotas atkūrimo bandymas.

## 4. SMTP (Brevo)

| Patikra | Rezultatas |
|---|---|
| Transportas | `smtp-relay.brevo.com:587`, STARTTLS (`SMTP_SECURE=false` su 587 – teisinga) |
| Siuntėjas | Asmeninis Gmail adresas (INFRA-09) |
| SPF / DKIM / DMARC | **Nepatikrinta** – nėra nuosavo domeno ir DNS prieigos |
| Laukimo laikai ir pakartojimai | **Ištaisyta** (MAIL-01/02, žr. žemiau) |

**INFRA-09 (P2) – siuntėjas yra Gmail adresas, siunčiama per Brevo.**

- Gmail domeno DMARC politika gali lemti, kad laiškai, siųsti per trečiosios šalies serverį „Gmail“ vardu, pateks į šlamštą arba bus atmesti, ypač Gmail ir Outlook gavėjams.
- Šiuo metu laiškai ateina (patvirtinta naudotojo), tačiau tai nėra garantija visiems gavėjams.
- **Rekomendacija:** nuosavas domenas, patvirtintas Brevo su DKIM ir DMARC.

**MAIL-01 (P2) – laiškai galėjo būti prarasti. Ištaisyta.**

- **Problema:** `dispatchPendingEmails` (`src/lib/email.ts:87`, versija `e1541f2`) pranešimus pažymėdavo `emailed_at` **prieš** siuntimą. Jei SMTP klaida, žyma likdavo, ir laiškas būdavo prarastas be jokio pėdsako. Be to, imami tik pranešimai, ne senesni nei 1 valanda. Kadangi atsarginis Cron vykdomas kartą per parą, senesni neišsiųsti pranešimai niekada nebūdavo išsiunčiami.
- **Pataisa:** taikomas 24 valandų langas. Laikinos klaidos atpažįstamos (`isRetryable`: nėra atsakymo kodo arba kodas < 500). Tokiu atveju likusi eilė grąžinama (`emailed_at = null`), o siuntimas nutraukiamas.
- **Patikrinta integraciniu bandymu su vietine DB:**
  - nepasiekiamas SMTP (1 prievadas) → išsiųsta 0, `emailed_at = null`;
  - Mailpit → išsiųsta 1, `emailed_at` nustatytas.

**MAIL-02 (P2) – nebuvo SMTP laukimo laikų. Ištaisyta.**

- Nustatyti laukimo laikai: `connectionTimeout` 10 s, `greetingTimeout` 10 s, `socketTimeout` 20 s.

## 5. Diegimo procesas

1. Kodas į `main` → Vercel automatiškai diegia į gamybą.
2. DB migracijos gamyboje taikomos **rankiniu būdu** (šiame projekte – per Supabase MCP). Automatinio migracijų diegimo ir patikros, kad kodas ir schema suderinti, nėra.
3. Atšaukimas: Vercel „Instant Rollback“ kodui. DB migracijoms atšaukimo skriptų nėra.

**INFRA-10 (P3):** dokumentuoti diegimo tvarką (migracija → kodas → dūmų testas) ir kiekvienai migracijai paruošti atšaukimo SQL.

## 6. Stebėsena

**INFRA-06 (P2):**

- Nėra klaidų stebėsenos (Sentry ar panašaus įrankio) ir įspėjimų.
- Vercel žurnalai saugomi 1 valandą.
- Cron klaidos ir el. laiškų nesėkmės liktų nepastebėtos.

**Rekomendacija:**
- klaidų stebėsenos įrankis;
- Cron atsakymo stebėjimas (pvz., „heartbeat“ paslauga);
- arba bent Vercel Log Drain.

## 7. Išorinio veiksmo reikalaujantys punktai

1. **Brevo SMTP raktas buvo atskleistas pokalbyje.** Jį reikia atšaukti, sugeneruoti naują ir atnaujinti Vercel `SMTP_PASSWORD` bei Supabase SMTP nustatymus. **Atlikta 2026-12-12**: naujas raktas įrašytas Vercel (`SMTP_PASSWORD` atnaujintas, perdiegta) ir Supabase; abu laiškų tipai ateina; senas raktas ištrintas (savininko patvirtinimas).
2. Įjungti `main` šakos apsaugą: privalomas CI ir draudimas įrašyti tiesiogiai (force push).
3. Repozitoriją padaryti privačią (rekomendacija).
4. Įjungti Dependabot saugumo atnaujinimus.
5. Supabase: įjungti „Leaked password protection“.
6. Atskirti peržiūros aplinką nuo gamybinės DB (INFRA-05).
7. Nuosavas domenas + SPF/DKIM/DMARC (INFRA-09).
8. Atsarginių kopijų planas (INFRA-08).

## 8. Vertinimas

**DevOps ir infrastruktūra: 58/100.**

- **Teigiama:** CI veikia, regionai ES, paslaptys atskirtos nuo kodo, serverio raktas tik gamyboje.
- **Trūkumai:** nėra šakos apsaugos, peržiūros naudoja gamybinę DB, nėra stebėsenos ir atsarginių kopijų, migracijos taikomos rankiniu būdu.

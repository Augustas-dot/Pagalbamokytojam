# Duomenų bazės auditas: PostgreSQL, RLS, saugykla (Storage), trigeriai, funkcijos ir indeksai

**Data:** 2026-12-12

**Šaltiniai:**
- 8 migracijos `supabase/migrations/`;
- vietinė Supabase (Docker) DB su pritaikytomis visomis migracijomis;
- gamybinis projektas – tik skaitymo režimu: `information_schema` užklausos, Supabase saugumo ir našumo patarėjų (advisors) ataskaitos, migracijų sąrašas.

## 1. Struktūra (patikrinta vietinėje DB)

| Objektas | Būsena |
|---|---|
| `public` lentelės | 12. RLS **įjungtas visose** (`pg_class.relrowsecurity = true`). |
| RLS taisyklės | 27 (`public` + `storage`) |
| SECURITY DEFINER funkcijos | 27. Visos turi `set search_path = ''`. |
| Trigeriai | 15. Apsaugo profilio stulpelius (`profiles_protect_columns`), kuria užklausos numerį ir veiklos žurnalą, siunčia pranešimus, tikrina failų įrašus (`*_verify`, nauja). |
| Indeksai | 38 |
| Saugyklos (buckets) | `request-files`, `deliverables`. Abi privačios (`public = false`), 39 leidžiami MIME tipai. Vietinė dydžio riba – 200 MB. |
| pg_cron | `pagalba-event-reminders` (`0 6 * * *`) |

## 2. Patvirtintos problemos

### DB-01 (P0) – `service_role` teisės debesies projekte
Žr. SECURITY-AUDIT P0-01. **Ištaisyta ir pritaikyta gamyboje** (`20261212000700`).

### DB-02 (P3) – Trūko indekso `notifications.related_request_id`

| Laukas | Reikšmė |
|---|---|
| Vieta | `public.notifications` |
| Įrodymas | Gamybinis našumo patarėjas: „unindexed foreign key“. Užklausos kortelė ir užklausos trynimas (`ON DELETE`) peržiūri pranešimus pagal `related_request_id`. |
| Poveikis | Kai pranešimų daug, trynimas ir užklausos kortelė lėtėja. |
| Sprendimas | Dalinis indeksas `notifications_related_request_idx ... where related_request_id is not null`. |
| Ištaisyta? | **Taip**, `20261213000100` (šakoje ir vietinėje DB). |
| Testas | Migracija pritaikyta be klaidų. Visi 36 saugumo testai ir 33 e2e testai praeina. |

### DB-03 – Failų įrašų vientisumas (= SEC-01, SEC-05)
- Trigeris `verify_file_row()` (BEFORE INSERT) dirba lentelėse `request_files` ir `deliverables`. Jis:
  - tikrina, ar objektas yra `storage.objects` ir kam priklauso;
  - perrašo `file_size` ir `file_type` reikšmėmis iš saugyklos metaduomenų;
  - nustato `created_at`.
- Įterpimo teisės (`INSERT`) suteiktos tik reikalingiems stulpeliams.
- `service_role` (serveris, kai `auth.uid()` yra `null`) patikrą praleidžia. Tai būtina, nes saugojimo tvarkos (retention) darbai veikia be naudotojo sesijos.

### DB-04 (P3) – Netinkama trynimo seka: failai šalinami anksčiau nei DB įrašai

| Laukas | Reikšmė |
|---|---|
| Vieta | `src/lib/retention.ts` (buvusi `purgeRequestFiles`), `src/server/actions/admin.ts:183` (`deleteRequest`) |
| Aprašymas | Pirma buvo šalinami saugyklos objektai, tik po to – DB eilutės. Jei eilučių trynimas nepavykdavo, įrašai likdavo be failų („sulūžusios“ nuorodos), o klaida nebūdavo pastebima. |
| Sprendimas | Pirmiausia surenkami failų keliai (`collectRequestFilePaths`). Tada trinamos DB eilutės, o klaidos atveju išmetama išimtis. Tik po to šalinami saugyklos objektai. Jei nepavyksta pašalinti objekto, lieka tik nepriskirtas failas – jį išvalo `purgeOrphanUploads`. |
| Ištaisyta? | **Taip** |
| Testas | E2E „BDAR: administratorius ištrina mokytojo paskyrą…“ tikrina, kad po trynimo neliko nei eilučių, nei objektų. Saugojimo tvarkos testas yra `coverage.spec.ts`. |

### DB-05 (P3) – Ribotuvo lenktynių sąlyga (race condition)
Žr. SEC-07. **Ištaisyta** su `pg_advisory_xact_lock`. Iš `anon` ir `authenticated` atimta `EXECUTE` teisė.

## 3. Nustatyta, neištaisyta

| ID | Problema | Rimtumas | Pastaba |
|---|---|---|---|
| DB-06 | Galima įrašyti kelis rezultatus (`deliverables`) su tuo pačiu `version_number` toje pačioje užklausoje. | P4 | Rizika maža, nes rezultatus kuria tik administratorius. Rekomenduojamas `unique (request_id, version_number, file_name)` arba versijos numeris, skaičiuojamas serveryje. |
| DB-07 | `teacher_request_changes` leidžia mokytojui iš naujo atidaryti jau užbaigtą (`completed`) užklausą. | P4 | Tikėtina, kad tai sąmoningas produkto sprendimas. Reikia savininko patvirtinimo. |
| DB-08 | Nėra optimistinio užrakinimo (pvz., `updated_at` patikros), kai du administratoriai vienu metu keičia tą pačią užklausą. Išsaugomas paskutinis pakeitimas. | P3 | Kol yra vienas administratorius, rizika nedidelė. |
| DB-09 | Gamybinis našumo patarėjas rodo 10 neindeksuotų (po šios migracijos – 9) išorinius raktus (pvz., `*.created_by`, `uploaded_by`) ir 4 nenaudojamus indeksus. `invitations_email_idx` nenaudojamas, nes kodas ieško pagal `eq('email', …)`, o ne pagal `lower(email)`. | P4 | Esant dabartiniam duomenų kiekiui poveikio nėra. Peržiūrėti, kai lentelės užaugs. |
| DB-10 | Nėra `createRequest` pakartotinio pateikimo apsaugos (idempotency rakto). Apsaugo tik kliento mygtuko išjungimas ir ribotuvas (20 per valandą). | P3 | Dėl tinklo pakartojimo gali atsirasti dubliuota užklausa. |

## 4. Patikrinta ir veikia

- **Mokytojų duomenų izoliacija.** 36 testai su tikromis sesijomis (`tests/security/rls.test.mjs`) patikrina, kad mokytojas mato tik savo užklausas, žinutes, failus ir pranešimus.
- **Rolės apsauga.** Mokytojas negali pakeisti savo `role` ar `status` (`profiles_protect_columns`).
- **Administratoriaus duomenys mokytojui nematomi.** Mokytojas nemato vidinių pastabų (`internal_notes`).
- **Saugyklos (storage) taisyklės.** Įkelti galima tik į `{uid}/...` aplanką. Skaityti galima tik turint prieigą prie užklausos.
- **Kaskadinis trynimas.** Ištrynus `auth.users` įrašą, kaskadiniu būdu ištrinami `profiles`, `requests` ir susiję įrašai. Patikrinta naujuoju BDAR e2e testu.
- **Gamybinės teisės sutampa su migracijomis.** `anon` ir `authenticated` teisės gamyboje sutampa su migracijose numatytomis (`information_schema.role_table_grants`, užklausa 2026-12-12).

## 5. Gamybos būsena

| Migracija | Vietinė | Gamyba |
|---|---|---|
| `…000100`–`…000700` | ✓ | ✓ (patikrinta `list_migrations`) |
| `20261213000100_audit_hardening.sql` | ✓ | ✓ – pritaikyta 2026-12-12, savininkui patvirtinus. Trigeriai, stulpelių teisės, `check_rate_limit` vykdymo teisės ir indeksas patikrinti gamyboje SQL užklausa |

**Migracijos poveikis veikiančiai sistemai:**
- Trigeris taikomas tik **naujiems** įrašams, esami duomenys nekeičiami.
- Naujos įterpimo (`INSERT`) teisės apima visus stulpelius, kuriuos naudoja programos kodas (patikrinta e2e).
- Kol nauja kodo versija neįdiegta, senas kodas su nauja migracija veiks, nes stulpelių sąrašas nepasikeitė.
- Rekomenduojama tvarka: **pirma migracija, tada kodo diegimas.**

## 6. Nepatikrinta

- **Atsarginės kopijos ir atkūrimas.** Nemokamame Supabase plane PITR (atkūrimo į bet kurį laiko momentą) nėra. Atkūrimo bandymo neatlikau, nes gamyboje nedarau destruktyvių veiksmų.
- **Gamybinės saugyklos dydžio riba ir plano apribojimai.** Žr. UX-05 UX-UI-AUDIT faile.
- **pg_cron vykdymo istorija gamyboje** (`cron.job_run_details`) neperžiūrėta.

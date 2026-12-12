# Testų ataskaita

**Data:** 2026-12-12

**Šaka:** `audit/security-and-quality`

**Aplinka:**
- vietinė Supabase (Docker), visos 8 migracijos pritaikytos;
- Next.js produkcinis build'as (`npm run build && npm start`, :3000);
- Mailpit el. laiškams;
- Chromium (Playwright).

Visi toliau nurodyti rezultatai gauti **šios audito sesijos metu** – ankstesnių paleidimų rezultatai įrodymu nelaikomi.

## 1. Suvestinė

| Rinkinys | Komanda | Testų | Praėjo | Nepavyko | Trukmė |
|---|---|---|---|---|---|
| Tipų patikra | `npx tsc --noEmit` | – | ✓ | 0 klaidų | |
| Lint | `npx eslint src scripts tests` | – | ✓ | 0 klaidų | |
| Vieneto testai | `npm run test:unit` | 3 | 3 | 0 | <1 s |
| Saugumo testai (RLS, Storage, trigeriai, ribotuvas) | `npm run test:security` | 36 | 36 | 0 | |
| E2E (Playwright) | `npm run test:e2e` | 33 | 33 | 0 | 1,8 min |
| Produkcinis build'as | `npm run build` | – | ✓ | – | |
| Priklausomybių pažeidžiamumai | `npm audit` | – | 0 pažeidžiamumų | – | |

### E2E pagal projektus

| Projektas | Failas | Testų | Ką tikrina |
|---|---|---|---|
| workflow | `workflow.spec.ts` | 7 | Visas ciklas: užklausa su failais → kito mokytojo prieigos draudimas → administratoriaus apdorojimas → rezultatai V1/V2 → pakeitimai → patvirtinimas → kalendorius, CSV, nustatymai |
| auth | `auth.spec.ts` | 2 | Slaptažodžio atkūrimas el. paštu (Mailpit); vienodas atsakymas neegzistuojančiam adresui (paskyrų neatskleidimas) |
| coverage | `coverage.spec.ts` | 9 | Visos užklausų kategorijos, renginiai ir priminimai, realaus laiko žinutės su priedais, būsenos el. laiškas, patikslinimai ir atšaukimas, registracija ir prieigos sustabdymas, platformos pavadinimas, saugojimo terminas, axe visuose puslapiuose |
| responsive | `responsive.spec.ts` | 9 | Vieši, mokytojo ir administratoriaus puslapiai 3 įrenginių profiliuose |
| audit (nauja) | `audit.spec.ts` | 6 | 10 pločių be perpildymo; axe 320 px ekrane ir dialoguose; klaviatūra; Core Web Vitals; antraštės ir atvirasis nukreipimas; BDAR paskyros trynimas |

## 2. Nauji regresiniai testai (šio audito)

| Problema | Testas | Ar krenta be pataisos? |
|---|---|---|
| SEC-01 (5 scenarijai) | `rls.test.mjs` „Audito regresijos – failų įrašai ir ribotuvas“ | Taip – pradinis tyrimas parodė, kad įterpimas pavyksta be trigerio |
| SEC-05 | `rls.test.mjs` „SEC-05: created_at negalima suklastoti“ | Taip (tas pats tyrimas) |
| SEC-07 | `rls.test.mjs` „SEC-07: … lygiagrečiai neviršijama riba“ | **Nepatikrinta** – lenktynių sąlyga nustatyta kodo analize |
| SEC-02 | `tests/unit/safe-next-path.test.mjs`, `audit.spec.ts` antraščių testas | **Taip** – patikrinta su `git stash`: 1 iš 3 krenta |
| UX-01 | `audit.spec.ts` perpildymo testas | **Taip** – pirmas paleidimas rado perpildymą `/app/notifications`, `/admin/dashboard`, `/admin/settings` puslapiuose |
| GDPR-01 | `audit.spec.ts` BDAR testas | Funkcijos anksčiau nebuvo |
| MAIL-01/02 | Integracinis bandymas `tsx` (laikinas, į repozitoriją neįtrauktas): SMTP prievadas 1 → 0 išsiųsta, `emailed_at = null`; Mailpit → 1 išsiųstas, `emailed_at` nustatytas | Pataisos pagrindas – kodo analizė (žr. INFRASTRUCTURE-AUDIT) |

## 3. Nepavykę testai audito metu (ir kas su jais padaryta)

1. **Pirmas `audit.spec.ts` paleidimas** – horizontalus perpildymas 320–430 px ekranuose.
   - Tai **tikra klaida** (UX-01).
   - Ištaisyta, testas dabar praeina.
2. **Administratoriaus prisijungimas pakartotinių bandymų metu** buvo užblokuotas paties programos ribotuvo (8 bandymai per 10 min.).
   - Tai testų aplinkos problema, ne klaida.
   - Ji patvirtina, kad ribotuvas veikia.
   - Prieš paleidimus išvalyta vietinė `rate_limit_events` lentelė.
3. **TypeScript klaida** `allowed` kintamojo dubliavimas po SEC-04 pataisos.
   - Kintamasis pervadintas į `withinLimit`.

Testų tikrinimo sąlygos nebuvo susilpnintos, kad testai praeitų.

## 4. Aprėpties spragos (ko testai netikrina)

| Spraga | Rizika |
|---|---|
| E2E testai CI neleidžiami (tik vietoje) | Regresijos gali patekti į `main` |
| Kodo aprėpties (coverage %) matavimas nesukonfigūruotas | Aprėpties procento nepateikiu, nes jo neišmatavau |
| Tik Chromium; WebKit (iOS Safari) ir Firefox netestuoti | Failų įkėlimo ir grotuvo skirtumai |
| Nėra apkrovos testų | Nežinoma elgsena, kai yra daug naudotojų |
| Nėra automatinio testo paskyros prisijungimo ribai (`login-account`) ir `updateSettings` saugyklos klaidos keliui (UX-05) | Patikrinta tik peržiūrint kodą |
| El. laiškų pakartojimo logika neturi nuolatinio automatinio testo | Patikrinta vienkartiniu integraciniu bandymu |
| Gamyboje testai nevykdyti (sąmoningai) | Gamybos konfigūracijos skirtumai. Būtent tokio tipo buvo P0-01 problema. |

## 5. Gamyboje atlikti tik skaitymo patikrinimai

- `GET /login` antraštės (HSTS, XFO, nosniff, CSP, Referrer-Policy, Permissions-Policy).
- Supabase `information_schema.role_table_grants` lentelės `anon`, `authenticated` ir `service_role` rolėms.
- Supabase saugumo ir našumo patarėjai.
- Migracijų sąrašas.
- Vercel aplinkos kintamųjų sąrašas (be reikšmių).
- GitHub repozitorijos nustatymai ir CI būsena.

## 6. Vertinimas

**Testavimo kokybė: 74/100.**

- **Teigiama:** stiprus RLS ir saugumo testų rinkinys su tikromis sesijomis; e2e testai apima pilnus darbo ciklus.
- **Trūkumai:** e2e nėra CI, nėra kelių naršyklių, aprėpties matavimo ir apkrovos testų.

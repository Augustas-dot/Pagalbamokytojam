# UX/UI auditas: dizainas, naudotojo patirtis, responsyvumas, prieinamumas

**Data:** 2026-12-12

**Kaip tikrinta:**

- Automatiniai Playwright testai Chromium naršyklėje prieš vietinį produkcinį build'ą.
- Testai naudoja tikrus duomenis: mokytojo ir administratoriaus sesijas, užklausas su failais.
- axe-core patikra pagal WCAG 2.0/2.1/2.2 A ir AA taisykles.
- Rankinė komponentų kodo peržiūra.

**Ribotumai:**

- Testuota tik Chromium varikliu. Safari (WebKit) ir Firefox netestuoti.
- Ekrano skaitytuvai (NVDA, VoiceOver) netestuoti.
- Realūs mobilieji įrenginiai netestuoti – tik emuliuoti ekrano pločiai.
- Naudotojų testavimas su mokytojais neatliktas.

## 1. Patvirtintos problemos

### UX-01 (P2) – Horizontalus slinkimas mažuose ekranuose

| Laukas | Reikšmė |
|---|---|
| Vieta | `src/app/admin/{calendar,dashboard,requests/[id],settings,teachers/[id]}/page.tsx`, `src/app/app/{profile,requests/[id]}/page.tsx`, `src/components/notifications/notification-list.tsx`, `src/components/admin/settings-form.tsx` |
| Aprašymas | `grid` be `grid-cols-1` mažame ekrane leidžia stulpeliui išsiplėsti iki turinio pločio (`auto`). `flex` mygtukų eilės nebuvo keliamos į kitą eilutę. Ilgo teksto mygtukas „Išvalyti pasibaigusio termino failus“ buvo platesnis už ekraną. |
| Įrodymas | Pirmas `audit.spec.ts` paleidimas: `/app/notifications`, `/admin/dashboard` ir `/admin/settings` 320–430 px pločiuose turėjo kelių dešimčių px horizontalų perpildymą. |
| Poveikis | Telefone puslapis „plaukioja“ į šonus, dalis turinio nukerpama. |
| Kodėl testai neaptiko | `responsive.spec.ts` tikrino mažiau puslapių ir pločių. Administratoriaus nustatymų puslapis nebuvo tikrinamas 320 px pločiu. |
| Sprendimas | `grid-cols-1`, `flex-wrap`, `whitespace-normal` + `min-h-11`. |
| Ištaisyta? | **Taip** |
| Testas | `audit.spec.ts` „jokio horizontalaus slinkimo 10 ekrano pločių“: 10 pločių (320–1920) × 5 mokytojo ir 5 administratoriaus puslapiai + užklausos kortelė. Rezultatas – 0 perpildymų. |

### UX-05 (P3) – Nustatymuose galima įrašyti didesnę failo dydžio ribą, nei leidžia Supabase planas

| Laukas | Reikšmė |
|---|---|
| Vieta | `src/server/actions/admin.ts:359` (`updateSettings`) |
| Aprašymas | `max_upload_mb` buvo išsaugomas DB, net jei saugyklos (bucket) ribos atnaujinti nepavyko (pvz., ji viršija plano ribą). Sąsaja rodė vieną ribą, o saugykla atmesdavo failus pagal kitą. Mokytojas gaudavo neaiškią įkėlimo klaidą. |
| Sprendimas | Jei saugyklos ribos atnaujinti nepavyksta, `max_upload_mb` grąžinamas į dabartinę saugyklos ribą. Administratorius mato aiškų pranešimą apie plano apribojimą. |
| Ištaisyta? | **Taip** |
| Testas | Rankinė kodo patikra ir esami nustatymų e2e testai (`workflow.spec.ts`). Automatinio testo, kuris imituotų saugyklos ribos klaidą, **nėra**. |

### UX-06 (P2) – Administratorius negalėjo ištrinti mokytojo paskyros
Plačiau – GDPR-PRIVACY-AUDIT (GDPR-01). Pridėtas mygtukas „Ištrinti paskyrą ir duomenis“:

- veiksmą reikia patvirtinti, įvedus mokytojo el. pašto adresą;
- jei adresas neteisingas, rodomas aiškus klaidos pranešimas;
- po trynimo administratorius grąžinamas į mokytojų sąrašą.

**Ištaisyta**, patikrinta e2e testu.

## 2. Patikrinta ir veikia

- **Prieinamumas (axe, WCAG 2.2 AA):** 0 pažeidimų šiose vietose:
  - 320 px pločio puslapiai `/app/dashboard`, `/app/requests/new`, `/app/profile`;
  - pranešimų meniu;
  - atidarytas „Pakviesti mokytoją“ dialogas.

  `coverage.spec.ts:344` („prieinamumas (WCAG 2.2 AA, axe)“) papildomai tikrina visus mokytojo ir administratoriaus puslapius stalinio kompiuterio ekrane.
- **Klaviatūra:**
  - pirmasis Tab paspaudimas fokusuoja nuorodą „Pereiti prie turinio“;
  - kiti 6 Tab paspaudimai pasiekia elementus, kurių fokusas matomas (`outline` arba `box-shadow`);
  - Escape uždaro dialogą.
- **Formos:** visi laukai turi `label`. Zod klaidos rodomos lietuviškai prie lauko. Mygtukai rodo įkėlimo būseną ir neleidžia paspausti antrą kartą (`loading`, `disabled`).
- **Lietuvių kalba:** visa sąsaja, klaidos ir el. laiškai – lietuviškai. Datos rodomos Vilniaus laiko juosta (`todayInVilnius`).
- **Pagrindiniai darbo ciklai** patikrinti e2e testais `workflow.spec.ts` ir `coverage.spec.ts`:
  - užklausa su keliais failais ir nuoroda;
  - žinutės;
  - rezultatai V1 ir V2;
  - pakeitimų prašymas;
  - patvirtinimas;
  - kalendorius;
  - CSV eksportas;
  - nustatymai.

## 3. Nustatyta, neištaisyta

| ID | Pastebėjimas | Rimtumas |
|---|---|---|
| UX-02 | Netestuota Safari / iOS naršyklėse. Būtent jas dažnai naudoja mokytojai telefonuose. Ypač svarbu patikrinti failų įkėlimą (TUS) ir garso grotuvą. | P3 (rizika) |
| UX-03 | Netestuota su ekrano skaitytuvu. axe aptinka maždaug 30–40 % WCAG problemų, todėl rankinis vertinimas būtinas. | P3 |
| UX-04 | Nėra optimistinio atnaujinimo ar konflikto pranešimo, kai du administratoriai vienu metu redaguoja tą pačią užklausą (žr. DB-08). | P3 |
| UX-07 | Dizainas vertintas tik funkciniu požiūriu. Vizualinė hierarchija ir tekstų aiškumas mokytojams nebuvo tikrinti su realiais naudotojais. | P4 |

## 4. Vertinimas

| Sritis | Balas | Pagrindimas |
|---|---|---|
| Frontend ir UX/UI | **74/100** | Pagrindiniai ciklai veikia (e2e), formos ir klaidos aiškios. Naudotojų testavimo nebuvo, kitos naršyklės netestuotos. |
| Mobilusis pritaikymas | **80/100** | 10 pločių be perpildymo po pataisų. Realūs įrenginiai ir iOS Safari netestuoti. |
| Prieinamumas | **72/100** | axe – 0 pažeidimų patikrintose vietose, klaviatūra ir fokusas veikia. Rankinio WCAG vertinimo ir ekrano skaitytuvo testo nebuvo. |

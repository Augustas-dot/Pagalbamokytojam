# Galutinė audito išvada ir pakartotinis auditas

**Data:** 2026-12-12

**Audituota versija:** `main` @ `e1541f2` (gamyba, https://pagalba-mokytojams.vercel.app)

**Pataisos:** šaka `audit/security-and-quality`:
- `840878f` – migracija, saugumo testai;
- `c8ec222` – kodo pataisos;
- `b33975a` – BDAR e2e testas;
- dokumentacija.

## 1. Galutinis statusas

# READY WITH CONDITIONS

**Pagrindimas:**

- Šiuo metu **atvirų P0 ar P1 problemų nėra**. Vienintelė P0 problema (`service_role` teisės) rasta diegimo metu ir ištaisyta gamyboje.
- Duomenų izoliaciją tarp mokytojų patvirtina 36 saugumo testai su tikromis sesijomis.
- Visos audito metu rastos P2 problemos, kurias galima ištaisyti kodu, ištaisytos ir patikrintos.
- **Tačiau:**
  - šios pataisos dar **neįdiegtos į gamybą** (reikia patvirtinimo);
  - nėra atsarginių kopijų plano ir stebėsenos;
  - pokalbyje atskleistas SMTP raktas gali būti dar neatšauktas;
  - reikia teisinio privatumo vertinimo.

  Dėl šių priežasčių statusas negali būti „READY FOR PRODUCTION“.

**Sąlygos** (detaliau – REMEDIATION-PLAN, skiltis A):

1. Pritaikyti migraciją `20261213000100` ir įdiegti šakos kodą. Po to atlikti dūmų (smoke) testą gamyboje.
2. Atšaukti ir pakeisti Brevo SMTP raktą.
3. Įjungti `main` šakos apsaugą ir „Leaked password protection“.
4. Turėti atsarginių kopijų planą ir bent kartą jį išbandyti.
5. Gauti teisinį privatumo politikos, DPA ir nepilnamečių duomenų įvertinimą.

> Joks auditas negarantuoja 100 % saugumo. Šis vertinimas paremtas tik tuo, kas buvo patikrinta ir aprašyta toliau.

## 2. Vertinimas pagal sritis

Balai rodo būklę **po šakos pataisų įdiegimo**. Kol migracija ir kodas neįdiegti, gamybos būklė prastesnė: kibernetinio saugumo, DB ir failų saugumo balai būtų maždaug 8–10 balų mažesni, nes lieka SEC-01 ir SEC-02 problemos.

| Audito sritis | Balas | Pagrindiniai įrodymai | Kas mažina balą |
|---|---|---|---|
| Kibernetinis saugumas | **76/100** | `requireActor` arba `requireAdmin` kiekviename veiksme; antraštės; paslapčių nėra kode ir istorijoje; `npm audit` 0 | CSP be `script-src`; peržiūros diegimai naudoja gamybinę DB; išjungta leaked password apsauga; viešas repo be šakos apsaugos |
| Autentifikacija ir autorizacija | **80/100** | Tik kvietimai; ribotuvai (IP + paskyra); paskyrų neatskleidimas (e2e); administratoriaus puslapių apsauga | Slaptažodžio politika 8 simboliai; nėra MFA; Auth nustatymai nepatikrinti |
| Duomenų bazė ir RLS | **84/100** | RLS visose 12 lentelių; 36 testai; trigeriai; `search_path=''`; stulpelių lygio teisės | Nėra optimistinio užrakinimo; versijų unikalumo; atšaukimo skriptų |
| Failų saugumas | **70/100** | Privačios saugyklos; pasirašytos nuorodos 120 s / 1800 s; objekto savininko ir plėtinio patikra DB lygmeniu; MIME sąrašas | Nėra turinio (magic bytes) patikros ir antivirusinio skenavimo |
| Backend ir API | **80/100** | Zod validacija; `ActionResult` klaidos; Cron su `timingSafeEqual`; teisingas trynimų eiliškumas | Nėra idempotentiškumo `createRequest` |
| El. pašto sistema | **66/100** | Pakartojimo eilė ir laukimo laikai (patikrinta); HTML koduojamas; laiškai ateina (savininkas) | Gmail siuntėjas per Brevo; nėra SPF/DKIM/DMARC; nėra atšokusių laiškų (bounce) apdorojimo ir stebėsenos |
| Frontend ir UX/UI | **74/100** | Pilni darbo ciklai e2e testuose; aiškios lietuviškos klaidos | Nėra naudotojų testavimo; tik Chromium |
| Mobilusis pritaikymas | **80/100** | 10 pločių (320–1920) be perpildymo; 3 įrenginių profiliai | Netestuota realiuose įrenginiuose ir iOS Safari |
| Prieinamumas | **72/100** | axe WCAG 2.2 AA – 0 pažeidimų; klaviatūra; matomas fokusas | Netestuota su ekrano skaitytuvu; nėra rankinio WCAG vertinimo |
| Performance | **70/100** | Laboratorinis LCP ≤ 192 ms, CLS ≤ 0,036; JS 197–294 KB | Nėra realių gamybos matavimų (RUM) ir apkrovos testo |
| Patikimumas | **60/100** | Laiškų pakartojimai; laukimo laikai; failų valymas | Nėra atsarginių kopijų ir stebėsenos; Cron vykdymas nepatikrintas; nemokami planai |
| DevOps ir infrastruktūra | **58/100** | CI (tipai, lint, unit, build, RLS); ES regionai; serverio raktas tik gamyboje | Nėra šakos apsaugos; peržiūros ↔ gamybos DB; migracijos taikomos rankiniu būdu; e2e ne CI |
| Testavimo kokybė | **74/100** | 3 + 36 + 33 testai; regresiniai testai naujoms problemoms | E2E ne CI; nėra aprėpties matavimo, kelių naršyklių, apkrovos testų |
| Privatumas | **64/100** | ES duomenų centrai; paskyros trynimas; nėra analitikos | Nėra savitarnos eksporto; nenustatyti saugojimo terminai; reikia teisinio vertinimo |
| Kodo kokybė | **80/100** | TypeScript strict; 0 lint klaidų; aiški struktūra (`server/actions`, `lib`); komentarai lietuviškai | Kai kurios funkcijos ilgos (`admin.ts`); nėra aprėpties matavimo |

**Bendras orientacinis balas: ~72/100.** Tai paprastas sričių vidurkis (72,5). Jį skaičiuoti galima, nes atvirų kritinių problemų nėra. Tačiau sprendimui jis mažiau svarbus nei sąlygų sąrašas.

## 3. Atsakymai į paruošties klausimus

1. **Ar PAGALBA techniškai paruošta realiam mokytojų naudojimui?**
   Taip, ribotam ratui (pakviestiems mokytojams), įvykdžius sąlygas 1–3. Pagrindiniai ciklai veikia ir patikrinti e2e testais.

2. **Ar galima saugiai pakviesti daugiau mokytojų?**
   Taip, bet tik įdiegus audito pataisas (sąlyga 1) ir turint atsarginių kopijų planą (sąlyga 4). Kol nėra stebėsenos, plėsti rekomenduoju palaipsniui.

3. **Ar mokytojų duomenys apsaugoti nuo kitų naudotojų?**
   Taip. Tai užtikrinama duomenų bazės lygmeniu (RLS) ir patvirtinta 36 testais su tikromis sesijomis bei e2e testu (`workflow.spec.ts:87`). Pastaba: peržiūros diegimai naudoja gamybinę DB (INFRA-05) – tai organizacinė, ne techninė izoliacijos rizika.

4. **Ar administratoriaus teisės tinkamai apsaugotos?**
   Taip:
   - kiekvienas administratoriaus veiksmas tikrina `requireAdmin()` serveryje;
   - puslapius saugo `requireAdminPage()`;
   - mokytojas negali pakeisti savo rolės (trigeris + testas);
   - `service_role` raktas yra tik serveryje ir tik gamybos aplinkoje.

   Silpnoji vieta: nėra MFA administratoriui (rekomendacija).

5. **Ar galima saugiai saugoti muzikos failus?**
   Taip, su išlygomis:
   - saugyklos privačios, nuorodos trumpalaikės;
   - po migracijos DB tikrina objekto savininką ir plėtinį;
   - tačiau nėra turinio patikros ir antivirusinio skenavimo (SEC-06), nėra atsarginių failų kopijų (INFRA-08).

6. **Ar galima patikimai grąžinti galutinius darbus?**
   Taip:
   - e2e testai patikrina V1 ir V2 rezultatų įkėlimą, peržiūrą, atsisiuntimą ir patvirtinimą;
   - V1 lieka įkėlus V2.

   Rizika: nėra atsarginių kopijų. Jei failas bus prarastas, jo atkurti nepavyks.

7. **Ar el. pašto sistema patikima?**
   Iš dalies:
   - laiškai ateina (savininko patvirtinimas);
   - po pataisų laikinos klaidos nebepraranda laiškų;
   - tačiau siuntėjas yra Gmail adresas, nėra domeno autentifikacijos ir atšokusių laiškų apdorojimo. Dalis laiškų gali patekti į šlamštą (INFRA-09).

8. **Ar sistema pasiruošusi didesniam naudotojų skaičiui?**
   **Nepatikrinta.** Apkrovos testas neatliktas. Laboratoriniai rodikliai geri, bet nemokamų Supabase ir Vercel planų ribos (jungtys, žurnalai, cron, srautas) didesniam naudojimui gali būti nepakankamos.

9. **Ar yra kritinių problemų?**
   Atvirų P0 ir P1 nėra. Vienintelė P0 problema ištaisyta. Neatidėliotini nekodiniai veiksmai:
   - SMTP rakto rotacija;
   - audito pataisų įdiegimas.

10. **Kokius veiksmus būtina atlikti prieš platesnį paleidimą?**
    REMEDIATION-PLAN skiltis A:
    - migracija ir diegimas;
    - dūmų testas;
    - SMTP rakto rotacija;
    - šakos apsauga;
    - leaked password protection;
    - atsarginės kopijos;
    - teisinis vertinimas.

    Netrukus po to:
    - atskirta peržiūros aplinka;
    - nuosavas domenas su DKIM ir DMARC;
    - stebėsena.

## 4. Pakartotinis auditas (po pataisų)

| Pradinė problema | Pataisa | Testas | Rezultatas | Likusi rizika |
|---|---|---|---|---|
| SEC-01 failų įrašų apėjimas | Trigeris `verify_file_row`, stulpelių teisės | 5 testai `rls.test.mjs` | ✅ praeina | Kol migracija neįdiegta gamyboje – problema gamyboje išlieka |
| SEC-02 atvirasis nukreipimas | `safeNextPath` per `URL` analizę | `safe-next-path.test.mjs` (krenta be pataisos), e2e antraščių testas | ✅ | Gamyboje – iki diegimo |
| SEC-04 paskirstytas spėjimas | Paskyros riba 30 per valandą | Ribotuvo veikimas pastebėtas e2e metu | ✅ (be atskiro testo) | Užpuolikas gali užblokuoti paskyros prisijungimą (DoS) iki 1 val. – sąmoningas kompromisas |
| SEC-05 `created_at` klastojimas | Stulpelių teisės + trigeris | `rls.test.mjs` | ✅ | – |
| SEC-07 ribotuvo lenktynių sąlyga | `pg_advisory_xact_lock` | 12 lygiagrečių kvietimų | ✅ | – |
| MAIL-01/02 | Pakartojimo eilė, laukimo laikai | Integracinis bandymas su Mailpit ir nepasiekiamu SMTP | ✅ | Nuolatiniai klaidų kodai (5xx) nekartojami – laiškas lieka pažymėtas kaip išsiųstas, klaida įrašoma į žurnalą. Jei funkcija nutrūksta siuntimo viduryje (laiko riba), jau rezervuoti pranešimai lieka pažymėti |
| DB-02 indeksas | Dalinis indeksas | Migracija | ✅ | – |
| DB-04 trynimo seka | DB → saugykla | BDAR e2e | ✅ | Jei objekto pašalinti nepavyksta, jį vėliau išvalo `purgeOrphanUploads` |
| UX-01 perpildymas | `grid-cols-1`, `flex-wrap` | 10 pločių e2e | ✅ | Realūs įrenginiai netestuoti |
| UX-05 saugyklos riba | Grąžinimas + pranešimas | Kodo peržiūra | ✅ (be testo) | – |
| GDPR-01 paskyros trynimas | `deleteTeacherAccount` + sąsaja | BDAR e2e | ✅ | Kopijos (jei bus) turės savo saugojimo terminą |

**Ar pataisos nesukūrė naujų problemų?** Po visų pataisų iš naujo paleisti visi rinkiniai:
- `tsc` – 0 klaidų;
- `eslint` – 0 klaidų;
- `build` – sėkmingas;
- vieneto testai – 3/3;
- saugumo testai – 36/36;
- e2e – 33/33.

Esami testai nebuvo susilpninti. Naujų pažeidimų axe ir perpildymo testai nerado.

## 5. Klasifikacija

### Patikrinta ir veikia

- RLS izoliacija tarp mokytojų.
- Rolės apsauga.
- Vidinės pastabos nematomos mokytojams.
- Privačios saugyklos ir pasirašytos nuorodos.
- `requireActor` / `requireAdmin` visuose serverio veiksmuose.
- Cron autentifikacija.
- Paslaptys ne kode ir ne istorijoje.
- Serverio raktas tik gamybos aplinkoje.
- Saugumo antraštės.
- Paskyrų neatskleidimas atkuriant slaptažodį.
- Pilni darbo ciklai (e2e).
- Laiškų HTML kodavimas.
- `npm audit` – 0 pažeidžiamumų.
- CI.
- ES regionai.

### Patikrinta ir rasta problema (neištaisyta)

- SEC-03 – CSP.
- SEC-06 – failų turinio patikra ir antivirusinis skenavimas.
- SEC-08 / INFRA-05 – peržiūros ↔ gamybos DB.
- SEC-10 (sąlyginė), SEC-11.
- DB-06…DB-10.
- INFRA-01…04, 06, 07, 09, 10.
- GDPR-02, 04, 05.
- UX-02…04.

### Pataisyta ir pakartotinai patikrinta

- P0-01 (gamyboje).
- SEC-01, 02, 04, 05, 07.
- MAIL-01/02.
- DB-02, DB-04.
- UX-01, UX-05.
- GDPR-01, GDPR-03 (iš dalies).

### Nepatikrinta dėl prieigos trūkumo arba sąmoningai

- Atsarginės kopijos ir atkūrimas.
- Vercel Cron vykdymo istorija (Hobby saugo žurnalus 1 val.).
- SPF / DKIM / DMARC.
- Dependabot įspėjimai (tarpinis serveris užblokavo).
- Supabase Auth nustatymai (JWT, MFA).
- Vercel WAF.
- Apkrovos testas.
- DAST gamyboje.
- iOS Safari ir realūs įrenginiai.
- Ekrano skaitytuvai.
- Supabase Auth IP ribos gamyboje (SEC-12).

### Reikalingas išorinis veiksmas (savininko)

- SMTP rakto rotacija.
- Šakos apsauga.
- Leaked password protection.
- Dependabot.
- Repozitorijos privatumas.
- Atsarginių kopijų planas.
- Nuosavas domenas ir DNS įrašai.
- Atskiras Supabase projektas peržiūroms.
- Migracijos ir diegimo patvirtinimas.

### Reikalingas žmogaus arba teisininko įvertinimas

- Teisinis pagrindas.
- DPA ir SCC.
- Nepilnamečių duomenys failuose.
- Saugojimo terminai.
- DPIA poreikis.
- Pažeidimų valdymo procedūra.
- Vercel Hobby plano naudojimo sąlygos.
- Produkto sprendimas DB-07.

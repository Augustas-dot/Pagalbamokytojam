# Našumo ir greičio auditas

**Data:** 2026-12-12

**Kaip matuota:** laboratoriniai matavimai. Vietinis produkcinis build'as (`next build && next start`) ir vietinė Supabase veikia tame pačiame konteineryje. Naršyklė – Chromium (Playwright), be tinklo ar procesoriaus lėtinimo.

> **Svarbu:** šie skaičiai **nėra** realūs gamybos rodikliai. Vercel (Frankfurtas) ↔ Supabase (Frankfurtas) delsa, šaltas serverless funkcijos paleidimas ir mobilusis tinklas realiu metu rodikliai bus prastesni. Realių naudotojų (RUM) duomenų gamyboje nėra: Vercel Speed Insights neįjungtas.

## 1. Rezultatai (`tests/e2e/audit.spec.ts`, „Core Web Vitals“)

| Puslapis | LCP | CLS | TTFB | JS (suspaustas) |
|---|---|---|---|---|
| `/login` | 192 ms | 0,000 | 38 ms | 197 KB |
| `/app/dashboard` | 104 ms | 0,000 | 29 ms | 219 KB |
| `/app/requests` | 76 ms | 0,000 | 27 ms | 219 KB |
| `/app/requests/new` | 152 ms | 0,036 | 23 ms | 294 KB |
| `/admin/dashboard` | 100 ms | 0,000 | 29 ms | 219 KB |
| `/admin/requests?status=all` | 92 ms | 0,000 | 23 ms | 221 KB |
| `/admin/calendar` | 68 ms | 0,000 | 28 ms | 219 KB |

Testas reikalauja CLS < 0,1 ir LCP < 2,5 s – **praeina**.

**Paketai:**
- iš viso 30 JS dalių (chunks), 1,5 MB nesuspaustai;
- didžiausios dalys suspaustos (gzip) užima apie 72, 69, 47, 39 ir 30 KB.

Didžiausias puslapis yra `/app/requests/new` (294 KB), nes jame įkeliama įkėlimo biblioteka (TUS klientas) ir formų validacija.

## 2. Pastebėjimai

| ID | Pastebėjimas | Rimtumas | Būsena |
|---|---|---|---|
| PERF-01 | `notifications.related_request_id` neturėjo indekso | P3 | **Ištaisyta** (DB-02) |
| PERF-02 | Administratoriaus paieška pagal mokytoją daro dvi užklausas (profiliai → užklausos) su `ilike '%…%'`. Ji naudoja pilną lentelės skenavimą (seq scan). | P4 | Kol duomenų nedaug, poveikis nereikšmingas. Užaugus (> 10 000 užklausų) rekomenduojamas `pg_trgm` indeksas. |
| PERF-03 | `/app/requests/new` CLS 0,036 – mažas išdėstymo poslinkis, kai įkeliama failų įkėlimo zona. | P4 | Gerokai mažiau už 0,1 ribą |
| PERF-04 | El. laiškai siunčiami per `after()`, todėl atsakymas naudotojui jų nelaukia. SMTP laukimo laikai (timeouts) nustatyti 10/10/20 s. Anksčiau laukimo laikų nebuvo, todėl pakibęs SMTP serveris galėjo išnaudoti visą funkcijos vykdymo laiką. | P2 | **Ištaisyta** (MAIL-02) |
| PERF-05 | Failai įkeliami tiesiai į Supabase Storage (TUS, dalimis), neperduodant jų per Vercel funkciją. Todėl Vercel užklausos dydžio riba (4,5 MB) netaikoma. | – | Patikrinta, veikia |

## 3. Nepatikrinta

- Apkrovos testas (pvz., 50–200 vienu metu dirbančių naudotojų). Gamyboje jo sąmoningai nevykdžiau, o vietinė aplinka nėra reprezentatyvi.
- Šaltas Vercel funkcijų paleidimas ir realus TTFB gamyboje.
- Supabase nemokamo plano ribos (jungčių skaičius, saugyklos pralaidumas, „Egress“) esant didesniam srautui.

## 4. Vertinimas

**Performance: 70/100.** Laboratoriniai rodikliai labai geri. Vis dėlto realių gamybos matavimų ir apkrovos testo nėra, todėl aukštesnio balo neskiriu.

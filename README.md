# PAGALBA

**Visa reikalinga pagalba mokytojams – vienoje vietoje.**

PAGALBA – mokytojų pagalbos užklausų, komunikacijos, failų ir darbų valdymo platforma. Mokytojai pateikia užklausas (muzikos redagavimas, renginių technika, kompiuteriai, programos, dokumentai, kita), įkelia failus ar nuorodas, stebi eigą, bendrauja su administratoriumi ir atsisiunčia rezultatus. Administratorius valdo visas užklausas, keičia būsenas, rašo vidines pastabas, įkelia rezultatų versijas, tvarko mokytojų paskyras, kalendorių ir nustatymus.

- Sąsaja – lietuvių kalba, visos datos – **Europe/Vilnius** laiku.
- Pritaikyta telefonui, planšetei ir kompiuteriui (mobile-first), siekiama WCAG 2.2 AA.
- Duomenų bazės schema ir prieigos taisyklės: [`docs/DATABASE.md`](docs/DATABASE.md).

---

## Turinys

1. [Kas įgyvendinta](#kas-įgyvendinta)
2. [Kas sąmoningai NEįgyvendinta](#kas-sąmoningai-neįgyvendinta)
3. [Technologijos](#technologijos)
4. [Paleidimas vietoje](#paleidimas-vietoje)
5. [Aplinkos kintamieji](#aplinkos-kintamieji)
6. [Pirmasis administratorius](#pirmasis-administratorius)
7. [Diegimas į gamybą](#diegimas-į-gamybą)
8. [Saugumo modelis](#saugumo-modelis)
9. [Testavimas](#testavimas)
10. [Projekto struktūra](#projekto-struktūra)
11. [Plėtra ateityje](#plėtra-ateityje)

---

## Kas įgyvendinta

### Mokytojo aplinka (`/app/...`)
| Puslapis | Funkcijos |
|---|---|
| `/app/dashboard` | Aktyvios, laukiančios ir paruoštos užklausos, greitas naujos užklausos mygtukas |
| `/app/requests` | Visos užklausos su filtrais (vykdomos, laukia jūsų, peržiūrai, atliktos, atšauktos), neperskaitytų žinučių ženkleliai |
| `/app/requests/new` | 4 žingsnių vedlys: kategorija → kategorijai pritaikyti klausimai → failai ir nuorodos → peržiūra. Juodraštis automatiškai saugomas naršyklėje ir atkuriamas. Muzikai – karpymas, jungimas, vokalo pašalinimas/sumažinimas su slankikliu, garso kokybė, formatai |
| `/app/requests/[id]` | Būsena ir jos paaiškinimas, informacija, failai, papildomų failų/nuorodų pridėjimas, rezultatai pagal versijas (V1, V2, Final) su grotuvu naršyklėje, „Prašyti pakeitimų“, „Darbas atliktas ir tinkamas“, atšaukimas, susirašinėjimas su priedais (realiu laiku), viešoji istorija |
| `/app/notifications` | Pranešimai, pažymėjimas perskaitytais, ištrynimas |
| `/app/profile` | Vardas, el. laiškų nustatymas, slaptažodžio keitimas |

### Administratoriaus aplinka (`/admin/...`)
| Puslapis | Funkcijos |
|---|---|
| `/admin/dashboard` | Tikra statistika iš DB: visos, naujos, reikia patikslinimo, vykdomos, laukia mokytojo, atliktos, šiandien gautos, terminai per 7 d., vėluojančios; naujos užklausos, artėjantys terminai, naujausios mokytojų žinutės, paskutiniai atlikti darbai |
| `/admin/requests` | Paieška (numeris, pavadinimas, mokytojas), filtrai (būsena, kategorija, terminas), rikiavimas (data, terminas, prioritetas), greitas būsenos keitimas, lentelė kompiuteryje / kortelės telefone, **CSV eksportas** |
| `/admin/requests/[id]` | Būsenos keitimas su žinute mokytojui, prioritetas ir terminas, vidinės pastabos (mokytojas jų nemato), rezultatų įkėlimas versijomis (senos neištrinamos), rezultato failo trynimas, užklausos trynimas su patvirtinimu, visa istorija (įskaitant vidinę) |
| `/admin/teachers`, `/admin/teachers/[id]` | Sąrašas, paieška, būsenų filtras, statistika, pakvietimai (14 d. galiojanti vienkartinė nuoroda; el. paštu, jei sukonfigūruotas SMTP), pakvietimų atšaukimas, paskyros patvirtinimas / sustabdymas / atkūrimas |
| `/admin/calendar` | Mėnesio ir savaitės vaizdai, renginiai ir terminai, artimiausi 30 d. sąrašai |
| `/admin/notifications` | Pranešimai administratoriui |
| `/admin/settings` | Pavadinimas, šūkis, logotipas (https), organizacija, pagalbos el. paštas, užklausų numerio priešdėlis, registracijos režimas (tik pakvietimai / atvira registracija, administratoriaus patvirtinimas), failo dydžio riba (taikoma ir saugyklos lygiu), failų saugojimo trukmė + rankinis valymas, sistemos būsena, administratoriaus paskyra |

### Vieši puslapiai
`/login`, `/register` (tik jei įjungta nustatymuose), `/forgot-password`, `/reset-password`, `/invite/[token]`, `/account-status`, `/privacy`, `/terms`.

### Bendra
- **Failai**: tiesioginis, pertraukiamas ir tęsiamas (TUS) įkėlimas į privačią Supabase saugyklą, eigos juosta, „drag & drop“, eiliškumo keitimas, pakartojimas po klaidos, tipų ir dydžio tikrinimas naršyklėje, saugykloje ir serveryje.
- **Atsisiuntimas** tik per `/api/files/[kind]/[id]`: teisės tikrinamos per RLS, tada nukreipiama į **120 s** (atsisiuntimui) arba **30 min.** (grotuvui) galiojančią pasirašytą nuorodą.
- **Pranešimai**: kuriami duomenų bazės trigeriais (būsenos pokytis, žinutė, rezultatas, pakeitimų prašymas, nauja užklausa ir kt.), rodomi realiu laiku. El. laiškai siunčiami tik jei nustatytas SMTP.
- **Renginių priminimai**: kasdien per `pg_cron` (renginiai per artimiausias 2 dienas).
- **Apsauga nuo piktnaudžiavimo**: užklausų dažnio ribojimas prisijungimui, registracijai, slaptažodžio atkūrimui, užklausų kūrimui, žinutėms.

## Kas sąmoningai NEįgyvendinta

Laikantis reikalavimo „neimituoti funkcijų“:

- **Automatinis garso apdorojimas nėra įgyvendintas.** Vokalo pašalinimas, karpymas, jungimas ir kt. – tai mokytojo *pageidavimai*, kuriuos įvykdo žmogus (administratorius) ir įkelia rezultatą. Platformoje nėra mygtuko, kuris apsimestų apdorojantis failą.
- **Mokamos trečiųjų šalių integracijos** (garso apdorojimo API, SMS, Google Calendar ir pan.) neprijungtos. Žr. [Plėtra ateityje](#plėtra-ateityje).
- **El. laiškai** siunčiami tik nustačius `SMTP_*` kintamuosius. Be jų sistema veikia pilnai, o pranešimai rodomi platformoje (nustatymuose tai aiškiai parodoma).
- **Periodinė priežiūra** (`/api/cron/maintenance`: pasibaigusio termino failų valymas, nepanaudotų įkėlimų šalinimas, el. laiškų eilė) veikia tik suplanavus jos iškvietimą (žr. diegimą). Rankinis valymas pasiekiamas nustatymuose.
- Antivirusinis failų skenavimas neįdiegtas (failai niekada neatveriami serveryje ir pateikiami tik atsisiuntimui/grotuvui; leidžiami tik sąraše nurodyti tipai).

## Technologijos

Next.js 16 (App Router, Server Actions, `proxy.ts`), React 19, TypeScript, Tailwind CSS 4, Supabase (Auth, Postgres, Storage, Realtime, RLS, pg_cron), React Hook Form + Zod, Lucide ikonos, tus-js-client (pertraukiamas įkėlimas), Nodemailer (nebūtinas SMTP), Playwright ir `node:test` testams.

## Paleidimas vietoje

Reikia: Node.js ≥ 20, Docker (vietinei Supabase).

```bash
npm install
npm run db:start            # paleidžia vietinę Supabase (Docker) ir pritaiko migracijas
cp .env.example .env.local  # įrašykite raktus, kuriuos parodė `supabase start` / `supabase status`
npm run db:reset            # (nebūtina) švari DB iš migracijų
npm run create-admin -- admin@mokykla.lt "Vardas Pavardė"
npm run dev                 # http://localhost:3000
```

Bandomieji naudotojai tik vietinei aplinkai: `npm run seed:dev` (admin@pagalba.test / Admin12345, ona@pagalba.test / Mokytoja123, jonas@pagalba.test / Mokytojas123). Skriptas atsisako veikti ne `localhost` aplinkoje.

Vietiniai el. laiškai (slaptažodžio atkūrimas ir kt.) matomi Mailpit: http://127.0.0.1:54324. Norint siųsti ir platformos pranešimus į Mailpit: `SMTP_HOST=127.0.0.1`, `SMTP_PORT=54325`.

Pakeitus schemą: nauja migracija `supabase/migrations/`, tada `npm run db:reset && npm run db:types`.

## Aplinkos kintamieji

| Kintamasis | Būtinas | Paskirtis |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | taip | Viešas adresas (nuorodos laiškuose, pakvietimuose) |
| `NEXT_PUBLIC_SUPABASE_URL` | taip | Supabase projekto URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | taip | Viešas (publishable/anon) raktas |
| `SUPABASE_SECRET_KEY` | taip | **Slaptas** serverio raktas (secret/service_role). Tik serveryje, niekada su `NEXT_PUBLIC_` |
| `CRON_SECRET` | rekomenduojama | ≥16 simbolių; apsaugo `/api/cron/maintenance` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE`, `EMAIL_FROM` | ne | El. laiškų siuntimas |

Tikrų raktų nekelkite į git (`.env*` ignoruojami, išskyrus `.env.example`).

## Pirmasis administratorius

Administratorius **negali** būti sukurtas per registraciją ar pakvietimą: rolė visada nustatoma `teacher`, o `role` stulpelio naudotojas keisti negali. Pirmasis administratorius sukuriamas serverio skriptu su slaptuoju raktu:

```bash
npm run create-admin -- admin@mokykla.lt "Vardas Pavardė"
# slaptažodis paprašomas interaktyviai (arba ADMIN_PASSWORD=...)
```

Jei naudotojas jau egzistuoja, jis paaukštinamas į administratorių. Gamybai paleiskite skriptą savo kompiuteryje su gamybos `.env` reikšmėmis (failo nekelkite į repozitoriją).

## Diegimas į gamybą

Rekomenduojama: **Vercel** (Next.js) + **Supabase Cloud** (ES regionas, pvz., Frankfurtas – BDAR).

1. **Supabase projektas**
   - Pritaikykite migracijas: `npx supabase link --project-ref <ref>` → `npx supabase db push`.
   - *Authentication → Sign In / Providers → Email*: **išjunkite „Allow new users to sign up“** (registracija vyksta tik per serverį, kai leidžia nustatymai), įjunkite el. pašto patvirtinimą, minimalus slaptažodžio ilgis 8.
   - *Authentication → URL Configuration*: Site URL = jūsų domenas; Redirect URLs: `https://jusu-domenas.lt/auth/callback`, `https://jusu-domenas.lt/auth/confirm`.
   - *Authentication → SMTP*: nustatykite savo SMTP (numatytasis Supabase SMTP skirtas tik testavimui ir labai ribotas).
   - *Database → Extensions*: įsitikinkite, kad `pg_cron` įjungtas (migracija bando jį įjungti).
   - *Storage*: segmentai `request-files` ir `deliverables` sukuriami migracijose kaip **privatūs**. Patikrinkite projekto bendrą failo dydžio ribą (*Storage → Settings*) – ji turi būti ≥ nustatymuose nurodytos ribos (Free plane – 50 MB).
2. **Vercel**: importuokite repozitoriją, nustatykite aplinkos kintamuosius (lentelė aukščiau), `NEXT_PUBLIC_SITE_URL` = gamybos domenas.
3. **Periodinė priežiūra**: suplanuokite `GET https://jusu-domenas.lt/api/cron/maintenance` su antrašte `Authorization: Bearer <CRON_SECRET>` kartą per valandą–parą (Vercel Cron, GitHub Actions ar kt.).
4. **Pirmasis administratorius**: `npm run create-admin` su gamybos reikšmėmis.
5. Prisijunkite, užpildykite *Nustatymai* (organizacija, pagalbos el. paštas – rodomi privatumo politikoje) ir pakvieskite mokytojus.

## Saugumo modelis

- **Autentifikavimas** – Supabase Auth; serveryje JWT tikrinamas per `getClaims()`. `proxy.ts` atnaujina seansą ir nukreipia neprisijungusius.
- **Rolės** – `profiles.role` (`teacher`/`admin`). Trigeris `handle_new_user` visada kuria `teacher`; `role` ir `account_status` stulpeliai naudotojui neredaguojami (stulpelių teisės + trigeris). Viešas `signUp` išjungtas.
- **RLS** – įjungta visose lentelėse. Mokytojas mato tik savo užklausas ir su jomis susijusius failus, žinutes, rezultatus, viešą istoriją; **vidinių pastabų ir vidinės istorijos nemato**. Sustabdytas/nepatvirtintas naudotojas duomenų nemato. Administratorius mato viską.
- **Būsenų keitimai** mokytojui galimi tik per `security definer` funkcijas su tikrinimais (atšaukti, patvirtinti, prašyti pakeitimų).
- **Visi privilegijuoti veiksmai** – serverio veiksmuose (`src/server/actions`), kiekvienas iš naujo tikrina naudotoją ir rolę (`requireActor`) bei validuoja įvestį su Zod. Slaptasis raktas naudojamas tik `server-only` moduliuose.
- **Failai** – privatūs segmentai; įkėlimas tik į savo aplanką (`{uid}/...`), rezultatus – tik administratorius; MIME sąrašas ir dydžio riba saugyklos lygiu; serveris patikrina objekto savininką, kelią, tipą ir dydį prieš susiedamas failą su užklausa; failų pavadinimai saugykloje generuojami (UUID + išvalytas pavadinimas). Atsisiuntimas – tik per trumpai galiojančias pasirašytas nuorodas.
- **Antraštės** – CSP `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; puslapiai `noindex`.
- **Piktnaudžiavimas** – dažnio ribojimas DB lygiu (`check_rate_limit`), vienodi atsakymai slaptažodžio atkūrime (neatskleidžiama, ar paskyra egzistuoja), pakvietimų žetonai saugomi tik kaip SHA-256 maiša, CSV eksportas apsaugotas nuo formulių įterpimo.

## Testavimas

```bash
npm run typecheck && npm run lint && npm run build
npm run test:security   # 29 RLS / Storage / rolių testai prieš vietinę Supabase
npm run seed:dev && npm run dev   # kitame lange:
npm run test:e2e        # 27 naršyklės testai
```

- **Saugumo testai** (`tests/security/rls.test.mjs`) kuria laikinus naudotojus ir tikrina tikrą DB: anoniminis lankytojas nemato duomenų ir negali registruotis; rolė iš metaduomenų ignoruojama; nepatvirtinta (pending) paskyra lieka nepatvirtinta ir negali kurti užklausų; mokytojas negali pasikeisti rolės/būsenos, kviesti administratoriaus RPC, matyti/rašyti į kito užklausą, keisti būsenos, matyti vidinių pastabų; segmentai privatūs, negalima įkelti į svetimą aplanką ar rezultatų segmentą, `.exe` atmetamas, negalima perrašyti/ištrinti objektų.
- **E2E** (`tests/e2e/workflow.spec.ts`): mokytojas pateikia muzikos užklausą (2 failai, eiliškumo keitimas, nuoroda, vokalo slankiklis), parašo žinutę → kitas mokytojas negauna nei puslapio, nei failo → administratorius randa užklausą paieška, keičia būseną su žinute, rašo vidinę pastabą, įkelia V1 → mokytojas gauna pranešimą, nemato vidinės pastabos (net HTML), perklauso V1 grotuvu, atsisiunčia, prašo pakeitimų → administratorius įkelia Final V2 (V1 išlieka) → mokytojas patvirtina → kalendorius, pakvietimas ir jo priėmimas naujame naršyklės seanse, CSV.
- **Aprėptis** (`tests/e2e/coverage.spec.ts`): visos kitos kategorijos (renginys, kompiuteris, programos, dokumentai, kita); renginys administratoriaus kalendoriuje ir `send_event_reminders` priminimas; failo ir nuorodos papildymas, administratoriaus atsakymas su priedu – mokytojo pokalbis ir varpelis atsinaujina realiu laiku (Supabase Realtime); būsenos keitimo el. laiškas (Mailpit); mokytojo atsakymas grąžina būseną „Peržiūrima“, atšaukimas; atvira registracija su patvirtinimu, prieigos sustabdymas, išjungta registracija; platformos pavadinimo keitimas; saugojimo termino valymas; **WCAG 2.2 AA** patikra su axe visuose viešuosiuose, mokytojo ir administratoriaus puslapiuose. Testo sukurti duomenys po paleidimo ištrinami.
- Prieš kartotinius paleidimus išvalykite bandymų ribas: `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "delete from public.rate_limit_events"`.
- **Slaptažodžio atkūrimas** (`tests/e2e/auth.spec.ts`): tikras laiškas per vietinį Mailpit, nuoroda, naujas slaptažodis, senas nebetinka; neegzistuojančiam adresui atsakymas toks pats.
- **Įrenginiai** (`tests/e2e/responsive.spec.ts`): visi pagrindiniai puslapiai iPhone 13, iPad Mini ir 1440 px ekrane; tikrinama, kad nėra horizontalaus slinkimo. Nustačius `E2E_SCREENSHOTS_DIR` išsaugomos ekrano nuotraukos peržiūrai.
- Jei naudojama iš anksto įdiegta Chromium: `CHROMIUM_PATH=/kelias/iki/chrome npm run test:e2e`.
- **GitHub Actions** (`.github/workflows/ci.yml`): prie kiekvieno įkėlimo ir PR – tipų patikra, lint, build (be tikrų raktų) ir saugumo testai su vietine Supabase runner'yje. Naršyklės testai CI nevykdomi (jiems reikia veikiančios programos ir bandomųjų duomenų).
- Pastaba: prisijungimai ribojami (8 per 10 min. vienam IP + el. paštui), todėl testai pernaudoja seansus.

## Projekto struktūra

```
src/
  app/                  maršrutai: (auth), (legal), app/ (mokytojas), admin/, api/, auth/
  components/           ui/, layout/, requests/ (+ wizard/), files/, admin/, notifications/, profile/, auth/
  lib/                  supabase klientai, auth, formatai (Vilniaus laikas), statusai, failai, el. paštas, užklausos, schemos
  server/actions/       serverio veiksmai (requests, admin, uploads, notifications, profile)
  proxy.ts              seanso atnaujinimas ir maršrutų apsauga
supabase/migrations/    schema, RLS, saugykla, suplanuoti darbai, priežiūra
scripts/                create-admin, seed-dev
tests/                  security/ (node:test), e2e/ (Playwright)
docs/DATABASE.md        lentelės, ryšiai, prieigos taisyklės
```

## Plėtra ateityje

Architektūra paruošta, bet šios funkcijos **neįgyvendintos**:

- **Automatinis garso apdorojimas** (pvz., vokalo atskyrimas su Demucs ar mokama API): atskiras darbininkas (worker) skaitytų `requests` su `category = 'music'` ir `form_data`, parsisiųstų originalus su slaptuoju raktu, apdorotų ir įrašytų rezultatą į `deliverables` (kaip dabar daro administratorius). UI turėtų aiškiai žymėti automatinį rezultatą ir leisti administratoriui jį patvirtinti prieš rodant mokytojui.
- **Kalendoriaus sinchronizacija** (iCal srautas administratoriui) – iš `requests.event_*` laukų.
- **Push pranešimai** – iš `notifications` lentelės (trigeriai jau kuria įrašus).
- **Kelių administratorių priskyrimas** – papildomas `assigned_to` stulpelis ir filtras.

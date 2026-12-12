# Privatumo ir duomenų apsaugos (BDAR) vertinimas

**Data:** 2026-12-12

> **Svarbu.** Tai **techninis** vertinimas. Jis nėra teisinė išvada ir negarantuoja atitikties BDAR. Teisiniai klausimai pažymėti skiltyje „Reikalingas teisininko vertinimas“. Juos turi įvertinti kompetentingas specialistas arba mokyklos duomenų apsaugos pareigūnas.

## 1. Tvarkomi asmens duomenys (patikrinta schemoje)

| Kategorija | Kur saugoma | Pastabos |
|---|---|---|
| Vardas, pavardė, el. paštas, rolė, paskyros būsena, pranešimų nustatymas | `public.profiles`, `auth.users` | Slaptažodžiai saugomi kaip maišos (bcrypt) Supabase Auth sistemoje |
| Užklausos: aprašymai, datos, renginiai | `public.requests`, `request_activity` | |
| Žinutės ir priedai | `public.messages`, `request_files` | |
| Failai: muzika, dokumentai, nuotraukos | Supabase Storage (privačios saugyklos) | Gali būti **trečiųjų asmenų** duomenų, pvz., mokinių balsai ar nuotraukos (žr. §4) |
| Vidinės pastabos | `public.internal_notes` | Mato tik administratoriai |
| Techniniai duomenys | `rate_limit_events` (IP + el. paštas raktuose, trumpai) | Seni įrašai trinami pačioje `check_rate_limit` funkcijoje |
| Sesijų slapukai | Naršyklė (`sb-*`) | Būtinieji. Analitinių ar reklaminių slapukų **nėra** (patikrinta: nėra analitikos bibliotekų `package.json`) |

## 2. Patvirtintos problemos

### GDPR-01 (P2) – nebuvo galimybės visiškai ištrinti mokytojo paskyros („teisė būti pamirštam“)

| Laukas | Reikšmė |
|---|---|
| Vieta | `src/server/actions/admin.ts` (prieš auditą buvo tik `setAccountStatus` – paskyros užblokavimas) |
| Aprašymas | Administratorius galėjo tik užblokuoti paskyrą arba ištrinti atskiras užklausas. Profilis, el. paštas, žinutės ir neprisegti failai likdavo. Privatumo politika žadėjo teisę reikalauti ištrinti duomenis, bet techninio būdo tam nebuvo. |
| Poveikis | BDAR 17 str. prašymo nebūtų įmanoma įvykdyti be rankinio SQL. Yra klaidų ir likusių failų rizika. |
| Sprendimas | `deleteTeacherAccount(userId, confirmEmail)`. Veiksmą gali atlikti tik administratorius, negalima ištrinti savęs, galima trinti tik `teacher` rolę. Reikalaujama įvesti el. pašto adresą. Veiksmas: surenka visų užklausų failų kelius ir mokytojo aplanko objektus → `auth.admin.deleteUser` (kaskadiškai trina profilį, užklausas, žinutes, pranešimus) → pašalina saugyklos objektus. Žurnale lieka tik ID, be asmens duomenų. Sąsajoje – mygtukas „Ištrinti paskyrą ir duomenis“ su patvirtinimu. |
| Ištaisyta? | **Taip** |
| Testas | `tests/e2e/audit.spec.ts` „BDAR: administratorius ištrina mokytojo paskyrą su užklausomis ir failais“. Neteisingas el. paštas → klaida. Teisingas → `auth` naudotojo nebėra, užklausų 0, saugykloje objektų 0 (įskaitant neprisegtą failą). **Praeina.** |

### GDPR-03 (P3) – privatumo politikoje nebuvo įvardyti duomenų tvarkytojai

- Politikoje dabar įvardyti tvarkytojai ir jų regionai: Supabase (Frankfurtas), Vercel (Frankfurto regionas) ir SMTP paslaugos teikėjas.
- Politikoje paminėta galimybė ištrinti paskyrą.
- Teiginio apie duomenų tvarkymo sutartis (DPA) **neįrašiau**, nes nepatikrinau, ar jos sudarytos.
- **Ištaisyta iš dalies.** Konkretų SMTP teikėją (Brevo) ir DPA turi įrašyti valdytojas.

## 3. Nustatyta, neištaisyta

| ID | Pastebėjimas | Rimtumas | Pastaba |
|---|---|---|---|
| GDPR-02 | Mokytojas negali pats atsisiųsti savo duomenų (BDAR 15 ir 20 str.). Duomenis galima pateikti tik per administratoriaus CSV eksportą ir failų atsisiuntimą. | P3 | Įvykdoma rankiniu būdu. Savitarnos eksportas – tobulinimo galimybė. |
| GDPR-04 | Vercel žurnaluose gali likti IP adresai ir URL su užklausų ID. Programos kodas el. pašto adresų į žurnalus nerašo (patikrinta `console.*` paieška `src/`). | P4 | |
| GDPR-05 | Failų saugojimo terminas (`file_retention_days`) pagal nutylėjimą **neribotas**. Užklausų įrašai ir žinutės saugomi, kol paskyra aktyvi. | P3 | Valdytojas turi nustatyti terminą ir jį įrašyti į politiką. |
| GDPR-06 | Saugyklos failai neturi atskiro šifravimo programos lygmeniu. Supabase taiko šifravimą diske (pagal teikėjo dokumentaciją; savarankiškai nepatikrinta). | P4 | |
| GDPR-07 | Peržiūros diegimai pasiekia gamybinę DB (INFRA-05). | P2/P3 | Didina asmenų, galinčių pasiekti duomenis, ratą per neperžiūrėtą kodą. |

## 4. Reikalingas teisininko arba DAP vertinimas

1. **Duomenų valdytojas ir teisinis pagrindas.** Politika nurodo BDAR 6 str. 1 d. b ir f p. Ar tinkamas pagrindas – sutartis, teisėtas interesas ar viešojo intereso užduotis (jei valdytojas – mokykla), turi įvertinti teisininkas.
2. **Trečiųjų asmenų duomenys failuose.** Muzikos įrašuose ir nuotraukose gali būti mokinių, dažnai nepilnamečių, balsų ar atvaizdų. Reikia nuspręsti dėl sutikimų ir saugojimo terminų bei pateikti mokytojams aiškias instrukcijas, ką galima įkelti.
3. **DPA su Supabase, Vercel ir Brevo.** Reikia patikrinti, ar priimtos teikėjų standartinės duomenų tvarkymo sutartys. Jei yra perdavimų už ES ribų (pvz., JAV patronuojančioms įmonėms), reikia standartinių sutarčių sąlygų (SCC).
4. **Saugojimo terminai.** Reikia nustatyti konkrečius užklausų, žinučių ir paskyrų saugojimo terminus.
5. **Poveikio duomenų apsaugai vertinimas (DPIA).** Ar jis reikalingas, kai tvarkomi nepilnamečių duomenys?
6. **Pažeidimų valdymas.** Reikia procedūros, kaip apie duomenų saugumo pažeidimą pranešti VDAI per 72 valandas.

## 5. Patikrinta ir veikia

- Prieigos izoliacija tarp mokytojų užtikrinta duomenų bazės lygmeniu (36 RLS testai).
- Failai privatūs, atsisiunčiami per trumpai galiojančias pasirašytas nuorodas (120 s ir 1800 s).
- Analitikos ir reklaminių slapukų nėra.
- Duomenys saugomi ES (Frankfurtas).
- Neprisegti įkėlimai valomi automatiškai (`purgeOrphanUploads`). Pasibaigusio termino failus galima išvalyti (patikrinta `coverage.spec.ts`).
- Kvietimai siunčiami tik nurodytam adresui, atvira registracija išjungta.

## 6. Vertinimas

**Privatumas: 64/100** (techninis vertinimas).

- **Stipriosios pusės:** techninė apsauga stipri, paskyros trynimas dabar veikia.
- **Trūkumai:** nėra savitarnos eksporto, nenustatyti saugojimo terminai, nepatvirtintos DPA, neišspręstas nepilnamečių duomenų klausimas.

# VDU „Rasos“ gimnazijos Mokinių tarybos vidinė sistema

Uždara Mokinių tarybos valdymo sistema: nariai, komitetai, susirinkimai, lankomumas, pranešimai ir administravimas. Viešų puslapių nėra, todėl be prisijungimo matomi tik prisijungimo, registracijos ir slaptažodžio atkūrimo langai.

**Technologijos:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase (Auth, Postgres, RLS), Lucide.

## Paleidimas

```bash
cd taryba
npm install
cp .env.example .env.local   # įrašykite publishable raktą
npm run dev                  # http://localhost:3100
```

| Komanda | Paskirtis |
| --- | --- |
| `npm run dev` | Kūrimo serveris (3100 prievadas) |
| `npm run build` / `npm start` | Produkcinis build ir paleidimas |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript patikra |

Aplinkos kintamieji (`.env.local`):

| Kintamasis | Reikšmė |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Sistemos adresas, pvz. `https://taryba.example.lt` (naudojamas el. laiškų nuorodose) |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://wcglphzbhkpttompedct.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → *Publishable key* |

Slaptojo `service_role` rakto programai **nereikia** ir jo nereikia niekur įrašyti. Visos teisės užtikrinamos duomenų bazėje.

## Duomenų bazė

Migracijos yra `supabase/migrations/` aplanke ir jau pritaikytos projektui `wcglphzbhkpttompedct`. Naujam projektui jas reikia vykdyti iš eilės: `supabase db push` arba SQL Editor.

| Failas | Turinys |
| --- | --- |
| `…100000_schema.sql` | Lentelės `profiles`, `committees` (3 komitetai), `events`, `attendance`, `announcements`, `activity_logs`, `app_settings` |
| `…100100_security.sql` | RLS politikos, pagalbinės funkcijos, trigeriai, `admin_update_member`, `save_attendance` |
| `…100200_statistics.sql` | Statistikos funkcijos (vykdomos kviečiančiojo teisėmis, todėl jas riboja RLS) |
| `…100300_profiles_policy.sql` | Sujungta profilių matomumo politika |
| `…100400_registration.sql` | Registracijos taisyklės DB trigeryje, `registration_settings()` |
| `…100500_committee_colors.sql` | Komitetų spalvos |
| `…100600_event_counts_scope.sql` | Žymėjimo būklė pagal tai, ką naudotojas gali matyti |

## Būtini Supabase nustatymai (Dashboard)

1. **Authentication → URL Configuration**
   - *Site URL*: sistemos adresas, pvz. `https://taryba.example.lt`.
   - *Redirect URLs*: `https://taryba.example.lt/auth/callback` ir `https://taryba.example.lt/auth/confirm`. Kuriant lokaliai, pridėkite tą patį su `http://localhost:3100`.
2. **Authentication → Emails → SMTP Settings**: įjunkite **Custom SMTP** (pvz. gimnazijos Google Workspace, Resend ar Brevo). Numatytasis Supabase siuntėjas siunčia laiškus tik projekto komandos nariams ir turi griežtą limitą, todėl be savo SMTP neveiks registracijos patvirtinimo ir slaptažodžio atkūrimo laiškai.
3. **Authentication → Sign In / Providers → Email**:
   - „Allow new users to sign up“ turi likti **įjungta**. Registraciją valdo sistema: administratorius ją uždaro *Sistemos nustatymuose*, o DB trigeris atmeta registracijas, kai ji uždaryta arba kai el. pašto domenas netinka.
   - Rekomenduojama įjungti „Confirm email“.
   - Rekomenduojama įjungti „Secure password change“.
4. (Rekomenduojama) **Authentication → Attack Protection**: įjunkite CAPTCHA ir *Leaked password protection*. Užklausų dažnio ribojimą (rate limits) Supabase taiko pagal naudotojo IP.

## Pirmasis administratorius

1. Užsiregistruokite per `/register`. Paskyra bus „Laukiama patvirtinimo“.
2. Supabase SQL Editor įvykdykite (vietoje adreso įrašykite savo el. paštą):

   ```sql
   update public.profiles
      set role = 'admin', status = 'active', approved_at = now()
    where email = 'jusu.pastas@gimnazija.lt';
   ```

3. Prisijunkite. Toliau visus narius tvirtinkite ir valdykite *Administratoriaus skyde*.

## Vaidmenys ir teisės

| Teisė | ADMIN | PRESIDENT | VICE_PRESIDENT | COMMITTEE_COORDINATOR | MEMBER |
| --- | :-: | :-: | :-: | :-: | :-: |
| Patvirtinti / atmesti narius, keisti vaidmenis ir komitetus | ✓ | | | | |
| Sistemos nustatymai, veiksmų istorija | ✓ | | | | |
| Matyti visus komitetus ir narius | ✓ | ✓ | ✓ | savo komitetą | savo komitetą |
| Žymėti lankomumą | visų | visų | visų | savo komiteto narių | |
| Kurti ir valdyti susirinkimus | visus | visus | visus | savo komiteto | |
| Pranešimai visai tarybai ir administracijos pranešimai | ✓ | ✓ | ✓ | | |
| Pranešimai komitetui | ✓ | ✓ | ✓ | savo komitetui | |
| Statistika ir CSV eksportas | visa | visa | visa | savo komiteto | tik asmeninė |

## Saugumo modelis

- **Trys patikros lygiai.**
  - Sąsaja rodo tik leidžiamus veiksmus.
  - Kiekvienas serverio veiksmas tikrina sesiją ir vaidmenį (`requireActor`).
  - Duomenų bazė savarankiškai riboja prieigą per RLS politikas, stulpelių teises ir `security definer` funkcijas.
  - Net apėjus sąsają ar API, neleistinų duomenų gauti ar pakeisti nepavyks.
- **Registracija.**
  - Trigeris `handle_new_user` visada sukuria profilį su vaidmeniu `member` ir būsena `pending`. Metaduomenyse perduotas vaidmuo ignoruojamas.
  - Laukiantis, atmestas ar deaktyvuotas naudotojas nemato jokių vidinių duomenų.
- **Vaidmenų keitimas.**
  - Galimas tik per `admin_update_member`, kuri tikrina, ar kviečiantysis yra administratorius.
  - Neleidžia pažeminti savęs, pašalinti paskutinio administratoriaus ar palikti koordinatoriaus be komiteto.
  - Tiesioginis `role` ar `status` stulpelio keitimas užblokuotas.
- **Veiksmų istorija.**
  - `activity_logs` pildo tik trigeriai ir DB funkcijos: patvirtinimai, vaidmenų keitimai, susirinkimai, lankomumas, pranešimai, nustatymai.
  - Įrašų keisti ar trinti negalima.
  - Kiekvienas lankomumo įrašas saugo, kas ir kada jį pažymėjo.
- **Slaptažodžiai.**
  - Atkūrimas vyksta per Supabase vienkartinę nuorodą (PKCE).
  - Keičiant slaptažodį profilyje, pirmiausia patikrinamas dabartinis.
  - Slaptažodžiai saugomi tik Supabase Auth.
- **Naršyklės apsauga.**
  - HTTP antraštės: CSP, `X-Frame-Options: DENY`, `noindex`.
  - Peradresavimai po prisijungimo tikrinami (`safeNextPath`).
  - CSV eksportas apsaugotas nuo formulių įterpimo.

## Pagrindinės funkcijos

- **Pagrindinis skydas:** pasisveikinimas, vaidmuo, komitetas, artimiausi susirinkimai, svarbūs ir naujausi pranešimai, asmeninis lankomumas, greitieji veiksmai pagal vaidmenį, nepažymėto lankomumo priminimai.
- **Susirinkimai:**
  - mėnesio kalendorius ir sąrašas (artėjantys ir praėję), filtras pagal auditoriją;
  - kūrimas, redagavimas ir trynimas.
- **Lankomumas:**
  - žymėjimas vienu paspaudimu ir „Pažymėti visus dalyvavusiais“;
  - pastabos, informacija apie tai, kas ir kada pažymėjo, įspėjimas apie neišsaugotus pakeitimus;
  - statistika su filtrais pagal komitetą, narį ir laikotarpį;
  - CSV eksportas (suvestinė ir detalūs įrašai).
- **Komitetai:** informacija, koordinatorius, nariai, susirinkimai, veiklos (tipas „Veikla / renginys“), lankomumo statistika.
- **Pranešimai:** auditorija (visa taryba ar komitetas), prioritetas (įprastas, svarbus, administracijos), redagavimas ir trynimas pagal teises.
- **Administratoriaus skydas:** Apžvalga, Laukiantys patvirtinimo, Visi nariai, Komitetai, Vaidmenys, Susirinkimai, Lankomumas, Statistikos, Veiksmų istorija, Sistemos nustatymai.
- **Naujos registracijos:** administratorius apie jas informuojamas sistemoje. Laukiančiųjų skaičius rodomas šoniniame meniu, skydelyje ir administravimo skiltyje. El. pašto pranešimų sistema nesiunčia.

Dalyvavimo procentas skaičiuojamas taip: (dalyvavo + vėlavo) / (dalyvavo + vėlavo + nedalyvavo). Pateisinti ir nežymėti įrašai į vardiklį neįskaičiuojami.

## Diegimas (Vercel)

1. Sukurkite naują Vercel projektą iš šios saugyklos ir nurodykite **Root Directory: `taryba`**.
2. Įrašykite tris aplinkos kintamuosius iš lentelės aukščiau. `NEXT_PUBLIC_SITE_URL` turi būti tikrasis adresas.
3. Tą patį adresą įrašykite Supabase *Site URL* ir *Redirect URLs*.

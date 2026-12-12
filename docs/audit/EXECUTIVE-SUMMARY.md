# PAGALBA – audito santrauka vadovams

**Data:** 2026-12-12 · **Galutinis statusas: READY WITH CONDITIONS** (galima naudoti, įvykdžius nurodytas sąlygas)

## Bendra būklė

PAGALBA – mokytojų pagalbos užklausų platforma. Joje pateikiamos užklausos, įkeliami muzikos ir kiti failai, bendraujama su administratoriumi ir grąžinami galutiniai darbai.

**Kas jau gerai:**
- Pagrindinės funkcijos veikia ir patikrintos automatiniais testais, kurie pereina visą darbo ciklą su tikra duomenų baze.
- Mokytojų duomenys atskirti vienas nuo kito duomenų bazės lygmeniu. Tai patvirtina 36 specialūs saugumo testai.
- Duomenys saugomi Europos Sąjungoje (Frankfurte).

**Kas dar neužtikrinta:** sistemos patikimumas ir eksploatacija – atsarginės kopijos, stebėsena ir el. pašto domenas.

## Svarbiausios rizikos

1. **Audito pataisos dar neįdiegtos į veikiančią sistemą.** Šiuo metu gamyboje vis dar yra dvi vidutinės rizikos spragos:
   - galimybė sukurti klaidinančius failų įrašus apeinant serverio patikras;
   - nukreipimo į svetimą svetainę spraga prisijungimo nuorodose.

   Pataisos paruoštos ir ištestuotos, bet jas įdiegti reikia jūsų patvirtinimo.
2. **Nėra atsarginių kopijų plano.** Praradus duomenų bazę ar failus, jų atkurti nepavyktų.
3. **El. pašto slaptažodis buvo atskleistas pokalbyje.** Jį reikia nedelsiant pakeisti.
4. **Peržiūros versijos jungiasi prie tikros duomenų bazės.** Ne galutinė, dar tikrinama kodo versija gali pasiekti realius duomenis.
5. **Laiškai siunčiami Gmail vardu per Brevo.** Dalis jų gali patekti į šlamštą.
6. **Nėra stebėsenos.** Naktinės klaidos ir neišsiųsti laiškai liktų nepastebėti.

## Kritiniai pastebėjimai

Atvirų kritinių (P0) ir didelių (P1) problemų **nėra**.

Viena kritinė problema rasta diegimo metu: serveris neturėjo prieigos prie duomenų bazės, todėl neveikė kvietimai. Ji **jau ištaisyta** gamyboje ir patvirtinta.

## Kas pataisyta šio audito metu

- Failų įrašų tikrinimas perkeltas į duomenų bazę – jo nebeįmanoma apeiti.
- Uždaryta nukreipimo į svetimą svetainę spraga.
- Sustiprinta apsauga nuo slaptažodžių spėjimo. Ribotuvas tapo atsparus lygiagrečioms užklausoms.
- El. laiškai nebeprarandami laikinų pašto serverio sutrikimų metu. Pridėti laukimo laikai.
- Nauja funkcija: administratorius gali visam laikui ištrinti mokytojo paskyrą su visais duomenimis ir failais (BDAR „teisė būti pamirštam“).
- Mobiliuosiuose telefonuose nebėra horizontalaus slinkimo (patikrinta 10 ekrano pločių).
- Teisinga failų ir įrašų trynimo tvarka. Aiškus pranešimas, kai failo dydžio riba viršija plano ribas.
- Privatumo politikoje įvardyti paslaugų teikėjai.

Visi pakeitimai yra atskiroje šakoje `audit/security-and-quality`. Jie patikrinti šiais testais:
- 3 vieneto testai;
- 36 saugumo testai;
- 33 naršyklės testai;
- tipų patikra, lint ir produkcinis build'as.

## Kas dar liko

**Būtina prieš platesnį paleidimą:**

1. Įdiegti pataisas: duomenų bazės migraciją ir kodą.
2. Pakeisti el. pašto (SMTP) raktą.
3. Įjungti GitHub šakos apsaugą ir Supabase nutekėjusių slaptažodžių patikrą.
4. Paruošti atsarginių kopijų planą ir jį išbandyti.
5. Gauti teisininko vertinimą: privatumo politika, sutartys su paslaugų teikėjais, mokinių duomenys failuose.

**Netrukus po paleidimo:**
- atskira testinė duomenų bazė;
- nuosavas domenas laiškams;
- klaidų stebėsena;
- testavimas iPhone ir Android telefonuose.

## Galutinė rekomendacija

Platformą **galima naudoti su ribotu pakviestų mokytojų ratu** – įdiegus audito pataisas ir pakeitus SMTP raktą. Platesnį paleidimą rekomenduoju tik tada, kai bus atsarginės kopijos, stebėsena ir teisinis vertinimas.

Joks auditas negali garantuoti absoliutaus saugumo. Šis vertinimas paremtas tik tuo, kas realiai patikrinta. Kas nepatikrinta, aiškiai pažymėta `FINAL-AUDIT.md`.

**Orientacinis įvertinimas:** ~72/100. Sričių balai pateikti `FINAL-AUDIT.md`.

## Dokumentai

| Failas | Turinys |
|---|---|
| `SECURITY-AUDIT.md` | Kibernetinis saugumas |
| `DATABASE-AUDIT.md` | Duomenų bazė, RLS, saugykla |
| `UX-UI-AUDIT.md` | Naudotojo patirtis, mobilieji, prieinamumas |
| `PERFORMANCE-AUDIT.md` | Našumas |
| `INFRASTRUCTURE-AUDIT.md` | GitHub, Vercel, Supabase, SMTP, Cron |
| `GDPR-PRIVACY-AUDIT.md` | Privatumas (techninis vertinimas) |
| `TEST-REPORT.md` | Testai ir jų rezultatai |
| `REMEDIATION-PLAN.md` | Taisymo planas |
| `FINAL-AUDIT.md` | Galutinė išvada, balai, atsakymai į paruošties klausimus |

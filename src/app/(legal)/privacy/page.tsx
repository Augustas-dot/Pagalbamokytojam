import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Privatumo politika" };

export default async function PrivacyPage() {
  const s = await getSettings();
  const controller = s.organization_name ?? `${s.platform_name} administratorius`;
  return (
    <article className="prose-legal">
      <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">Privatumo politika</h1>

      <h2>1. Kas tvarko jūsų duomenis</h2>
      <p>
        Duomenų valdytojas – {controller}
        {s.support_email ? (
          <>
            , kontaktai: <a href={`mailto:${s.support_email}`}>{s.support_email}</a>
          </>
        ) : null}
        . Platforma {s.platform_name} skirta mokytojų pagalbos užklausoms pateikti, aptarti ir įvykdyti.
      </p>

      <h2>2. Kokius duomenis renkame</h2>
      <ul>
        <li>Paskyros duomenys: vardas, pavardė, el. pašto adresas, slaptažodžio maiša (paties slaptažodžio nesaugome).</li>
        <li>Užklausų duomenys: jūsų pateikti aprašymai, datos, renginių informacija, įkelti failai ir nuorodos.</li>
        <li>Bendravimo duomenys: žinutės su administratoriumi ir jų priedai.</li>
        <li>Techniniai duomenys: prisijungimo seansų informacija ir saugumo tikslais trumpam saugomi užklausų dažnio įrašai.</li>
      </ul>
      <p>Nerenkame daugiau duomenų, nei būtina paslaugai suteikti. Nenaudojame reklaminių ar analitinių slapukų.</p>

      <h2>3. Kodėl ir kokiu pagrindu</h2>
      <p>
        Duomenis tvarkome, kad galėtume įvykdyti jūsų užklausas, informuoti apie jų eigą ir užtikrinti platformos saugumą. Teisinis pagrindas – teisėtas interesas ir (ar) sutarties vykdymas (BDAR 6 str. 1 d. b ir f
        p.).
      </p>

      <h2>4. Kas mato jūsų duomenis</h2>
      <ul>
        <li>Jūsų užklausas, failus ir žinutes mato tik jūs ir platformos administratoriai.</li>
        <li>Kiti mokytojai jūsų duomenų nemato – tai užtikrinama duomenų bazės lygmens prieigos taisyklėmis.</li>
        <li>Failai saugomi privačioje saugykloje ir atsisiunčiami tik per kelias minutes galiojančias asmenines nuorodas.</li>
        <li>Infrastruktūros paslaugų teikėjai tvarko duomenis tik mūsų nurodymu. Šiuo metu tai: Supabase (duomenų bazė, prisijungimas ir failų saugykla – duomenų centras Frankfurte, Vokietijoje), Vercel (svetainės veikimas – Frankfurto regionas) ir el. laiškų siuntimo paslaugos teikėjas (SMTP).</li>
      </ul>

      <h2>5. Kiek laiko saugome</h2>
      <p>
        {s.file_retention_days
          ? `Užbaigtų ar atšauktų užklausų failai automatiškai ištrinami praėjus ${s.file_retention_days} d. Užklausų įrašai ir žinutės saugomi tol, kol yra aktyvi jūsų paskyra, arba kol paprašote juos ištrinti.`
          : "Failai ir užklausų įrašai saugomi tol, kol yra aktyvi jūsų paskyra, arba kol paprašote juos ištrinti. Administratorius gali bet kada ištrinti nebereikalingus duomenis."}{" "}
        Įkelti, bet prie užklausos nepridėti failai pašalinami reguliarios priežiūros metu.
      </p>

      <h2>6. Jūsų teisės</h2>
      <p>
        Turite teisę susipažinti su savo duomenimis, juos ištaisyti, reikalauti ištrinti, apriboti tvarkymą ir gauti juos perkeliamu formatu. Vardą ir pranešimų nustatymus galite keisti paskyros puslapyje. Paprašius, administratorius gali visam laikui ištrinti jūsų paskyrą kartu su visomis užklausomis, žinutėmis ir failais. Kitais
        klausimais kreipkitės į administratorių. Taip pat turite teisę pateikti skundą Valstybinei duomenų apsaugos inspekcijai (vdai.lrv.lt).
      </p>

      <h2>7. Saugumas</h2>
      <p>
        Naudojame šifruotą ryšį (HTTPS), slaptažodžiai saugomi tik kaip maišos, prieigos teisės tikrinamos serverio ir duomenų bazės lygmeniu, o administravimo veiksmai atliekami tik serverio pusėje.
      </p>
    </article>
  );
}

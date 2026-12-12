import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Naudojimosi taisyklės" };

export default async function TermsPage() {
  const s = await getSettings();
  return (
    <article className="prose-legal">
      <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">Naudojimosi taisyklės</h1>

      <h2>1. Paskirtis</h2>
      <p>{s.platform_name} – vidinė platforma, per kurią mokytojai pateikia pagalbos užklausas (muzikos redagavimas, renginių technika, kompiuteriai, programos, dokumentai ir kt.), o administratorius jas vykdo.</p>

      <h2>2. Paskyra</h2>
      <ul>
        <li>Paskyra sukuriama pagal administratoriaus pakvietimą{s.allow_registration ? " arba užsiregistravus" : ""}. Ji asmeninė – neperduokite prisijungimo duomenų kitiems.</li>
        <li>Pastebėję neįprastą veiklą, nedelsdami pasikeiskite slaptažodį ir informuokite administratorių.</li>
        <li>Administratorius gali sustabdyti prieigą, jei pažeidžiamos šios taisyklės.</li>
      </ul>

      <h2>3. Įkeliamas turinys</h2>
      <ul>
        <li>Įkelkite tik tuos failus, kuriuos turite teisę naudoti ir kurie reikalingi užklausai įvykdyti.</li>
        <li>Neįkelkite jautrių asmens duomenų (pvz., sveikatos informacijos, asmens kodų), jei tai nebūtina.</li>
        <li>Draudžiama įkelti kenkėjiškus, neteisėtus ar autorių teises pažeidžiančius failus. Leidžiami tik nurodyti failų tipai ir dydžiai.</li>
        <li>Už įkelto turinio teisėtumą (pvz., muzikos naudojimą renginiuose) atsako jį pateikęs naudotojas.</li>
      </ul>

      <h2>4. Užklausų vykdymas</h2>
      <p>
        Pagalba teikiama pagal galimybes. Nurodyti terminai yra pageidaujami ir derinami su administratoriumi. Būsenos ir rezultatai skelbiami platformoje. Platforma neapdoroja failų automatiškai – darbus atlieka
        žmogus.
      </p>

      <h2>5. Duomenys</h2>
      <p>
        Asmens duomenys tvarkomi pagal <Link href="/privacy">privatumo politiką</Link>.
      </p>

      <h2>6. Kontaktai</h2>
      <p>{s.support_email ? <>Klausimus siųskite adresu <a href={`mailto:${s.support_email}`}>{s.support_email}</a>.</> : "Klausimus užduokite administratoriui per platformą."}</p>
    </article>
  );
}

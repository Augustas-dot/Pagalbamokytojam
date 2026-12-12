import type { RequestCategory } from "@/lib/types";

export const CATEGORY_ORDER: RequestCategory[] = ["music", "event", "computer", "software", "documents", "other"];

export const CATEGORY_META: Record<
  RequestCategory,
  { label: string; short: string; description: string }
> = {
  music: {
    label: "Muzikos redagavimas",
    short: "Muzika",
    description: "Muzikos karpymas, jungimas, vokalo pašalinimas ir kiti garso darbai.",
  },
  event: {
    label: "Renginių techninis aptarnavimas",
    short: "Renginys",
    description: "DJ, muzikos paleidimas, garso aparatūra, mikrofonai ir techninė pagalba renginiuose.",
  },
  computer: {
    label: "Pagalba su kompiuteriu",
    short: "Kompiuteris",
    description: "Programų diegimas, nustatymai, trikčių sprendimas ir kita kompiuterinė pagalba.",
  },
  software: {
    label: "Programos ir skaitmeniniai įrankiai",
    short: "Programos",
    description: "Pagalba su „PowerPoint“, „Canva“, „Word“, „Excel“ ir kitomis programomis.",
  },
  documents: {
    label: "Dokumentai ir prezentacijos",
    short: "Dokumentai",
    description: "Prezentacijų paruošimas, dokumentų tvarkymas, maketavimas ir kiti darbai.",
  },
  other: {
    label: "Kita užklausa",
    short: "Kita",
    description: "Aprašykite savo poreikį – kartu rasime sprendimą.",
  },
};

export function isRequestCategory(v: string): v is RequestCategory {
  return (CATEGORY_ORDER as string[]).includes(v);
}

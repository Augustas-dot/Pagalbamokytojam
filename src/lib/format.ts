/**
 * Datų ir kitų reikšmių formatavimas. Visos datos rodomos Lietuvos laiku.
 */
export const TIME_ZONE = "Europe/Vilnius";
const LOCALE = "lt-LT";

const dateFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const dateTimeFmt = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
const longDateFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", year: "numeric", month: "long", day: "numeric", weekday: "long" });
const monthFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", year: "numeric", month: "long" });
const shortDayFmt = new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", month: "short", day: "numeric" });

/** Laiko žyma (timestamptz) -> „2026-12-12 14:05“ */
export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return dateTimeFmt.format(new Date(value));
}

/** Laiko žyma -> „2026-12-12“ (Lietuvos laiku) */
export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return dateFmt.format(new Date(value));
}

export function formatTimeOfDay(value: string | null | undefined) {
  if (!value) return "—";
  return timeFmt.format(new Date(value));
}

/** Kalendorinė data be laiko juostos („YYYY-MM-DD“) -> „2026-12-12“ */
export function formatPlainDate(value: string | null | undefined) {
  if (!value) return "—";
  return value;
}

/** „YYYY-MM-DD“ -> „2026 m. gruodžio 12 d., šeštadienis“ */
export function formatPlainDateLong(value: string | null | undefined) {
  if (!value) return "—";
  return longDateFmt.format(new Date(`${value}T00:00:00Z`));
}

export function formatPlainDateShort(value: string) {
  return shortDayFmt.format(new Date(`${value}T00:00:00Z`));
}

export function formatMonth(year: number, month: number) {
  const s = monthFmt.format(new Date(Date.UTC(year, month - 1, 1)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** „HH:MM:SS“ -> „HH:MM“ */
export function formatClock(value: string | null | undefined) {
  if (!value) return "—";
  return value.slice(0, 5);
}

/** Šiandienos data Lietuvos laiku („YYYY-MM-DD“). */
export function todayInVilnius(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return parts; // en-CA formatuoja kaip YYYY-MM-DD
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Kiek dienų liko iki datos (neigiama – vėluojama). */
export function daysUntil(date: string, today: string = todayInVilnius()) {
  const a = Date.parse(`${today}T00:00:00Z`);
  const b = Date.parse(`${date}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function describeDue(date: string | null | undefined, today: string = todayInVilnius()) {
  if (!date) return null;
  const d = daysUntil(date, today);
  if (d < 0) return { text: `Vėluoja ${Math.abs(d)} d.`, tone: "danger" as const };
  if (d === 0) return { text: "Šiandien", tone: "warning" as const };
  if (d === 1) return { text: "Rytoj", tone: "warning" as const };
  if (d <= 7) return { text: `Po ${d} d.`, tone: "info" as const };
  return { text: `Po ${d} d.`, tone: "muted" as const };
}

/** Santykinis laikas pranešimams: „prieš 5 min.“ */
export function formatRelative(value: string, now: Date = new Date()) {
  const diff = Math.round((now.getTime() - new Date(value).getTime()) / 1000);
  if (diff < 45) return "ką tik";
  if (diff < 3600) return `prieš ${Math.max(1, Math.round(diff / 60))} min.`;
  if (diff < 86_400) return `prieš ${Math.round(diff / 3600)} val.`;
  if (diff < 7 * 86_400) return `prieš ${Math.round(diff / 86_400)} d.`;
  return formatDate(value);
}

export function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toLocaleString(LOCALE, { maximumFractionDigits: n < 10 && i > 0 ? 1 : 0 })} ${units[i]}`;
}

/** Lietuviška daugiskaita: 1 užklausa, 2 užklausos, 10 užklausų. */
export function plural(n: number, forms: [string, string, string]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 9 && (mod100 < 11 || mod100 > 19)) return forms[1];
  return forms[2];
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

const MONTHS_GENITIVE = ["sausio", "vasario", "kovo", "balandžio", "gegužės", "birželio", "liepos", "rugpjūčio", "rugsėjo", "spalio", "lapkričio", "gruodžio"];
const MONTHS_SHORT = ["Sau", "Vas", "Kov", "Bal", "Geg", "Bir", "Lie", "Rgp", "Rgs", "Spa", "Lap", "Grd"];

/** „YYYY-MM-DD“ -> „gruodžio 12 d.“ */
export function formatDayMonth(value: string) {
  return `${MONTHS_GENITIVE[Number(value.slice(5, 7)) - 1]} ${Number(value.slice(8, 10))} d.`;
}

/** „YYYY-MM-DD“ -> „Grd“ */
export function formatMonthShort(value: string) {
  return MONTHS_SHORT[Number(value.slice(5, 7)) - 1];
}

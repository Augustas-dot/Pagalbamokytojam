/** Visos datos rodomos ir įvedamos Vilniaus laiku. */
export const TZ = "Europe/Vilnius";

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("lt-LT", { timeZone: TZ, ...opts });

const dateFmt = fmt({ year: "numeric", month: "long", day: "numeric" });
const shortDateFmt = fmt({ month: "short", day: "numeric" });
const weekdayFmt = fmt({ weekday: "long" });
const timeFmt = fmt({ hour: "2-digit", minute: "2-digit", hour12: false });
const monthFmt = fmt({ year: "numeric", month: "long" });

export const formatDate = (iso: string | Date) => dateFmt.format(new Date(iso));
export const formatShortDate = (iso: string | Date) => shortDateFmt.format(new Date(iso));
export const formatWeekday = (iso: string | Date) => weekdayFmt.format(new Date(iso));
export const formatTime = (iso: string | Date) => timeFmt.format(new Date(iso));
export const formatDateTime = (iso: string | Date) => `${formatDate(iso)}, ${formatTime(iso)}`;
export const formatMonth = (iso: string | Date) => {
  const s = monthFmt.format(new Date(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const formatTimeRange = (start: string, end: string) => `${formatTime(start)}–${formatTime(end)}`;

/** Vilniaus kalendorinės datos dalys. */
export function vilniusParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour") % 24, minute: get("minute") };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD Vilniaus laiku. */
export function toDateInput(d: Date | string) {
  const p = vilniusParts(new Date(d));
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** HH:MM Vilniaus laiku. */
export function toTimeInput(d: Date | string) {
  const p = vilniusParts(new Date(d));
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export const todayVilnius = () => toDateInput(new Date());

/** Vilniaus vietinė data ir laikas → UTC momentas (įvertinant vasaros laiką). */
export function vilniusToUtc(date: string, time = "00:00"): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let ts = wall - offsetAt(wall);
  ts = wall - offsetAt(ts);
  return new Date(ts);
}

function offsetAt(ts: number) {
  const p = vilniusParts(new Date(ts));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ts / 60000) * 60000;
}

/** Mėnesio ribos (UTC) pagal „YYYY-MM“. */
export function monthBounds(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
  return { from: vilniusToUtc(`${y}-${pad(m)}-01`), to: vilniusToUtc(`${next}-01`) };
}

export function currentMonth() {
  const p = vilniusParts(new Date());
  return `${p.year}-${pad(p.month)}`;
}

export function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

export const isValidMonth = (s: string | undefined): s is string => !!s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
export const isValidDate = (s: string | undefined): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function relativeDays(iso: string) {
  const today = vilniusToUtc(todayVilnius()).getTime();
  const day = vilniusToUtc(toDateInput(iso)).getTime();
  const diff = Math.round((day - today) / 86400000);
  if (diff === 0) return "Šiandien";
  if (diff === 1) return "Rytoj";
  if (diff === -1) return "Vakar";
  if (diff > 1 && diff < 7) return `Po ${diff} d.`;
  return null;
}

export const fullName = (p: { first_name: string; last_name: string } | null | undefined) =>
  p ? `${p.first_name} ${p.last_name}` : "—";

export const initials = (p: { first_name: string; last_name: string }) =>
  `${p.first_name.charAt(0)}${p.last_name.charAt(0)}`.toUpperCase();

/** ISO laikas prieš n dienų. */
export const daysAgoIso = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

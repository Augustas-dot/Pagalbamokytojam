import { attendanceRate } from "@/lib/roles";

const SHORT = ["Sau", "Vas", "Kov", "Bal", "Geg", "Bir", "Lie", "Rgp", "Rgs", "Spl", "Lap", "Grd"];
const LONG = ["sausis", "vasaris", "kovas", "balandis", "gegužė", "birželis", "liepa", "rugpjūtis", "rugsėjis", "spalis", "lapkritis", "gruodis"];

/** Mėnesių stulpeliai laikotarpiui (iki 24 paskutinių mėnesių; tušti – „—“). */
export function monthlyColumns(from: string, to: string, data: { month: string; meetings: number; present: number; late: number; absent: number; excused: number }[]) {
  const map = new Map(data.map((d) => [d.month.slice(0, 7), d]));
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  let start = fy * 12 + fm - 1;
  const end = ty * 12 + tm - 1;
  if (end - start > 23) start = end - 23;
  const cols = [];
  for (let i = start; i <= end; i++) {
    const y = Math.floor(i / 12);
    const m = (i % 12) + 1;
    const key = `${y}-${String(m).padStart(2, "0")}`;
    const d = map.get(key);
    const rate = d ? attendanceRate(d) : null;
    cols.push({
      key,
      label: SHORT[m - 1],
      value: rate,
      hint: d ? `${y} m. ${LONG[m - 1]}: ${rate === null ? "—" : `${rate}%`} · susirinkimų ${d.meetings}` : `${y} m. ${LONG[m - 1]}: duomenų nėra`,
    });
  }
  return cols;
}

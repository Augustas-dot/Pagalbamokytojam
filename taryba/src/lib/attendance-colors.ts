import type { AttendanceStatus } from "@/lib/types";

/**
 * Lankomumo būsenų spalvos (patikrintos daltonizmo validatoriumi). Spalva
 * niekada nenaudojama viena – visada su pavadinimu, legenda ar skaičiumi.
 */
export const ATTENDANCE_COLOR: Record<Exclude<AttendanceStatus, "unmarked">, string> = {
  present: "#13845a",
  late: "#d48806",
  excused: "#3b6fd0",
  absent: "#cf3a3f",
};

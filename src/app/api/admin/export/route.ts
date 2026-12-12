import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { parseFilters, queryAdminRequests } from "@/lib/admin-requests";
import { CATEGORY_META } from "@/lib/requests/categories";
import { PRIORITY_META, statusLabel } from "@/lib/status";
import { formatDateTime, formatPlainDate } from "@/lib/format";

/** CSV eksportas administratoriui (tik pagal aktyvius filtrus). */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.profile.role !== "admin" || user.profile.account_status !== "active") {
    return new NextResponse("Neturite teisės.", { status: 403 });
  }
  const filters = parseFilters(Object.fromEntries(req.nextUrl.searchParams));
  const rows = await queryAdminRequests(filters, 5000);

  const esc = (v: unknown) => {
    let s = String(v ?? "");
    // Apsauga nuo formulių įterpimo skaičiuoklėse.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ["Numeris", "Pavadinimas", "Kategorija", "Būsena", "Prioritetas", "Mokytojas", "El. paštas", "Pateikta", "Terminas", "Renginio data"];
  const lines = rows.map((r) =>
    [
      r.request_number,
      r.title,
      CATEGORY_META[r.category].label,
      statusLabel(r.status, "admin"),
      PRIORITY_META[r.priority].label,
      r.profiles?.full_name ?? "",
      r.profiles?.email ?? "",
      formatDateTime(r.created_at),
      r.due_date ? formatPlainDate(r.due_date) : "",
      r.event_date ? formatPlainDate(r.event_date) : "",
    ]
      .map(esc)
      .join(";"),
  );
  const csv = "﻿" + [header.map(esc).join(";"), ...lines].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pagalba-uzklausos-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

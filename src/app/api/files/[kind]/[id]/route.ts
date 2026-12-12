import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DELIVERABLES_BUCKET, REQUEST_FILES_BUCKET, createSignedFileUrl } from "@/lib/storage";
import { UUID_RE } from "@/lib/files";

/**
 * Saugus failų atsisiuntimas. Teisės tikrinamos per RLS (naudotojo vardu
 * skaitomas failo įrašas), tada sukuriama trumpo galiojimo pasirašyta nuoroda.
 *   /api/files/request/{id}            – peržiūra / perklausa
 *   /api/files/deliverable/{id}?download=1 – atsisiuntimas
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await ctx.params;
  if (!UUID_RE.test(id) || (kind !== "request" && kind !== "deliverable")) {
    return new NextResponse("Nerasta", { status: 404 });
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return new NextResponse("Neprisijungta", { status: 401 });

  const table = kind === "request" ? "request_files" : "deliverables";
  const { data: file } = await supabase.from(table).select("file_name, storage_path").eq("id", id).maybeSingle();
  if (!file) return new NextResponse("Nerasta", { status: 404 });

  const download = request.nextUrl.searchParams.get("download") === "1";
  const url = await createSignedFileUrl(kind === "request" ? REQUEST_FILES_BUCKET : DELIVERABLES_BUCKET, file.storage_path, {
    download: download ? file.file_name : false,
    expiresIn: download ? 120 : 1800,
  });
  if (!url) return new NextResponse("Failas nepasiekiamas", { status: 404 });

  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
}

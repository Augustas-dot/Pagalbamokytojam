import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";
import { purgeOrphanUploads, runRetention } from "@/lib/retention";
import { dispatchPendingEmails } from "@/lib/email";

/**
 * Suplanuoti priežiūros darbai (pvz., kartą per parą per Vercel Cron ar kitą planuoklį):
 *  - renginių priminimai (jei pg_cron neprieinamas),
 *  - failų saugojimo tvarkos taikymas,
 *  - nepriskirtų įkėlimų valymas,
 *  - el. laiškų eilė.
 * Apsaugota antrašte: Authorization: Bearer <CRON_SECRET>.
 */
export async function GET(request: NextRequest) {
  const secret = serverEnv().cronSecret;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || secret.length < 16 || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return NextResponse.json({ error: "Neleidžiama" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: reminders } = await admin.rpc("send_event_reminders");
  const { data: settings } = await admin.from("app_settings").select("file_retention_days").eq("id", 1).single();
  const retention = settings?.file_retention_days ? await runRetention(settings.file_retention_days) : null;
  const orphans = await purgeOrphanUploads();
  const emails = await dispatchPendingEmails();

  return NextResponse.json({ ok: true, reminders: reminders ?? 0, retention, orphans, emails });
}

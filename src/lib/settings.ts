import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { AppSettings } from "@/lib/types";

const FALLBACK: AppSettings = {
  id: 1,
  platform_name: "PAGALBA",
  tagline: "Visa reikalinga pagalba mokytojams – vienoje vietoje.",
  logo_url: null,
  support_email: null,
  organization_name: null,
  allow_registration: false,
  require_approval: true,
  max_upload_mb: 200,
  file_retention_days: null,
  request_prefix: "PG",
  updated_at: new Date(0).toISOString(),
};

/** Platformos nustatymai (prekės ženklas, registracija, failų ribos). */
export const getSettings = cache(async (): Promise<AppSettings> => {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("*").eq("id", 1).maybeSingle();
  return data ?? FALLBACK;
});

"use server";

import { requireActor } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidUploadPath } from "@/lib/files";
import { DELIVERABLES_BUCKET, REQUEST_FILES_BUCKET, removeObjects } from "@/lib/storage";

/**
 * Pašalina naudotojo įkeltą, bet dar prie užklausos nepriskirtą failą
 * (pvz., kai failas pašalinamas formoje prieš pateikimą).
 */
export async function discardUpload(bucket: string, path: string) {
  try {
    const { profile } = await requireActor();
    const admin = createAdminClient();

    if (bucket === REQUEST_FILES_BUCKET) {
      if (!isValidUploadPath(path, profile.id)) return;
      const { count } = await admin.from("request_files").select("id", { count: "exact", head: true }).eq("storage_path", path);
      if (count) return; // jau priskirtas užklausai – netriname
      await removeObjects(REQUEST_FILES_BUCKET, [path]);
    } else if (bucket === DELIVERABLES_BUCKET && profile.role === "admin") {
      const folder = path.split("/")[0] ?? "";
      if (!isValidUploadPath(path, folder)) return;
      const { count } = await admin.from("deliverables").select("id", { count: "exact", head: true }).eq("storage_path", path);
      if (count) return;
      await removeObjects(DELIVERABLES_BUCKET, [path]);
    }
  } catch {
    // tyliai – tai tik tvarkymas
  }
}

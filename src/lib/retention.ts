import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { DELIVERABLES_BUCKET, REQUEST_FILES_BUCKET, removeObjects } from "@/lib/storage";

/** Ištrina nurodytų užklausų failus iš saugyklos. */
export async function purgeRequestFiles(requestIds: string[]) {
  if (!requestIds.length) return 0;
  const admin = createAdminClient();
  const [files, deliverables] = await Promise.all([
    admin.from("request_files").select("storage_path").in("request_id", requestIds),
    admin.from("deliverables").select("storage_path").in("request_id", requestIds),
  ]);
  const a = (files.data ?? []).map((f) => f.storage_path);
  const b = (deliverables.data ?? []).map((f) => f.storage_path);
  await removeObjects(REQUEST_FILES_BUCKET, a);
  await removeObjects(DELIVERABLES_BUCKET, b);
  return a.length + b.length;
}

/**
 * Failų saugojimo tvarka: užklausų, užbaigtų ar atšauktų seniau nei `days`
 * dienų, failai ištrinami (užklausos įrašas ir susirašinėjimas paliekami).
 */
export async function runRetention(days: number) {
  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data: old } = await admin
    .from("requests")
    .select("id")
    .in("status", ["completed", "cancelled"])
    .or(`completed_at.lt.${cutoff},cancelled_at.lt.${cutoff}`);
  const ids = (old ?? []).map((r) => r.id);
  const files = await purgeRequestFiles(ids);
  if (ids.length) {
    await admin.from("request_files").delete().in("request_id", ids);
    await admin.from("deliverables").delete().in("request_id", ids);
  }
  return { requests: ids.length, files };
}

/**
 * Įkelti, bet prie užklausos nepriskirti failai (pvz., uždaryta forma)
 * ištrinami po 3 dienų.
 */
export async function purgeOrphanUploads() {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("orphan_storage_objects", { p_older_than_hours: 72 });
  if (error || !data?.length) return 0;
  const byBucket = new Map<string, string[]>();
  data.forEach((o) => byBucket.set(o.bucket_id, [...(byBucket.get(o.bucket_id) ?? []), o.name]));
  for (const [bucket, paths] of byBucket) {
    if (bucket === REQUEST_FILES_BUCKET || bucket === DELIVERABLES_BUCKET) await removeObjects(bucket, paths);
  }
  return data.length;
}

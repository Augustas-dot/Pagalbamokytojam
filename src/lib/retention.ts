import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { DELIVERABLES_BUCKET, REQUEST_FILES_BUCKET, removeObjects } from "@/lib/storage";

/** Užklausų failų keliai saugykloje. */
export async function collectRequestFilePaths(requestIds: string[]) {
  if (!requestIds.length) return { requestFiles: [] as string[], deliverables: [] as string[] };
  const admin = createAdminClient();
  const [files, deliverables] = await Promise.all([
    admin.from("request_files").select("storage_path").in("request_id", requestIds),
    admin.from("deliverables").select("storage_path").in("request_id", requestIds),
  ]);
  if (files.error || deliverables.error) throw new Error("Nepavyko gauti failų sąrašo");
  return { requestFiles: (files.data ?? []).map((f) => f.storage_path), deliverables: (deliverables.data ?? []).map((f) => f.storage_path) };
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
  if (!ids.length) return { requests: 0, files: 0 };
  // Įrašai trinami prieš failus: nepavykus trynimui, failai neprarandami.
  const paths = await collectRequestFilePaths(ids);
  const [rf, dl] = await Promise.all([
    admin.from("request_files").delete().in("request_id", ids),
    admin.from("deliverables").delete().in("request_id", ids),
  ]);
  if (rf.error || dl.error) throw new Error("Nepavyko ištrinti failų įrašų");
  await removeObjects(REQUEST_FILES_BUCKET, paths.requestFiles);
  await removeObjects(DELIVERABLES_BUCKET, paths.deliverables);
  return { requests: ids.length, files: paths.requestFiles.length + paths.deliverables.length };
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

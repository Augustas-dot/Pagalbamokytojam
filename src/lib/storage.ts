import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanDisplayName, describeFileType, isValidUploadPath } from "@/lib/files";
import type { StagedFile } from "@/lib/requests/schemas";

export const REQUEST_FILES_BUCKET = "request-files";
export const DELIVERABLES_BUCKET = "deliverables";
export type Bucket = typeof REQUEST_FILES_BUCKET | typeof DELIVERABLES_BUCKET;

/**
 * Patikrina, kad naršyklėje įkeltas failas tikrai egzistuoja saugykloje,
 * priklauso šiam naudotojui ir atitinka leidžiamus tipus bei dydį.
 * Grąžina serverio patvirtintus metaduomenis.
 */
export async function verifyStagedFile(
  bucket: Bucket,
  file: StagedFile,
  opts: { ownerId: string; folder: string; maxBytes: number },
): Promise<{ ok: true; name: string; path: string; size: number; type: string } | { ok: false; error: string }> {
  const name = cleanDisplayName(file.name);
  if (!isValidUploadPath(file.path, opts.folder)) {
    return { ok: false, error: `Netinkamas failo kelias: ${name}` };
  }
  const type = describeFileType(name);
  if (!type) return { ok: false, error: `Nepalaikomas failo formatas: ${name}` };

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("storage_object_meta", { p_bucket: bucket, p_path: file.path });
  const meta = data?.[0];
  if (error || !meta) return { ok: false, error: `Failas nerastas saugykloje: ${name}. Įkelkite jį iš naujo.` };
  if (meta.owner_id !== opts.ownerId) return { ok: false, error: `Failas priklauso kitam naudotojui: ${name}` };
  const size = Number(meta.size ?? 0);
  if (size > opts.maxBytes) return { ok: false, error: `Failas per didelis: ${name}` };

  return { ok: true, name, path: file.path, size, type: meta.mimetype || type.mime };
}

/** Riboto galiojimo pasirašyta nuoroda failui atsisiųsti ar perklausyti. */
export async function createSignedFileUrl(
  bucket: Bucket,
  path: string,
  opts: { download?: string | false; expiresIn?: number } = {},
) {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, opts.expiresIn ?? 300, opts.download ? { download: opts.download } : undefined);
  if (error || !data) return null;
  return data.signedUrl;
}

export async function removeObjects(bucket: Bucket, paths: string[]) {
  if (paths.length === 0) return;
  const admin = createAdminClient();
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + 100));
    if (error) console.error("storage remove failed", bucket, error.message);
  }
}

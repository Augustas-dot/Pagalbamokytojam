/**
 * Failų tipų, dydžių ir pavadinimų taisyklės. Naudojama ir naršyklėje,
 * ir serveryje (serveris visada tikrina iš naujo).
 */

export type FileKind = "audio" | "video" | "image" | "document" | "archive";

/** Leidžiami plėtiniai ir jų kanoninis MIME tipas. */
export const EXTENSION_MIME: Record<string, { mime: string; kind: FileKind }> = {
  mp3: { mime: "audio/mpeg", kind: "audio" },
  wav: { mime: "audio/wav", kind: "audio" },
  m4a: { mime: "audio/mp4", kind: "audio" },
  aac: { mime: "audio/aac", kind: "audio" },
  flac: { mime: "audio/flac", kind: "audio" },
  ogg: { mime: "audio/ogg", kind: "audio" },
  opus: { mime: "audio/opus", kind: "audio" },
  mp4: { mime: "video/mp4", kind: "video" },
  mov: { mime: "video/quicktime", kind: "video" },
  webm: { mime: "video/webm", kind: "video" },
  jpg: { mime: "image/jpeg", kind: "image" },
  jpeg: { mime: "image/jpeg", kind: "image" },
  png: { mime: "image/png", kind: "image" },
  webp: { mime: "image/webp", kind: "image" },
  gif: { mime: "image/gif", kind: "image" },
  heic: { mime: "image/heic", kind: "image" },
  heif: { mime: "image/heif", kind: "image" },
  pdf: { mime: "application/pdf", kind: "document" },
  doc: { mime: "application/msword", kind: "document" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", kind: "document" },
  ppt: { mime: "application/vnd.ms-powerpoint", kind: "document" },
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", kind: "document" },
  xls: { mime: "application/vnd.ms-excel", kind: "document" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", kind: "document" },
  odt: { mime: "application/vnd.oasis.opendocument.text", kind: "document" },
  odp: { mime: "application/vnd.oasis.opendocument.presentation", kind: "document" },
  ods: { mime: "application/vnd.oasis.opendocument.spreadsheet", kind: "document" },
  rtf: { mime: "application/rtf", kind: "document" },
  txt: { mime: "text/plain", kind: "document" },
  csv: { mime: "text/csv", kind: "document" },
  zip: { mime: "application/zip", kind: "archive" },
};

export const ACCEPT_ATTRIBUTE = Object.keys(EXTENSION_MIME)
  .map((e) => `.${e}`)
  .join(",");

export const AUDIO_EXTENSIONS = Object.entries(EXTENSION_MIME)
  .filter(([, v]) => v.kind === "audio")
  .map(([k]) => k);

export const SUPPORTED_FORMATS_TEXT =
  "Garsas (MP3, WAV, M4A, AAC, FLAC, OGG), vaizdo įrašai (MP4, MOV), nuotraukos (JPG, PNG, HEIC), dokumentai (PDF, Word, PowerPoint, Excel), ZIP";

export const MAX_FILES_PER_UPLOAD = 20;

export function fileExtension(name: string) {
  const m = /\.([a-z0-9]{1,8})$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : "";
}

export function describeFileType(name: string): { mime: string; kind: FileKind } | null {
  return EXTENSION_MIME[fileExtension(name)] ?? null;
}

export function fileKindFromMime(mime: string | null | undefined): FileKind | "other" {
  if (!mime) return "other";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  if (mime === "application/zip") return "archive";
  return "document";
}

/** Naršyklėje paprastai grojami formatai (FLAC/OGG priklauso nuo naršyklės). */
export function isPlayableAudio(mime: string) {
  return ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/ogg", "audio/flac", "audio/opus", "audio/webm"].includes(mime);
}

const LT_MAP: Record<string, string> = {
  ą: "a", č: "c", ę: "e", ė: "e", į: "i", š: "s", ų: "u", ū: "u", ž: "z",
  Ą: "A", Č: "C", Ę: "E", Ė: "E", Į: "I", Š: "S", Ų: "U", Ū: "U", Ž: "Z",
};

/**
 * Saugus failo pavadinimas saugyklos keliui: tik [a-zA-Z0-9._-],
 * be katalogų, be paslėptų failų, ribotas ilgis. Originalus pavadinimas
 * saugomas duomenų bazėje ir rodomas naudotojui.
 */
export function safeStorageName(name: string) {
  const ext = fileExtension(name);
  const base = name
    .replace(/\.[^.]*$/, "")
    .split("")
    .map((c) => LT_MAP[c] ?? c)
    .join("")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_.-]+|[_.-]+$/g, "")
    .slice(0, 80);
  return `${base || "failas"}${ext ? `.${ext}` : ""}`;
}

/** Rodomo pavadinimo išvalymas (pašalinami valdymo simboliai ir katalogų dalys). */
export function cleanDisplayName(name: string) {
  const last = name.split(/[\\/]/).pop() ?? name;
  const cleaned = last.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
  return cleaned || "failas";
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tikrina, ar kelias atitinka „{uid}/{uuid}/{saugus_pavadinimas}“ formatą. */
export function isValidUploadPath(path: string, ownerFolder: string) {
  const parts = path.split("/");
  if (parts.length !== 3) return false;
  const [folder, id, file] = parts;
  return folder === ownerFolder && UUID_RE.test(id) && /^[a-zA-Z0-9_-]+(\.[a-z0-9]{1,8})?$/.test(file) && file === safeStorageName(file);
}

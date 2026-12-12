"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import * as tus from "tus-js-client";
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, GripVertical, RotateCw, UploadCloud, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { publicEnv } from "@/lib/env";
import { ACCEPT_ATTRIBUTE, MAX_FILES_PER_UPLOAD, SUPPORTED_FORMATS_TEXT, describeFileType, safeStorageName } from "@/lib/files";
import { formatFileSize } from "@/lib/format";
import { cn } from "@/lib/cn";
import { FileIcon } from "./file-icon";
import { discardUpload } from "@/server/actions/uploads";

export type UploadStatus = "queued" | "uploading" | "done" | "error" | "interrupted";

export type UploadItem = {
  key: string;
  name: string;
  size: number;
  type: string;
  progress: number;
  status: UploadStatus;
  path?: string;
  error?: string;
  /** Ar įkėlimą galima tęsti nuo nutrūkimo vietos (yra gyvas TUS objektas). */
  retryable?: boolean;
};

type Bucket = "request-files" | "deliverables";

const CHUNK_SIZE = 6 * 1024 * 1024; // Supabase reikalauja 6 MB dalių

/**
 * Failų įkėlimas tiesiai į privačią Supabase saugyklą naudojant TUS protokolą:
 * eigos indikatorius, automatiniai pakartojimai nutrūkus ryšiui ir galimybė
 * tęsti įkėlimą (pasirinkus tą patį failą dar kartą).
 */
export function FileUploader({
  bucket,
  folder,
  maxBytes,
  initialItems = [],
  onChange,
  reorderable = false,
  compact = false,
  label = "Įkelkite failus",
  hint,
  audioOnly = false,
  maxFiles = MAX_FILES_PER_UPLOAD,
}: {
  bucket: Bucket;
  folder: string;
  maxBytes: number;
  initialItems?: UploadItem[];
  onChange?: (items: UploadItem[]) => void;
  reorderable?: boolean;
  compact?: boolean;
  label?: string;
  hint?: string;
  audioOnly?: boolean;
  maxFiles?: number;
}) {
  const [items, setItems] = useState<UploadItem[]>(initialItems);
  const [dragOver, setDragOver] = useState(false);
  const [rejections, setRejections] = useState<string[]>([]);
  const uploads = useRef(new Map<string, { upload: tus.Upload; file: File }>());
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const inputId = useId();
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onChangeRef.current?.(items);
  }, [items]);

  // Nutraukiame aktyvius įkėlimus, kai komponentas pašalinamas.
  useEffect(() => {
    const map = uploads.current;
    return () => {
      map.forEach(({ upload }) => void upload.abort(false));
    };
  }, []);

  const patch = useCallback((key: string, p: Partial<UploadItem>) => {
    setItems((all) => all.map((it) => (it.key === key ? { ...it, ...p } : it)));
  }, []);

  const startUpload = useCallback(
    async (key: string, file: File, mime: string) => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        patch(key, { status: "error", error: "Sesija baigėsi. Prisijunkite iš naujo." });
        return;
      }
      const objectName = `${folder}/${crypto.randomUUID()}/${safeStorageName(file.name)}`;

      const upload = new tus.Upload(file, {
        endpoint: `${publicEnv.supabaseUrl}/storage/v1/upload/resumable`,
        retryDelays: [0, 1000, 3000, 5000, 10000, 20000],
        headers: { authorization: `Bearer ${token}`, apikey: publicEnv.supabaseKey, "x-upsert": "false" },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        storeFingerprintForResuming: true,
        chunkSize: CHUNK_SIZE,
        metadata: { bucketName: bucket, objectName, contentType: mime, cacheControl: "3600" },
        onProgress(sent, total) {
          patch(key, { progress: total ? sent / total : 0, status: "uploading" });
        },
        onError(err) {
          const status = (err as tus.DetailedError).originalResponse?.getStatus?.();
          const body = (err as tus.DetailedError).originalResponse?.getBody?.() ?? "";
          let message = "Įkėlimas nepavyko. Patikrinkite interneto ryšį ir bandykite dar kartą.";
          if (status === 413 || /size|too large|exceeded/i.test(body)) message = "Failas per didelis.";
          else if (status === 415 || /mime|type/i.test(body)) message = "Šio formato failai nepriimami.";
          else if (status === 401 || status === 403) message = "Neturite teisės įkelti šio failo. Prisijunkite iš naujo.";
          patch(key, { status: "error", error: message, retryable: true });
        },
        onSuccess() {
          const meta = upload.options.metadata;
          patch(key, { status: "done", progress: 1, path: meta?.objectName ?? objectName, error: undefined });
          uploads.current.delete(key);
        },
      });

      uploads.current.set(key, { upload, file });

      // Jei šis failas jau buvo pradėtas kelti – tęsiame nuo ten, kur sustojo.
      const previous = await upload.findPreviousUploads();
      const resumable = previous.find((p) => p.metadata?.bucketName === bucket && p.metadata?.objectName?.startsWith(`${folder}/`));
      if (resumable) {
        upload.options.metadata = resumable.metadata;
        upload.resumeFromPreviousUpload(resumable);
      }
      patch(key, { status: "uploading", error: undefined });
      upload.start();
    },
    [bucket, folder, patch],
  );

  const addFiles = useCallback(
    (list: FileList | File[]) => {
      const files = Array.from(list);
      const problems: string[] = [];
      const accepted: { item: UploadItem; file: File; mime: string }[] = [];
      let room = maxFiles - items.length;

      for (const file of files) {
        const t = describeFileType(file.name);
        if (!t || (audioOnly && t.kind !== "audio")) {
          problems.push(`„${file.name}“ – nepalaikomas formatas.`);
          continue;
        }
        if (file.size > maxBytes) {
          problems.push(`„${file.name}“ – per didelis failas (${formatFileSize(file.size)}). Didžiausias leidžiamas dydis – ${formatFileSize(maxBytes)}.`);
          continue;
        }
        if (file.size === 0) {
          problems.push(`„${file.name}“ – failas tuščias.`);
          continue;
        }
        if (room <= 0) {
          problems.push(`Galima pridėti ne daugiau kaip ${maxFiles} failų.`);
          break;
        }
        room--;
        accepted.push({
          file,
          mime: t.mime,
          item: { key: crypto.randomUUID(), name: file.name, size: file.size, type: t.mime, progress: 0, status: "queued" },
        });
      }

      setRejections(problems);
      if (accepted.length) {
        setItems((all) => [...all, ...accepted.map((a) => a.item)]);
        accepted.forEach((a) => void startUpload(a.item.key, a.file, a.mime));
      }
    },
    [audioOnly, items.length, maxBytes, maxFiles, startUpload],
  );

  const remove = (key: string) => {
    const entry = uploads.current.get(key);
    const item = items.find((i) => i.key === key);
    if (entry) {
      void entry.upload.abort(true);
      uploads.current.delete(key);
    }
    if (item?.status === "done" && item.path) void discardUpload(bucket, item.path);
    setItems((all) => all.filter((i) => i.key !== key));
  };

  const retry = (key: string) => {
    const entry = uploads.current.get(key);
    if (entry) {
      patch(key, { status: "uploading", error: undefined, retryable: false });
      entry.upload.start();
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    setItems((all) => {
      const next = [...all];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "relative rounded-2xl border-2 border-dashed text-center transition-colors",
          compact ? "px-4 py-5" : "px-5 py-8 sm:py-10",
          dragOver ? "border-accent bg-accent-soft" : "border-border-strong bg-surface-2 hover:border-accent/50",
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={audioOnly ? ".mp3,.wav,.m4a,.aac,.flac,.ogg,.opus" : ACCEPT_ATTRIBUTE}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className={cn("mx-auto flex items-center justify-center rounded-2xl bg-surface text-accent shadow-sm ring-1 ring-border", compact ? "mb-2 size-10" : "mb-4 size-12")}>
          <UploadCloud className={compact ? "size-5" : "size-6"} aria-hidden />
        </div>
        <p className="text-[0.95rem] font-semibold text-ink">
          <label htmlFor={inputId} className="cursor-pointer text-accent underline-offset-4 hover:underline">
            {label}
          </label>
          <span className="hidden font-normal text-muted sm:inline"> arba nutempkite juos čia</span>
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted">
          {hint ?? (audioOnly ? "MP3, WAV, M4A, AAC, FLAC, OGG" : SUPPORTED_FORMATS_TEXT)} · iki {formatFileSize(maxBytes)} vienam failui
        </p>
      </div>

      {rejections.length ? (
        <div role="alert" className="rounded-xl border border-[#f5cbd1] bg-danger-soft px-4 py-3 text-sm text-[#8f1b2a]">
          <ul className="space-y-1">
            {rejections.map((r) => (
              <li key={r} className="flex gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {r}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {items.length ? (
        <ul className="space-y-2" aria-label="Pasirinkti failai">
          {items.map((item, index) => (
            <li
              key={item.key}
              draggable={reorderable}
              onDragStart={(e) => {
                setDragIndex(index);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (reorderable && dragIndex !== null) e.preventDefault();
              }}
              onDrop={(e) => {
                if (!reorderable || dragIndex === null) return;
                e.preventDefault();
                e.stopPropagation();
                move(dragIndex, index);
                setDragIndex(null);
              }}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-surface px-3 py-2.5 shadow-xs",
                item.status === "error" || item.status === "interrupted" ? "border-[#f5cbd1]" : "border-border",
              )}
            >
              {reorderable ? (
                <span className="flex items-center gap-1.5">
                  <GripVertical className="hidden size-4 cursor-grab text-subtle sm:block" aria-hidden />
                  <span className="flex size-6 items-center justify-center rounded-md bg-surface-3 text-xs font-semibold text-ink-2" aria-label={`Eilės numeris ${index + 1}`}>
                    {index + 1}
                  </span>
                </span>
              ) : null}
              <FileIcon mime={item.type} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink" title={item.name}>
                  {item.name}
                </p>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                  <span>{formatFileSize(item.size)}</span>
                  {item.status === "uploading" || item.status === "queued" ? <span aria-live="polite">· Įkeliama {Math.round(item.progress * 100)}%</span> : null}
                  {item.status === "done" ? (
                    <span className="inline-flex items-center gap-1 text-success">
                      <CheckCircle2 className="size-3.5" aria-hidden /> Įkelta
                    </span>
                  ) : null}
                  {item.status === "error" ? <span className="text-danger">· {item.error}</span> : null}
                  {item.status === "interrupted" ? <span className="text-danger">· Įkėlimas nutrūko – pasirinkite failą dar kartą</span> : null}
                </div>
                {item.status === "uploading" || item.status === "queued" ? (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(item.progress * 100)} aria-label={`Įkeliama: ${item.name}`}>
                    <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${Math.max(3, item.progress * 100)}%` }} />
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center">
                {reorderable && items.length > 1 ? (
                  <>
                    <IconButton label={`Perkelti aukštyn: ${item.name}`} onClick={() => move(index, index - 1)} disabled={index === 0}>
                      <ArrowUp className="size-4" />
                    </IconButton>
                    <IconButton label={`Perkelti žemyn: ${item.name}`} onClick={() => move(index, index + 1)} disabled={index === items.length - 1}>
                      <ArrowDown className="size-4" />
                    </IconButton>
                  </>
                ) : null}
                {item.status === "error" && item.retryable ? (
                  <IconButton label={`Bandyti dar kartą: ${item.name}`} onClick={() => retry(item.key)}>
                    <RotateCw className="size-4" />
                  </IconButton>
                ) : null}
                <IconButton label={`Pašalinti: ${item.name}`} onClick={() => remove(item.key)}>
                  <X className="size-4" />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {reorderable && items.length > 1 ? <p className="text-xs text-muted">Failų eiliškumą galite keisti rodyklėmis arba nutempdami failą į reikiamą vietą.</p> : null}
    </div>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-ink disabled:opacity-30">
      {children}
    </button>
  );
}

/** Ar visi failai sėkmingai įkelti (naudojama pateikimo mygtukui blokuoti). */
export function uploadsSettled(items: UploadItem[]) {
  return items.every((i) => i.status === "done" || i.status === "error" || i.status === "interrupted");
}

export function completedUploads(items: UploadItem[]) {
  return items.filter((i): i is UploadItem & { path: string } => i.status === "done" && Boolean(i.path)).map((i) => ({ path: i.path, name: i.name, size: i.size, type: i.type }));
}

import { Download, Eye } from "lucide-react";
import { FileIcon } from "./file-icon";
import { AudioPlayer } from "./audio-player";
import { fileExtension, fileKindFromMime, isPlayableAudio } from "@/lib/files";
import { formatDateTime, formatFileSize } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";

/** Failo eilutė su atsisiuntimu ir (garso failams) perklausa. */
export function FileRow({
  kind,
  file,
  meta,
  showPlayer = true,
}: {
  kind: "request" | "deliverable";
  file: { id: string; file_name: string; file_type: string; file_size: number; created_at: string; description?: string | null };
  meta?: React.ReactNode;
  showPlayer?: boolean;
}) {
  const base = `/api/files/${kind}/${file.id}`;
  const ext = fileExtension(file.file_name).toUpperCase();
  const viewable = fileKindFromMime(file.file_type) === "image" || file.file_type === "application/pdf";
  const playable = showPlayer && isPlayableAudio(file.file_type);
  return (
    <div className="rounded-xl border border-border bg-surface p-3 shadow-xs">
      <div className="flex items-center gap-3">
        <FileIcon mime={file.file_type} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink" title={file.file_name}>
            {file.file_name}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {ext ? `${ext} · ` : ""}
            {formatFileSize(file.file_size)} · {formatDateTime(file.created_at)}
            {meta ? <> · {meta}</> : null}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {viewable ? (
            <a href={base} target="_blank" rel="noopener noreferrer" className={buttonClasses("ghost", "icon")} aria-label={`Peržiūrėti: ${file.file_name}`} title="Peržiūrėti">
              <Eye className="size-[18px]" aria-hidden />
            </a>
          ) : null}
          <a href={`${base}?download=1`} className={buttonClasses("secondary", "sm")} aria-label={`Atsisiųsti: ${file.file_name}`}>
            <Download className="size-4" aria-hidden />
            <span className="hidden sm:inline">Atsisiųsti</span>
          </a>
        </div>
      </div>
      {file.description ? <p className="mt-2.5 rounded-lg bg-surface-2 px-3 py-2 text-sm whitespace-pre-line text-ink-2">{file.description}</p> : null}
      {playable ? <AudioPlayer src={base} title={file.file_name} className="mt-2.5" /> : null}
    </div>
  );
}

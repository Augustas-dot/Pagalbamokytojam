import { File, FileArchive, FileAudio, FileImage, FileText, FileVideo } from "lucide-react";
import { fileKindFromMime } from "@/lib/files";
import { cn } from "@/lib/cn";

const styles = {
  audio: { icon: FileAudio, cls: "bg-accent-soft text-accent" },
  video: { icon: FileVideo, cls: "bg-violet-soft text-violet" },
  image: { icon: FileImage, cls: "bg-success-soft text-success" },
  document: { icon: FileText, cls: "bg-info-soft text-info" },
  archive: { icon: FileArchive, cls: "bg-warning-soft text-warning" },
  other: { icon: File, cls: "bg-surface-3 text-muted" },
} as const;

export function FileIcon({ mime, className }: { mime: string; className?: string }) {
  const s = styles[fileKindFromMime(mime)];
  const Icon = s.icon;
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", s.cls, className)} aria-hidden>
      <Icon className="size-5" />
    </span>
  );
}

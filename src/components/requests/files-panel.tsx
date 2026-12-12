import { ExternalLink, FolderOpen, Link2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { FileRow } from "@/components/files/file-row";
import { formatDateTime } from "@/lib/format";
import type { RequestFile, RequestLink } from "@/lib/types";

export function FilesPanel({
  originalFiles,
  additionalFiles,
  links,
  action,
  audience,
}: {
  originalFiles: RequestFile[];
  additionalFiles: RequestFile[];
  links: RequestLink[];
  action?: React.ReactNode;
  audience: "teacher" | "admin";
}) {
  const empty = !originalFiles.length && !additionalFiles.length && !links.length;
  return (
    <Card>
      <CardHeader title="Failai ir nuorodos" description={audience === "admin" ? "Mokytojo pateikta medžiaga." : "Jūsų pateikta medžiaga."} action={action} />
      <CardBody className="space-y-6">
        {empty ? (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-border-strong px-4 py-5 text-sm text-muted">
            <FolderOpen className="size-5 shrink-0" aria-hidden />
            Failų ir nuorodų nepridėta.
          </div>
        ) : null}
        {originalFiles.length ? (
          <div>
            <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-subtle uppercase">Pradiniai failai ({originalFiles.length})</h3>
            <ol className="space-y-2">
              {originalFiles.map((f, i) => (
                <li key={f.id}>
                  <FileRow kind="request" file={f} meta={originalFiles.length > 1 ? `Nr. ${i + 1}` : undefined} />
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        {additionalFiles.length ? (
          <div>
            <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-subtle uppercase">Papildomi failai ({additionalFiles.length})</h3>
            <ul className="space-y-2">
              {additionalFiles.map((f) => (
                <li key={f.id}>
                  <FileRow kind="request" file={f} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {links.length ? (
          <div>
            <h3 className="mb-2.5 text-xs font-semibold tracking-wide text-subtle uppercase">Nuorodos ({links.length})</h3>
            <ul className="space-y-2">
              {links.map((l) => (
                <li key={l.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-xs">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-3 text-ink-2" aria-hidden>
                    <Link2 className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {l.label ? <p className="truncate text-sm font-medium text-ink">{l.label}</p> : null}
                    <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 text-sm text-accent hover:underline">
                      <span className="truncate">{l.url}</span>
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                    </a>
                    <p className="text-xs text-muted">{formatDateTime(l.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
            {audience === "admin" ? <p className="mt-2 text-xs text-muted">Jei nuoroda reikalauja prisijungimo ar turinys nepasiekiamas – paprašykite mokytojo įkelti failą tiesiogiai.</p> : null}
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

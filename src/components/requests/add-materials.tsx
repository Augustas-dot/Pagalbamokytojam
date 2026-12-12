"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea, describedBy } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { FileUploader, completedUploads, uploadsSettled, type UploadItem } from "@/components/files/file-uploader";
import { addRequestFiles, addRequestLink } from "@/server/actions/requests";

/** Papildomų failų ir nuorodų pridėjimas prie esamos užklausos. */
export function AddMaterials({ requestId, userId, maxBytes }: { requestId: string; userId: string; maxBytes: number }) {
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<"files" | "link" | null>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);

  const close = () => {
    setMode(null);
    setError(null);
  };

  const saveFiles = async () => {
    const files = completedUploads(items);
    if (!files.length) return setError("Pirmiausia įkelkite failus.");
    setBusy(true);
    const res = await addRequestFiles(requestId, files, note);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast.show({ tone: "success", title: res.message ?? "Failai pridėti" });
    setItems([]);
    setNote("");
    setUploaderKey((k) => k + 1);
    close();
    router.refresh();
  };

  const saveLink = async () => {
    setBusy(true);
    const res = await addRequestLink(requestId, { url, label });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast.show({ tone: "success", title: "Nuoroda pridėta" });
    setUrl("");
    setLabel("");
    close();
    router.refresh();
  };

  const settled = uploadsSettled(items);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => setMode("files")}>
          <Paperclip className="size-4" aria-hidden />
          Pridėti failų
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setMode("link")}>
          <Link2 className="size-4" aria-hidden />
          Pridėti nuorodą
        </Button>
      </div>

      <Dialog
        open={mode === "files"}
        onClose={close}
        title="Pridėti failų"
        description="Failai bus pridėti prie užklausos, o administratorius gaus pranešimą."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Atšaukti
            </Button>
            <Button onClick={saveFiles} loading={busy} disabled={!settled || completedUploads(items).length === 0}>
              {settled ? "Pridėti prie užklausos" : "Keliami failai…"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <p className="text-sm font-medium text-danger" role="alert">{error}</p> : null}
          <FileUploader key={uploaderKey} bucket="request-files" folder={userId} maxBytes={maxBytes} onChange={setItems} compact />
          <Field id="files_note" label="Komentaras" optional>
            <Textarea id="files_note" rows={2} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={mode === "link"}
        onClose={close}
        title="Pridėti nuorodą"
        description="Pvz., „Google Drive“ ar „OneDrive“ failo nuoroda."
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Atšaukti
            </Button>
            <Button onClick={saveLink} loading={busy} disabled={!url.trim()}>
              Pridėti nuorodą
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field id="add_link_url" label="Nuoroda" required error={error ?? undefined}>
            <Input id="add_link_url" type="url" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} {...describedBy("add_link_url", error ?? undefined)} />
          </Field>
          <Field id="add_link_label" label="Aprašymas" optional>
            <Input id="add_link_label" value={label} maxLength={200} onChange={(e) => setLabel(e.target.value)} />
          </Field>
        </div>
      </Dialog>
    </>
  );
}

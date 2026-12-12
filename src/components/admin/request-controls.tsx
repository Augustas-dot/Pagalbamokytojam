"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock, PackagePlus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Switch } from "@/components/ui/choice-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { FileUploader, completedUploads, uploadsSettled, type UploadItem } from "@/components/files/file-uploader";
import { STATUS_META, STATUS_ORDER, PRIORITY_META, statusLabel } from "@/lib/status";
import { formatDateTime } from "@/lib/format";
import type { RequestPriority, RequestStatus } from "@/lib/types";
import {
  addInternalNote,
  deleteDeliverable,
  deleteInternalNote,
  deleteRequest,
  registerDeliverables,
  updateRequestMeta,
  updateRequestStatus,
} from "@/server/actions/admin";

/** Būsenos keitimas su nebūtina žinute mokytojui. */
export function StatusControl({ requestId, status }: { requestId: string; status: RequestStatus }) {
  const router = useRouter();
  const toast = useToast();
  const [next, setNext] = useState<RequestStatus>(status);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const changed = next !== status;

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateRequestStatus(requestId, next, message);
          if (!res.ok) return toast.show({ tone: "error", title: res.error });
          toast.show({ tone: "success", title: `Būsena: ${statusLabel(next, "admin")}`, description: message ? "Žinutė išsiųsta mokytojui." : undefined });
          setMessage("");
          router.refresh();
        });
      }}
    >
      <Field label="Būsena" id="status-select">
        <Select id="status-select" value={next} onChange={(e) => setNext(e.target.value as RequestStatus)}>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s, "admin")}
            </option>
          ))}
        </Select>
      </Field>
      {changed ? (
        <>
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
            Mokytojas matys: <strong className="text-ink-2">{STATUS_META[next].label}</strong> – {STATUS_META[next].description}
          </p>
          <Field label="Žinutė mokytojui (nebūtina)" id="status-message" hint="Bus išsiųsta kaip žinutė užklausos pokalbyje.">
            <Textarea id="status-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={5000} />
          </Field>
        </>
      ) : null}
      <Button type="submit" className="w-full" disabled={!changed} loading={pending}>
        Pakeisti būseną
      </Button>
    </form>
  );
}

/** Prioritetas ir terminas. */
export function MetaControl({ requestId, priority, dueDate, isEvent }: { requestId: string; priority: RequestPriority; dueDate: string | null; isEvent: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [p, setP] = useState(priority);
  const [due, setDue] = useState(dueDate ?? "");
  const [pending, start] = useTransition();
  const changed = p !== priority || due !== (dueDate ?? "");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateRequestMeta(requestId, { priority: p, due_date: due });
          if (!res.ok) return toast.show({ tone: "error", title: res.error });
          toast.show({ tone: "success", title: "Išsaugota" });
          router.refresh();
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prioritetas" id="meta-priority">
          <Select id="meta-priority" value={p} onChange={(e) => setP(e.target.value as RequestPriority)}>
            {(Object.keys(PRIORITY_META) as RequestPriority[]).map((k) => (
              <option key={k} value={k}>
                {PRIORITY_META[k].label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={isEvent ? "Renginio data" : "Terminas"} id="meta-due">
          <Input id="meta-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </div>
      <Button type="submit" variant="secondary" className="w-full" disabled={!changed} loading={pending}>
        <Save className="size-4" aria-hidden />
        Išsaugoti
      </Button>
    </form>
  );
}

/** Vidinės pastabos – matomos tik administratoriams. */
export function InternalNotes({ requestId, notes }: { requestId: string; notes: { id: string; note: string; created_at: string; authorName: string }[] }) {
  const router = useRouter();
  const toast = useToast();
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      {notes.length === 0 ? (
        <p className="text-sm text-muted">Pastabų dar nėra.</p>
      ) : (
        <ul className="space-y-2.5">
          {notes.map((n) => (
            <li key={n.id} className="group rounded-xl border border-[#f4dfb8] bg-warning-soft/60 px-3.5 py-3">
              <p className="text-sm whitespace-pre-wrap text-ink">{n.note}</p>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted">
                <span>
                  {n.authorName} · {formatDateTime(n.created_at)}
                </span>
                <button
                  type="button"
                  className="rounded-md p-1 text-subtle hover:bg-white hover:text-danger"
                  aria-label="Ištrinti pastabą"
                  onClick={() =>
                    start(async () => {
                      const res = await deleteInternalNote(n.id);
                      if (!res.ok) return toast.show({ tone: "error", title: res.error });
                      router.refresh();
                    })
                  }
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await addInternalNote(requestId, text);
            if (!res.ok) return toast.show({ tone: "error", title: res.error });
            setText("");
            router.refresh();
          });
        }}
      >
        <label htmlFor="internal-note" className="sr-only">
          Nauja vidinė pastaba
        </label>
        <Textarea id="internal-note" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Pastaba sau ar kitiems administratoriams…" maxLength={5000} />
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs text-muted">
            <Lock className="size-3" aria-hidden /> Mokytojas nemato
          </span>
          <Button type="submit" size="sm" variant="secondary" disabled={!text.trim()} loading={pending}>
            Pridėti pastabą
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Rezultatų (galutinių failų) įkėlimas – sukuria naują versiją, senų netrina. */
export function DeliverableUploader({ requestId, nextVersion, maxBytes }: { requestId: string; nextVersion: number; maxBytes: number }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [version, setVersion] = useState(nextVersion);
  const [isFinal, setIsFinal] = useState(false);
  const [setReady, setSetReady] = useState(true);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(0);

  const settled = uploadsSettled(items);
  const files = completedUploads(items);

  const save = async () => {
    if (!files.length) return setError("Pirmiausia įkelkite bent vieną failą.");
    setBusy(true);
    setError(null);
    const res = await registerDeliverables(requestId, { files, version_number: version, is_final: isFinal, description, set_ready: setReady });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast.show({ tone: "success", title: res.message ?? "Rezultatai įkelti" });
    setItems([]);
    setDescription("");
    setIsFinal(false);
    setKey((k) => k + 1);
    setOpen(false);
    router.refresh();
  };

  return (
    <>
      <Button
        onClick={() => {
          setVersion(nextVersion);
          setOpen(true);
        }}
        className="w-full sm:w-auto"
      >
        <PackagePlus className="size-4" aria-hidden />
        Įkelti rezultatą
      </Button>
      <Dialog
        open={open}
        onClose={() => (busy ? null : setOpen(false))}
        title="Įkelti rezultatą"
        description="Failai išsaugomi kaip nauja versija. Ankstesnės versijos neištrinamos."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              Atšaukti
            </Button>
            <Button onClick={save} loading={busy} disabled={!settled || files.length === 0}>
              {settled ? "Išsaugoti ir pranešti" : "Laukiama įkėlimo…"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <FileUploader key={key} bucket="deliverables" folder={requestId} maxBytes={maxBytes} onChange={setItems} label="Rezultato failai" hint="Garso, vaizdo, dokumentų ar archyvų failai." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Versija" id="deliv-version" hint={`Bus rodoma kaip V${version}${isFinal ? " (Final)" : ""}`}>
              <Input id="deliv-version" type="number" min={1} max={99} value={version} onChange={(e) => setVersion(Math.max(1, Math.min(99, Number(e.target.value) || 1)))} />
            </Field>
            <div className="space-y-3 pt-1">
              <Switch id="deliv-final" checked={isFinal} onChange={setIsFinal} label="Galutinė versija (Final)" />
              <Switch id="deliv-ready" checked={setReady} onChange={setSetReady} label="Pažymėti „Paruošta peržiūrai“" description="Mokytojas gaus pranešimą." />
            </div>
          </div>
          <Field label="Aprašymas mokytojui (nebūtina)" id="deliv-desc">
            <Textarea id="deliv-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="Pvz., kas pakeista šioje versijoje." />
          </Field>
          {error ? (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}

export function DeleteDeliverableButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted hover:bg-danger-soft hover:text-danger">
        <Trash2 className="size-3.5" aria-hidden /> Ištrinti failą
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Ištrinti rezultato failą?"
        description={`„${name}“ bus negrįžtamai pašalintas iš saugyklos. Mokytojas jo nebematys.`}
        confirmLabel="Ištrinti"
        tone="danger"
        loading={pending}
        onConfirm={() =>
          start(async () => {
            const res = await deleteDeliverable(id);
            if (!res.ok) return toast.show({ tone: "error", title: res.error });
            toast.show({ tone: "success", title: res.message ?? "Ištrinta" });
            setOpen(false);
            router.refresh();
          })
        }
      />
    </>
  );
}

export function DeleteRequestButton({ requestId, number }: { requestId: string; number: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="ghost" size="sm" className="w-full text-danger hover:bg-danger-soft" onClick={() => setOpen(true)}>
        <Trash2 className="size-4" aria-hidden />
        Ištrinti užklausą
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Ištrinti užklausą visam laikui?"
        description="Bus ištrinti visi užklausos duomenys: žinutės, failai, rezultatai ir istorija. Veiksmo atšaukti negalima."
        confirmLabel="Ištrinti visam laikui"
        tone="danger"
        loading={pending}
        onConfirm={() => {
          if (confirmText.trim() !== number) return toast.show({ tone: "error", title: `Įveskite užklausos numerį ${number}` });
          start(async () => {
            const res = await deleteRequest(requestId);
            if (!res.ok) return toast.show({ tone: "error", title: res.error });
            toast.show({ tone: "success", title: res.message ?? "Ištrinta" });
            router.replace("/admin/requests");
          });
        }}
      >
        <Field label={`Patvirtinimui įveskite numerį ${number}`} id="confirm-delete">
          <Input id="confirm-delete" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
        </Field>
      </ConfirmDialog>
    </>
  );
}

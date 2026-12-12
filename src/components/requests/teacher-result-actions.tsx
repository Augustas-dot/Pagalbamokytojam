"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, PencilLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select, Textarea, describedBy } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { acceptRequest, requestChanges } from "@/server/actions/requests";

/** Mokytojo veiksmai su rezultatu: patvirtinti arba paprašyti pakeitimų. */
export function TeacherResultActions({
  requestId,
  canAccept,
  versions,
}: {
  requestId: string;
  canAccept: boolean;
  versions: { id: string; label: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState<"accept" | "changes" | null>(null);
  const [comment, setComment] = useState("");
  const [version, setVersion] = useState(versions[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOpen(null);
    setError(null);
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    const res = open === "accept" ? await acceptRequest(requestId, comment) : await requestChanges(requestId, comment, version || null);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast.show({ tone: "success", title: res.message ?? "Išsaugota" });
    setComment("");
    close();
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-2 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-ink-2">{canAccept ? "Ar rezultatas tinka?" : "Reikia pataisymų?"}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" onClick={() => setOpen("changes")}>
          <PencilLine className="size-4" aria-hidden />
          Prašyti pakeitimų
        </Button>
        {canAccept ? (
          <Button onClick={() => setOpen("accept")}>
            <CheckCircle2 className="size-4" aria-hidden />
            Darbas atliktas ir tinkamas
          </Button>
        ) : null}
      </div>

      <Dialog
        open={open !== null}
        onClose={close}
        title={open === "accept" ? "Patvirtinti rezultatą" : "Prašyti pakeitimų"}
        description={open === "accept" ? "Užklausa bus pažymėta kaip atlikta. Rezultatus galėsite atsisiųsti ir vėliau." : "Aprašykite, ką reikėtų pakoreguoti. Ankstesnės versijos nebus ištrintos."}
        footer={
          <>
            <Button variant="secondary" onClick={close} disabled={busy}>
              Atšaukti
            </Button>
            <Button onClick={run} loading={busy}>
              {open === "accept" ? "Patvirtinti" : "Siųsti prašymą"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {open === "changes" && versions.length > 1 ? (
            <Field id="change_version" label="Kuriai versijai?">
              <Select id="change_version" value={version} onChange={(e) => setVersion(e.target.value)}>
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field id="change_comment" label={open === "accept" ? "Komentaras" : "Ką reikėtų pakeisti?"} required={open === "changes"} optional={open === "accept"} error={error ?? undefined}>
            <Textarea
              id="change_comment"
              rows={4}
              value={comment}
              maxLength={5000}
              placeholder={open === "changes" ? "Pvz., „Vokalas vis dar per garsus antrame priedainyje.“" : "Pvz., „Ačiū, viskas puikiai!“"}
              onChange={(e) => setComment(e.target.value)}
              {...describedBy("change_comment", error ?? undefined)}
            />
          </Field>
        </div>
      </Dialog>
    </div>
  );
}

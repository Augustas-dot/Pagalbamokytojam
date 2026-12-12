"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { cancelRequest } from "@/server/actions/requests";

export function CancelRequestButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <Button variant="ghost" size="sm" className="w-full justify-start text-danger hover:bg-danger-soft hover:text-danger" onClick={() => setOpen(true)}>
        <XCircle className="size-4" aria-hidden />
        Atšaukti užklausą
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Atšaukti užklausą?"
        description="Užklausa nebebus vykdoma. Šio veiksmo atšaukti negalėsite."
        confirmLabel="Taip, atšaukti"
        tone="danger"
        loading={busy}
        onConfirm={async () => {
          setBusy(true);
          const res = await cancelRequest(requestId, reason);
          setBusy(false);
          if (!res.ok) return setError(res.error);
          setOpen(false);
          toast.show({ tone: "success", title: "Užklausa atšaukta" });
          router.refresh();
        }}
      >
        <Field id="cancel_reason" label="Priežastis" optional error={error ?? undefined}>
          <Textarea id="cancel_reason" rows={3} value={reason} maxLength={2000} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </ConfirmDialog>
    </>
  );
}

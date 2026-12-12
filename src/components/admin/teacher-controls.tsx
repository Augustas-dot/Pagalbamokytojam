"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Mail, ShieldCheck, ShieldOff, Trash2, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input } from "@/components/ui/field";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";
import { deleteTeacherAccount, inviteTeacher, revokeInvitation, setAccountStatus } from "@/server/actions/admin";

export function InviteTeacherButton({ emailEnabled }: { emailEnabled: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ link: string; emailed: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const reset = () => {
    setName("");
    setEmail("");
    setErrors({});
    setError(null);
    setResult(null);
    setCopied(false);
  };

  return (
    <>
      <Button
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        <UserPlus className="size-4" aria-hidden />
        Pakviesti mokytoją
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={result ? "Pakvietimas sukurtas" : "Pakviesti mokytoją"}
        description={result ? undefined : "Mokytojas gaus asmeninę nuorodą, galiojančią 14 dienų, ir pats susikurs slaptažodį."}
        footer={
          result ? (
            <Button onClick={() => setOpen(false)}>Baigti</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setOpen(false)}>
                Atšaukti
              </Button>
              <Button type="submit" form="invite-form" loading={pending}>
                Sukurti pakvietimą
              </Button>
            </>
          )
        }
      >
        {result ? (
          <div className="space-y-4">
            {result.emailed ? (
              <Alert tone="success" title="Laiškas išsiųstas">
                Pakvietimas išsiųstas adresu {email}. Nuorodą galite perduoti ir patys.
              </Alert>
            ) : (
              <Alert tone="info" title="Perduokite nuorodą mokytojui">
                {emailEnabled ? "Laiško išsiųsti nepavyko." : "El. pašto siuntimas nesukonfigūruotas."} Nukopijuokite nuorodą ir perduokite ją saugiu kanalu. Nuoroda rodoma tik dabar.
              </Alert>
            )}
            <div className="flex gap-2">
              <Input readOnly value={result.link} aria-label="Pakvietimo nuoroda" onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
              <Button
                variant="secondary"
                onClick={async () => {
                  await navigator.clipboard.writeText(result.link);
                  setCopied(true);
                }}
              >
                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                {copied ? "Nukopijuota" : "Kopijuoti"}
              </Button>
            </div>
          </div>
        ) : (
          <form
            id="invite-form"
            className="space-y-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const res = await inviteTeacher({ full_name: name, email });
                if (!res.ok) {
                  setError(res.error);
                  setErrors(res.fieldErrors ?? {});
                  return;
                }
                setResult(res.data);
                router.refresh();
              });
            }}
          >
            {error ? <Alert tone="danger">{error}</Alert> : null}
            <Field label="Vardas ir pavardė" id="invite-name" error={errors.full_name} required>
              <Input id="invite-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={120} required />
            </Field>
            <Field label="El. pašto adresas" id="invite-email" error={errors.email} required>
              <Input id="invite-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" required />
            </Field>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <Mail className="size-3.5" aria-hidden />
              {emailEnabled ? "Pakvietimas bus išsiųstas el. paštu." : "El. paštas nesukonfigūruotas – nuorodą perduosite patys."}
            </p>
          </form>
        )}
      </Dialog>
    </>
  );
}

export function RevokeInvitationButton({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      aria-label={`Atšaukti pakvietimą ${email}`}
      onClick={() =>
        start(async () => {
          const res = await revokeInvitation(id);
          if (!res.ok) return toast.show({ tone: "error", title: res.error });
          toast.show({ tone: "success", title: res.message ?? "Atšaukta" });
          router.refresh();
        })
      }
    >
      <X className="size-4" aria-hidden />
      Atšaukti
    </Button>
  );
}

export function AccountStatusActions({ userId, status, name }: { userId: string; status: "active" | "pending" | "suspended"; name: string }) {
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  const run = (next: "active" | "suspended") =>
    start(async () => {
      const res = await setAccountStatus(userId, next);
      if (!res.ok) return toast.show({ tone: "error", title: res.error });
      toast.show({ tone: "success", title: res.message ?? "Išsaugota" });
      setConfirm(false);
      router.refresh();
    });

  if (status === "active") {
    return (
      <>
        <Button variant="secondary" onClick={() => setConfirm(true)}>
          <ShieldOff className="size-4" aria-hidden />
          Sustabdyti prieigą
        </Button>
        <ConfirmDialog
          open={confirm}
          onClose={() => setConfirm(false)}
          title="Sustabdyti prieigą?"
          description={`${name} nebegalės prisijungti prie platformos. Užklausos ir failai išliks. Prieigą galėsite bet kada atkurti.`}
          confirmLabel="Sustabdyti"
          tone="danger"
          loading={pending}
          onConfirm={() => run("suspended")}
        />
      </>
    );
  }
  return (
    <Button onClick={() => run("active")} loading={pending}>
      <ShieldCheck className="size-4" aria-hidden />
      {status === "pending" ? "Patvirtinti paskyrą" : "Atkurti prieigą"}
    </Button>
  );
}

export function DeleteTeacherButton({ userId, name, email }: { userId: string; name: string; email: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <>
      <Button
        variant="ghost"
        className="text-danger hover:text-danger"
        onClick={() => {
          setTyped("");
          setError(null);
          setOpen(true);
        }}
      >
        <Trash2 className="size-4" aria-hidden />
        Ištrinti paskyrą ir duomenis
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Ištrinti paskyrą visam laikui?"
        description={`Bus negrįžtamai ištrinta ${name} paskyra, visos užklausos, žinutės, pranešimai ir visi failai (taip pat rezultatai). Naudokite, kai mokytojas paprašo ištrinti duomenis arba nebedirba mokykloje.`}
        confirmLabel="Ištrinti visam laikui"
        tone="danger"
        loading={pending}
        onConfirm={() =>
          start(async () => {
            const res = await deleteTeacherAccount(userId, typed);
            if (!res.ok) return setError(res.error);
            toast.show({ tone: "success", title: res.message ?? "Ištrinta" });
            setOpen(false);
            router.push("/admin/teachers");
            router.refresh();
          })
        }
      >
        <div className="space-y-3">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label={`Patvirtinimui įveskite el. pašto adresą: ${email}`} id="delete-confirm-email">
            <Input id="delete-confirm-email" type="email" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      </ConfirmDialog>
    </>
  );
}

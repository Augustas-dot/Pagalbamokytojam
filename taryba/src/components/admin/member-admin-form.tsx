"use client";

import { useActionState, useState } from "react";
import { Check, X } from "lucide-react";
import { updateMember } from "@/server/admin";
import { ROLE_LABEL, ROLE_ORDER, STATUS_LABEL } from "@/lib/roles";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { Field, Select } from "@/components/ui/field";
import type { AccountStatus, Role } from "@/lib/types";

type Props = {
  id: string;
  role: Role;
  committee: number | null;
  status: AccountStatus;
  committees: { id: number; name: string }[];
  /** „approve“ – patvirtinimo kortelė (Patvirtinti / Atmesti); „edit“ – pilnas redagavimas. */
  mode: "approve" | "restore" | "edit";
};

/**
 * Nario patvirtinimas ir teisių keitimas. Galutinį patikrinimą atlieka DB
 * funkcija admin_update_member (tik administratorius, negalima pašalinti
 * paskutinio administratoriaus ar pažeminti savęs).
 */
export function MemberAdminForm({ id, role, committee, status, committees, mode }: Props) {
  const [state, action] = useActionState(updateMember, null);
  const [selectedRole, setRole] = useState<Role>(role);
  const prefix = `m-${id.slice(0, 8)}`;
  const needsCommittee = selectedRole === "committee_coordinator";

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <div className={mode !== "edit" ? "grid gap-3 sm:grid-cols-2" : "grid gap-4 sm:grid-cols-3"}>
        <Field id={`${prefix}-committee`} label="Komitetas" hint={needsCommittee ? "Koordinatoriui privalomas" : undefined}>
          <Select id={`${prefix}-committee`} name="committee" defaultValue={committee ? String(committee) : ""} required={needsCommittee}>
            <option value="">Be komiteto</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={`${prefix}-role`} label="Vaidmuo">
          <Select id={`${prefix}-role`} name="role" value={selectedRole} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLE_ORDER.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
        </Field>
        {mode === "edit" ? (
          <Field id={`${prefix}-status`} label="Būsena">
            <Select id={`${prefix}-status`} name="status" defaultValue={status}>
              {((status === "pending" ? ["pending", "active", "rejected"] : ["active", "inactive", "rejected"]) as AccountStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {mode !== "edit" ? (
          <>
            {mode === "approve" ? (
              <SubmitButton name="status" value="rejected" variant="secondary">
                <X className="size-4" aria-hidden />
                Atmesti
              </SubmitButton>
            ) : null}
            <SubmitButton name="status" value="active">
              <Check className="size-4" aria-hidden />
              {mode === "restore" ? "Patvirtinti narį" : "Patvirtinti"}
            </SubmitButton>
          </>
        ) : (
          <SubmitButton pendingText="Saugoma…">Išsaugoti pakeitimus</SubmitButton>
        )}
      </div>
    </form>
  );
}

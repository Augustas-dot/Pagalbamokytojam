"use client";

import { useActionState } from "react";
import { updateSettings } from "@/server/admin";
import { Checkbox, Field, Input, describedBy } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

export function SettingsForm({ defaults }: { defaults: { registration_open: boolean; allowed_email_domain: string; school_year_start: string; attendance_goal: number } }) {
  const [state, action] = useActionState(updateSettings, null);
  const err = (k: string) => state?.fieldErrors?.[k]?.[0];
  return (
    <form action={action} className="space-y-6">
      <FormMessage state={state} />
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-ink">Registracija</h3>
        <Checkbox
          name="registration_open"
          defaultChecked={defaults.registration_open}
          label={
            <>
              <span className="font-medium text-ink">Registracija atidaryta</span>
              <span className="block text-[13px] text-muted">Išjungus nauji naudotojai negalės užsiregistruoti (tai užtikrinama duomenų bazėje).</span>
            </>
          }
        />
        <Field id="allowed_email_domain" label="Leidžiamas el. pašto domenas" error={err("allowed_email_domain")} hint="Pvz. rasos.lt – tada registruotis galės tik su gimnazijos el. paštu. Palikite tuščią, jei apribojimo nereikia.">
          <Input id="allowed_email_domain" name="allowed_email_domain" defaultValue={defaults.allowed_email_domain} placeholder="rasos.lt" maxLength={100} className="max-w-xs" {...describedBy("allowed_email_domain", err("allowed_email_domain"))} />
        </Field>
      </section>
      <section className="space-y-4 border-t border-border pt-5">
        <h3 className="text-sm font-semibold text-ink">Lankomumas</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="school_year_start" label="Mokslo metų pradžia" error={err("school_year_start")} hint="Nuo šios datos skaičiuojama statistika pagal nutylėjimą">
            <Input id="school_year_start" name="school_year_start" type="date" defaultValue={defaults.school_year_start} {...describedBy("school_year_start", err("school_year_start"))} />
          </Field>
          <Field id="attendance_goal" label="Lankomumo tikslas, %" error={err("attendance_goal")} hint="Rodomas diagramose kaip tikslo linija">
            <Input id="attendance_goal" name="attendance_goal" type="number" min={1} max={100} defaultValue={defaults.attendance_goal} {...describedBy("attendance_goal", err("attendance_goal"))} />
          </Field>
        </div>
      </section>
      <div className="flex justify-end border-t border-border pt-5">
        <SubmitButton pendingText="Saugoma…">Išsaugoti nustatymus</SubmitButton>
      </div>
    </form>
  );
}

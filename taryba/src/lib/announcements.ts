import type { Profile } from "@/lib/types";
import { PRIORITY_LABEL, can } from "@/lib/roles";

export function priorityOptions(profile: Profile) {
  const list = [
    { value: "normal", label: PRIORITY_LABEL.normal, hint: "Įprasta informacija" },
    { value: "important", label: PRIORITY_LABEL.important, hint: "Išskiriama ir rodoma skydelyje" },
  ];
  if (can.postCritical(profile)) list.push({ value: "critical", label: PRIORITY_LABEL.critical, hint: "Svarbus administracijos pranešimas – rodomas visų pirma" });
  return list;
}

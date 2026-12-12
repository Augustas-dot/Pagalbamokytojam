/** Veiksmų istorijos žymės. */
export const ACTION_LABEL: Record<string, string> = {
  "member.registered": "Nauja registracija",
  "member.approved": "Narys patvirtintas",
  "member.rejected": "Registracija atmesta",
  "member.deactivated": "Narys deaktyvuotas",
  "member.reactivated": "Narys aktyvuotas",
  "member.updated": "Nario teisės pakeistos",
  "event.created": "Sukurtas susirinkimas",
  "event.updated": "Atnaujintas susirinkimas",
  "event.deleted": "Ištrintas susirinkimas",
  "attendance.saved": "Pažymėtas lankomumas",
  "announcement.created": "Paskelbtas pranešimas",
  "announcement.updated": "Atnaujintas pranešimas",
  "announcement.deleted": "Ištrintas pranešimas",
  "committee.updated": "Atnaujintas komitetas",
  "settings.updated": "Pakeisti nustatymai",
};

export const ENTITY_LABEL: Record<string, string> = {
  profile: "Nariai",
  event: "Susirinkimai ir lankomumas",
  announcement: "Pranešimai",
  committee: "Komitetai",
  settings: "Nustatymai",
};

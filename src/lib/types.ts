import type { Database } from "@/lib/supabase/database.types";

type PublicSchema = Database["public"];

export type Row<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];

export type Profile = Row<"profiles">;
export type RequestRow = Row<"requests">;
export type RequestFile = Row<"request_files">;
export type RequestLink = Row<"request_links">;
export type Message = Row<"messages">;
export type InternalNote = Row<"internal_notes">;
export type Deliverable = Row<"deliverables">;
export type NotificationRow = Row<"notifications">;
export type ActivityRow = Row<"request_activity">;
export type AppSettings = Row<"app_settings">;
export type Invitation = Row<"invitations">;

export type UserRole = PublicSchema["Enums"]["user_role"];
export type AccountStatus = PublicSchema["Enums"]["account_status"];
export type RequestStatus = PublicSchema["Enums"]["request_status"];
export type RequestCategory = PublicSchema["Enums"]["request_category"];
export type RequestPriority = PublicSchema["Enums"]["request_priority"];

/** Vieningas serverio veiksmų rezultatas. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

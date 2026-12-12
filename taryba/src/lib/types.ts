import type { Enums, Tables } from "@/lib/supabase/database.types";

export type Profile = Tables<"profiles">;
export type Committee = Tables<"committees">;
export type EventRow = Tables<"events">;
export type AttendanceRow = Tables<"attendance">;
export type Announcement = Tables<"announcements">;
export type ActivityLog = Tables<"activity_logs">;
export type AppSettings = Tables<"app_settings">;

export type Role = Enums<"app_role">;
export type AccountStatus = Enums<"account_status">;
export type AttendanceStatus = Enums<"attendance_status">;
export type EventType = Enums<"event_type">;
export type Priority = Enums<"announcement_priority">;

/** Serverio veiksmų būsena formoms (useActionState). */
export type FormState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
} | null;

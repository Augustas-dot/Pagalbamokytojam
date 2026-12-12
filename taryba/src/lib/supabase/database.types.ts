// Sugeneruota iš Supabase projekto schemos (generate_typescript_types).
// Pakeitus schemą – sugeneruokite iš naujo.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: number
          summary: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: never
          summary?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: never
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          author_id: string | null
          body: string
          committee_id: number | null
          created_at: string
          id: string
          priority: Database["public"]["Enums"]["announcement_priority"]
          published_at: string
          title: string
          updated_at: string
        }
        Insert: {
          author_id?: string | null
          body: string
          committee_id?: number | null
          created_at?: string
          id?: string
          priority?: Database["public"]["Enums"]["announcement_priority"]
          published_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          committee_id?: number | null
          created_at?: string
          id?: string
          priority?: Database["public"]["Enums"]["announcement_priority"]
          published_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_committee_id_fkey"
            columns: ["committee_id"]
            isOneToOne: false
            referencedRelation: "committees"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          allowed_email_domain: string
          attendance_goal: number
          id: number
          registration_open: boolean
          school_year_start: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          allowed_email_domain?: string
          attendance_goal?: number
          id?: number
          registration_open?: boolean
          school_year_start?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          allowed_email_domain?: string
          attendance_goal?: number
          id?: number
          registration_open?: boolean
          school_year_start?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          event_id: string
          marked_at: string
          marked_by: string | null
          note: string
          profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
        }
        Insert: {
          event_id: string
          marked_at?: string
          marked_by?: string | null
          note?: string
          profile_id: string
          status?: Database["public"]["Enums"]["attendance_status"]
        }
        Update: {
          event_id?: string
          marked_at?: string
          marked_by?: string | null
          note?: string
          profile_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
        }
        Relationships: [
          {
            foreignKeyName: "attendance_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_marked_by_fkey"
            columns: ["marked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      committees: {
        Row: {
          color: string
          created_at: string
          description: string
          id: number
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          color?: string
          created_at?: string
          description?: string
          id?: number
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string
          id?: number
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          committee_id: number | null
          created_at: string
          created_by: string | null
          description: string
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          id: string
          location: string
          starts_at: string
          title: string
          track_attendance: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          committee_id?: number | null
          created_at?: string
          created_by?: string | null
          description?: string
          ends_at: string
          event_type?: Database["public"]["Enums"]["event_type"]
          id?: string
          location?: string
          starts_at: string
          title: string
          track_attendance?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          committee_id?: number | null
          created_at?: string
          created_by?: string | null
          description?: string
          ends_at?: string
          event_type?: Database["public"]["Enums"]["event_type"]
          id?: string
          location?: string
          starts_at?: string
          title?: string
          track_attendance?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_committee_id_fkey"
            columns: ["committee_id"]
            isOneToOne: false
            referencedRelation: "committees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          class_name: string
          committee_id: number | null
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          class_name?: string
          committee_id?: number | null
          created_at?: string
          email: string
          first_name: string
          id: string
          last_name: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          class_name?: string
          committee_id?: number | null
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_committee_id_fkey"
            columns: ["committee_id"]
            isOneToOne: false
            referencedRelation: "committees"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_update_member: {
        Args: {
          p_committee: number | null
          p_role: Database["public"]["Enums"]["app_role"]
          p_status: Database["public"]["Enums"]["account_status"]
          p_user: string
        }
        Returns: Database["public"]["Tables"]["profiles"]["Row"]
      }
      attendance_monthly: {
        Args: {
          p_committee?: number
          p_from: string
          p_profile?: string
          p_to: string
        }
        Returns: {
          absent: number
          excused: number
          late: number
          meetings: number
          month: string
          present: number
        }[]
      }
      attendance_summary: {
        Args: {
          p_committee?: number
          p_from: string
          p_profile?: string
          p_to: string
        }
        Returns: {
          absent: number
          class_name: string
          committee_id: number | null
          excused: number
          first_name: string
          last_name: string
          late: number
          meetings: number
          present: number
          profile_id: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      event_attendance_counts: {
        Args: { p_events: string[] }
        Returns: {
          absent: number
          event_id: string
          excused: number
          expected: number
          late: number
          marked: number
          present: number
        }[]
      }
      member_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          committee_id: number | null
          members: number
          status: Database["public"]["Enums"]["account_status"]
        }[]
      }
      registration_settings: {
        Args: Record<PropertyKey, never>
        Returns: { allowed_email_domain: string; registration_open: boolean }[]
      }
      save_attendance: {
        Args: { p_entries: Json; p_event: string }
        Returns: number
      }
    }
    Enums: {
      account_status: "pending" | "active" | "inactive" | "rejected"
      announcement_priority: "normal" | "important" | "critical"
      app_role:
        | "admin"
        | "president"
        | "vice_president"
        | "committee_coordinator"
        | "member"
      attendance_status: "present" | "absent" | "excused" | "late" | "unmarked"
      event_type:
        | "general_meeting"
        | "committee_meeting"
        | "activity"
        | "training"
        | "other"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]

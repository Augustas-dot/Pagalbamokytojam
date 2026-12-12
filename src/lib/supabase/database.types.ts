
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "app_settings": {
                  Row: {
                    "allow_registration": boolean,"file_retention_days": number | null,"id": number,"logo_url": string | null,"max_upload_mb": number,"organization_name": string | null,"platform_name": string,"request_prefix": string,"require_approval": boolean,"support_email": string | null,"tagline": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_registration"?: boolean,"file_retention_days"?: number | null,"id"?: number,"logo_url"?: string | null,"max_upload_mb"?: number,"organization_name"?: string | null,"platform_name"?: string,"request_prefix"?: string,"require_approval"?: boolean,"support_email"?: string | null,"tagline"?: string,"updated_at"?: string
                  }
                  Update: {
                    "allow_registration"?: boolean,"file_retention_days"?: number | null,"id"?: number,"logo_url"?: string | null,"max_upload_mb"?: number,"organization_name"?: string | null,"platform_name"?: string,"request_prefix"?: string,"require_approval"?: boolean,"support_email"?: string | null,"tagline"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"deliverables": {
                  Row: {
                    "created_at": string,"description": string | null,"file_name": string,"file_size": number,"file_type": string,"id": string,"is_final": boolean,"request_id": string,"storage_path": string,"uploaded_by": string | null,"version_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"file_name": string,"file_size"?: number,"file_type"?: string,"id"?: string,"is_final"?: boolean,"request_id": string,"storage_path": string,"uploaded_by"?: string | null,"version_number": number
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"file_name"?: string,"file_size"?: number,"file_type"?: string,"id"?: string,"is_final"?: boolean,"request_id"?: string,"storage_path"?: string,"uploaded_by"?: string | null,"version_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "deliverables_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deliverables_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"internal_notes": {
                  Row: {
                    "admin_id": string | null,"created_at": string,"id": string,"note": string,"request_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id"?: string | null,"created_at"?: string,"id"?: string,"note": string,"request_id": string,"updated_at"?: string
                  }
                  Update: {
                    "admin_id"?: string | null,"created_at"?: string,"id"?: string,"note"?: string,"request_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "internal_notes_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "internal_notes_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_user_id": string | null,"created_at": string,"email": string,"expires_at": string,"full_name": string,"id": string,"invited_by": string | null,"revoked_at": string | null,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_user_id"?: string | null,"created_at"?: string,"email": string,"expires_at": string,"full_name": string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_user_id"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"full_name"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_accepted_user_id_fkey"
      columns: ["accepted_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "created_at": string,"deliverable_id": string | null,"id": string,"kind": string,"message": string,"read_at": string | null,"request_id": string,"sender_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deliverable_id"?: string | null,"id"?: string,"kind"?: string,"message": string,"read_at"?: string | null,"request_id": string,"sender_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"deliverable_id"?: string | null,"id"?: string,"kind"?: string,"message"?: string,"read_at"?: string | null,"request_id"?: string,"sender_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_deliverable_id_fkey"
      columns: ["deliverable_id"]
isOneToOne: false
      referencedRelation: "deliverables"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "content": string,"created_at": string,"emailed_at": string | null,"id": string,"is_read": boolean,"related_request_id": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"created_at"?: string,"emailed_at"?: string | null,"id"?: string,"is_read"?: boolean,"related_request_id"?: string | null,"title": string,"type": string,"user_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"emailed_at"?: string | null,"id"?: string,"is_read"?: boolean,"related_request_id"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_related_request_id_fkey"
      columns: ["related_request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "account_status": Database["public"]['Enums']["account_status"],"created_at": string,"email": string,"email_notifications": boolean,"full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_status"?: Database["public"]['Enums']["account_status"],"created_at"?: string,"email": string,"email_notifications"?: boolean,"full_name": string,"id": string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "account_status"?: Database["public"]['Enums']["account_status"],"created_at"?: string,"email"?: string,"email_notifications"?: boolean,"full_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limit_events": {
                  Row: {
                    "created_at": string,"id": number,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"key": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"request_activity": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": string,"new_value": string | null,"old_value": string | null,"request_id": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"new_value"?: string | null,"old_value"?: string | null,"request_id": string,"visibility"?: string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"new_value"?: string | null,"old_value"?: string | null,"request_id"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_activity_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_activity_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    }
                  ]
                },"request_files": {
                  Row: {
                    "created_at": string,"description": string | null,"file_category": string,"file_name": string,"file_size": number,"file_type": string,"id": string,"message_id": string | null,"request_id": string,"sort_order": number,"storage_path": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"file_category"?: string,"file_name": string,"file_size"?: number,"file_type"?: string,"id"?: string,"message_id"?: string | null,"request_id": string,"sort_order"?: number,"storage_path": string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"file_category"?: string,"file_name"?: string,"file_size"?: number,"file_type"?: string,"id"?: string,"message_id"?: string | null,"request_id"?: string,"sort_order"?: number,"storage_path"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_files_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_files_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_files_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"request_links": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"label": string | null,"request_id": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"label"?: string | null,"request_id": string,"url": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"label"?: string | null,"request_id"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_links_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_links_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    }
                  ]
                },"requests": {
                  Row: {
                    "cancelled_at": string | null,"category": Database["public"]['Enums']["request_category"],"completed_at": string | null,"created_at": string,"description": string,"due_date": string | null,"event_date": string | null,"event_end_time": string | null,"event_location": string | null,"event_reminder_sent_at": string | null,"event_start_time": string | null,"form_data": NonNullable<Json>,"id": string,"priority": Database["public"]['Enums']["request_priority"],"request_number": string,"status": Database["public"]['Enums']["request_status"],"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"category": Database["public"]['Enums']["request_category"],"completed_at"?: string | null,"created_at"?: string,"description"?: string,"due_date"?: string | null,"event_date"?: string | null,"event_end_time"?: string | null,"event_location"?: string | null,"event_reminder_sent_at"?: string | null,"event_start_time"?: string | null,"form_data"?: NonNullable<Json>,"id"?: string,"priority"?: Database["public"]['Enums']["request_priority"],"request_number"?: string,"status"?: Database["public"]['Enums']["request_status"],"title": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "cancelled_at"?: string | null,"category"?: Database["public"]['Enums']["request_category"],"completed_at"?: string | null,"created_at"?: string,"description"?: string,"due_date"?: string | null,"event_date"?: string | null,"event_end_time"?: string | null,"event_location"?: string | null,"event_reminder_sent_at"?: string | null,"event_start_time"?: string | null,"form_data"?: NonNullable<Json>,"id"?: string,"priority"?: Database["public"]['Enums']["request_priority"],"request_number"?: string,"status"?: Database["public"]['Enums']["request_status"],"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_set_account_status":
{ Args: { "p_status": Database["public"]['Enums']["account_status"],"p_user_id": string }; Returns: undefined
                           },
"can_access_request":
{ Args: { "p_request_id": string }; Returns: boolean
                           },
"check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"is_active_member":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"log_activity":
{ Args: { "p_action": string,"p_new": string,"p_old": string,"p_request_id": string,"p_visibility"?: string }; Returns: undefined
                           },
"mark_request_messages_read":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"notify_admins":
{ Args: { "p_content": string,"p_request_id": string,"p_title": string,"p_type": string }; Returns: undefined
                           },
"notify_user":
{ Args: { "p_content": string,"p_request_id": string,"p_title": string,"p_type": string,"p_user_id": string }; Returns: undefined
                           },
"orphan_storage_objects":
{ Args: { "p_older_than_hours"?: number }; Returns: {
              "bucket_id": string,"name": string
            }[]
                           },
"send_event_reminders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"status_label":
{ Args: { "p_status": Database["public"]['Enums']["request_status"] }; Returns: string
                           },
"storage_object_meta":
{ Args: { "p_bucket": string,"p_path": string }; Returns: {
              "mimetype": string,"owner_id": string,"size": number
            }[]
                           },
"teacher_accept_request":
{ Args: { "p_comment"?: string,"p_request_id": string }; Returns: undefined
                           },
"teacher_cancel_request":
{ Args: { "p_reason"?: string,"p_request_id": string }; Returns: undefined
                           },
"teacher_request_changes":
{ Args: { "p_comment": string,"p_deliverable_id"?: string,"p_request_id": string }; Returns: undefined
                           },
"vilnius_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           }
          }
          Enums: {
            "account_status": "active"|"pending"|"suspended","request_category": "music"|"event"|"computer"|"software"|"documents"|"other","request_priority": "low"|"normal"|"high"|"urgent","request_status": "new"|"reviewing"|"needs_info"|"approved"|"in_progress"|"awaiting_teacher"|"ready_for_review"|"completed"|"cancelled","user_role": "teacher"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "account_status": ["active", "pending", "suspended"],"request_category": ["music", "event", "computer", "software", "documents", "other"],"request_priority": ["low", "normal", "high", "urgent"],"request_status": ["new", "reviewing", "needs_info", "approved", "in_progress", "awaiting_teacher", "ready_for_review", "completed", "cancelled"],"user_role": ["teacher", "admin"]
          }
        }
} as const

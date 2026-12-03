export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_state: {
        Row: {
          state: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          state?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          state?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      data_requests: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["data_request_kind"]
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["data_request_kind"]
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["data_request_kind"]
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      emergency_contacts: {
        Row: {
          alert_by_sms: boolean
          created_at: string
          id: string
          name: string
          phone: string
          position: number
          relationship: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_by_sms?: boolean
          created_at?: string
          id?: string
          name: string
          phone: string
          position?: number
          relationship?: string
          user_id: string
        }
        Update: {
          alert_by_sms?: boolean
          created_at?: string
          id?: string
          name?: string
          phone?: string
          position?: number
          relationship?: string
          user_id?: string
        }
        Relationships: []
      }
      medical_profiles: {
        Row: {
          allergies: string | null
          blood_group: string | null
          conditions: string[]
          current_medicines: string | null
          date_of_birth: string | null
          facility_name: string | null
          genotype: string | null
          previous_births: number | null
          previous_caesarean: boolean | null
          previous_pregnancies: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allergies?: string | null
          blood_group?: string | null
          conditions?: string[]
          current_medicines?: string | null
          date_of_birth?: string | null
          facility_name?: string | null
          genotype?: string | null
          previous_births?: number | null
          previous_caesarean?: boolean | null
          previous_pregnancies?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          allergies?: string | null
          blood_group?: string | null
          conditions?: string[]
          current_medicines?: string | null
          date_of_birth?: string | null
          facility_name?: string | null
          genotype?: string | null
          previous_births?: number | null
          previous_caesarean?: boolean | null
          previous_pregnancies?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      partner_links: {
        Row: {
          accepted_at: string | null
          code: string
          created_at: string
          expires_at: string
          id: string
          mother_id: string
          partner_id: string | null
          relationship: string | null
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          code: string
          created_at?: string
          expires_at?: string
          id?: string
          mother_id: string
          partner_id?: string | null
          relationship?: string | null
          revoked_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          mother_id?: string
          partner_id?: string | null
          relationship?: string | null
          revoked_at?: string | null
        }
        Relationships: []
      }
      pregnancies: {
        Row: {
          baby_nickname: string | null
          created_at: string
          doctor_due_date: string | null
          due_date: string
          entered_on: string
          gestational_weeks_at_entry: number | null
          id: string
          last_period_date: string | null
          outcome_date: string | null
          status: Database["public"]["Enums"]["pregnancy_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          baby_nickname?: string | null
          created_at?: string
          doctor_due_date?: string | null
          due_date: string
          entered_on?: string
          gestational_weeks_at_entry?: number | null
          id?: string
          last_period_date?: string | null
          outcome_date?: string | null
          status?: Database["public"]["Enums"]["pregnancy_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          baby_nickname?: string | null
          created_at?: string
          doctor_due_date?: string | null
          due_date?: string
          entered_on?: string
          gestational_weeks_at_entry?: number | null
          id?: string
          last_period_date?: string | null
          outcome_date?: string | null
          status?: Database["public"]["Enums"]["pregnancy_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          city: string | null
          consent_health_data_at: string | null
          consent_partner_sharing: boolean
          consent_sms: boolean
          consent_terms_at: string | null
          consent_version: string | null
          country: string
          created_at: string
          discreet_mode: boolean
          faith: string | null
          full_name: string
          id: string
          journey: Database["public"]["Enums"]["neema_journey"]
          language: string
          phone: string | null
          region: string | null
          role: Database["public"]["Enums"]["neema_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          consent_health_data_at?: string | null
          consent_partner_sharing?: boolean
          consent_sms?: boolean
          consent_terms_at?: string | null
          consent_version?: string | null
          country?: string
          created_at?: string
          discreet_mode?: boolean
          faith?: string | null
          full_name?: string
          id: string
          journey?: Database["public"]["Enums"]["neema_journey"]
          language?: string
          phone?: string | null
          region?: string | null
          role?: Database["public"]["Enums"]["neema_role"]
          updated_at?: string
        }
        Update: {
          city?: string | null
          consent_health_data_at?: string | null
          consent_partner_sharing?: boolean
          consent_sms?: boolean
          consent_terms_at?: string | null
          consent_version?: string | null
          country?: string
          created_at?: string
          discreet_mode?: boolean
          faith?: string | null
          full_name?: string
          id?: string
          journey?: Database["public"]["Enums"]["neema_journey"]
          language?: string
          phone?: string | null
          region?: string | null
          role?: Database["public"]["Enums"]["neema_role"]
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_partner_invite: {
        Args: Record<PropertyKey, never>
        Returns: {
          code: string
          expires_at: string
        }[]
      }
      end_partner_link: { Args: Record<PropertyKey, never>; Returns: undefined }
      my_partner_link: {
        Args: Record<PropertyKey, never>
        Returns: {
          accepted_at: string
          code: string
          expires_at: string
          partner_first_name: string
          relationship: string
        }[]
      }
      partner_shared_view: {
        Args: Record<PropertyKey, never>
        Returns: {
          baby_nickname: string
          doctor_due_date: string
          due_date: string
          journey: Database["public"]["Enums"]["neema_journey"]
          linked_at: string
          mother_first_name: string
          outcome_date: string
          relationship: string
          sharing: boolean
          status: Database["public"]["Enums"]["pregnancy_status"]
        }[]
      }
      redeem_partner_invite: {
        Args: { p_code: string; p_relationship?: string }
        Returns: undefined
      }
    }
    Enums: {
      data_request_kind: "export" | "delete"
      neema_journey: "ttc" | "preg" | "pp" | "avoid"
      neema_role: "mother" | "partner"
      pregnancy_status: "active" | "born" | "loss" | "ended"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      data_request_kind: ["export", "delete"],
      neema_journey: ["ttc", "preg", "pp", "avoid"],
      neema_role: ["mother", "partner"],
      pregnancy_status: ["active", "born", "loss", "ended"],
    },
  },
} as const

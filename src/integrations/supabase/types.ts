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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          notes: string | null
          org_id: string
          progress: number
          project_id: string
          responsible: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          org_id: string
          progress?: number
          project_id: string
          responsible?: string | null
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          org_id?: string
          progress?: number
          project_id?: string
          responsible?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_project_id_org_id_fkey"
            columns: ["project_id", "org_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      dataset_rows: {
        Row: {
          data: NonNullable<Json>
          dataset_id: string
          id: string
          org_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          dataset_id: string
          id?: string
          org_id: string
          position?: number
        }
        Update: {
          data?: NonNullable<Json>
          dataset_id?: string
          id?: string
          org_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "dataset_rows_dataset_id_org_id_fkey"
            columns: ["dataset_id", "org_id"]
            isOneToOne: false
            referencedRelation: "datasets"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      datasets: {
        Row: {
          columns: NonNullable<Json>
          created_at: string
          file_name: string | null
          file_path: string | null
          id: string
          name: string
          org_id: string
          project_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          columns?: NonNullable<Json>
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          name: string
          org_id: string
          project_id: string
          source?: string
        }
        Update: {
          columns?: NonNullable<Json>
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          id?: string
          name?: string
          org_id?: string
          project_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "datasets_project_id_org_id_fkey"
            columns: ["project_id", "org_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string | null
          id: string
          org_id: string
          project_id: string
          spent_on: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          description?: string | null
          id?: string
          org_id: string
          project_id: string
          spent_on?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          org_id?: string
          project_id?: string
          spent_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_project_id_org_id_fkey"
            columns: ["project_id", "org_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      indicator_readings: {
        Row: {
          created_at: string
          id: string
          indicator_id: string
          note: string | null
          org_id: string
          recorded_on: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          indicator_id: string
          note?: string | null
          org_id: string
          recorded_on?: string
          value: number
        }
        Update: {
          created_at?: string
          id?: string
          indicator_id?: string
          note?: string | null
          org_id?: string
          recorded_on?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "indicator_readings_indicator_id_org_id_fkey"
            columns: ["indicator_id", "org_id"]
            isOneToOne: false
            referencedRelation: "indicators"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      indicators: {
        Row: {
          aggregation: string
          baseline: number
          created_at: string
          dataset_column: string | null
          dataset_id: string | null
          id: string
          name: string
          org_id: string
          project_id: string
          source: string
          target: number
          unit: string
        }
        ComputedFields: never
        Insert: {
          aggregation?: string
          baseline?: number
          created_at?: string
          dataset_column?: string | null
          dataset_id?: string | null
          id?: string
          name: string
          org_id: string
          project_id: string
          source?: string
          target: number
          unit?: string
        }
        Update: {
          aggregation?: string
          baseline?: number
          created_at?: string
          dataset_column?: string | null
          dataset_id?: string | null
          id?: string
          name?: string
          org_id?: string
          project_id?: string
          source?: string
          target?: number
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "indicators_dataset_id_org_id_fkey"
            columns: ["dataset_id", "org_id"]
            isOneToOne: false
            referencedRelation: "datasets"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "indicators_project_id_org_id_fkey"
            columns: ["project_id", "org_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      organization_invites: {
        Row: {
          created_at: string
          email: string
          id: string
          org_id: string
          org_name: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          org_id: string
          org_name?: string
          role?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          org_id?: string
          org_name?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invites_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          org_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          org_id: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          brand_color: string | null
          country: string | null
          created_at: string
          id: string
          logo_path: string | null
          name: string
          org_type: string
          plan: string
          report_footer: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          brand_color?: string | null
          country?: string | null
          created_at?: string
          id?: string
          logo_path?: string | null
          name: string
          org_type?: string
          plan?: string
          report_footer?: string | null
          website?: string | null
        }
        Update: {
          brand_color?: string | null
          country?: string | null
          created_at?: string
          id?: string
          logo_path?: string | null
          name?: string
          org_type?: string
          plan?: string
          report_footer?: string | null
          website?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          current_org_id: string | null
          email: string | null
          full_name: string | null
          id: string
          job_title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_org_id?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          job_title?: string | null
        }
        Update: {
          created_at?: string
          current_org_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          job_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_current_org_id_fkey"
            columns: ["current_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          budget: number
          challenges: string
          code: string | null
          created_at: string
          currency: string
          description: string
          donor: string | null
          end_date: string
          id: string
          is_sample: boolean
          location: string | null
          name: string
          objectives: string[]
          org_id: string
          sector: string | null
          start_date: string
          status: string
        }
        ComputedFields: never
        Insert: {
          budget?: number
          challenges?: string
          code?: string | null
          created_at?: string
          currency?: string
          description?: string
          donor?: string | null
          end_date: string
          id?: string
          is_sample?: boolean
          location?: string | null
          name: string
          objectives?: string[]
          org_id: string
          sector?: string | null
          start_date: string
          status?: string
        }
        Update: {
          budget?: number
          challenges?: string
          code?: string | null
          created_at?: string
          currency?: string
          description?: string
          donor?: string | null
          end_date?: string
          id?: string
          is_sample?: boolean
          location?: string | null
          name?: string
          objectives?: string[]
          org_id?: string
          sector?: string | null
          start_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      report_events: {
        Row: {
          created_at: string
          id: string
          org_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          org_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          org_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_events_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_demo: boolean
          org_id: string
          project_id: string
          report_type: string
          sections: NonNullable<Json>
          stats: NonNullable<Json>
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          org_id: string
          project_id: string
          report_type: string
          sections?: NonNullable<Json>
          stats?: NonNullable<Json>
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          org_id?: string
          project_id?: string
          report_type?: string
          sections?: NonNullable<Json>
          stats?: NonNullable<Json>
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_project_id_org_id_fkey"
            columns: ["project_id", "org_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      support_requests: {
        Row: {
          created_at: string
          id: string
          message: string
          org_id: string
          priority: string
          status: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          org_id: string
          priority?: string
          status?: string
          subject: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          org_id?: string
          priority?: string
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { _invite: string }; Returns: string }
      dataset_group: {
        Args: {
          _agg: string
          _by_label: boolean
          _dataset: string
          _group: string
          _value: string
        }
        Returns: Json
      }
      dataset_profile: { Args: { _project: string }; Returns: Json }
      plan_limit: { Args: { _plan: string; _what: string }; Returns: number }
      portfolio: { Args: { _org: string; _project?: string }; Returns: Json }
      reload_sample_data: { Args: { _org: string }; Returns: undefined }
      report_usage: { Args: { _org: string }; Returns: number }
      reserve_report: {
        Args: { _customised: boolean; _org: string; _type: string }
        Returns: string
      }
      safe_num: { Args: { _v: string }; Returns: number }
      seed_sample_data: { Args: { _org: string }; Returns: undefined }
      switch_test_plan: {
        Args: { _org: string; _plan: string }
        Returns: undefined
      }
      user_admin_org_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      user_org_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      user_owner_org_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

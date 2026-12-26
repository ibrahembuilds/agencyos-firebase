export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      client_activity: {
        Row: {
          activity_type: string;
          client_id: string | null;
          created_at: string;
          created_by: string | null;
          description: string;
          id: string;
          project_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_type: string;
          client_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          description: string;
          id?: string;
          project_id?: string | null;
          user_id?: string;
        };
        Update: {
          activity_type?: string;
          client_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          id?: string;
          project_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "client_activity_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "client_activity_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      clients: {
        Row: {
          company: string;
          created_at: string;
          email: string;
          id: string;
          name: string;
          notes: string | null;
          phone: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          company?: string;
          created_at?: string;
          email: string;
          id?: string;
          name: string;
          notes?: string | null;
          phone?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          company?: string;
          created_at?: string;
          email?: string;
          id?: string;
          name?: string;
          notes?: string | null;
          phone?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      comments: {
        Row: {
          author_id: string | null;
          body: string;
          created_at: string;
          id: string;
          project_id: string | null;
          task_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          project_id?: string | null;
          task_id?: string | null;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          project_id?: string | null;
          task_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "comments_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          created_at: string;
          description: string | null;
          event_date: string;
          event_type: string;
          id: string;
          project_id: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          event_date: string;
          event_type?: string;
          id?: string;
          project_id?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          event_date?: string;
          event_type?: string;
          id?: string;
          project_id?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "events_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      forms: {
        Row: {
          created_at: string;
          description: string | null;
          fields: NonNullable<Json>;
          id: string;
          is_active: boolean;
          settings: NonNullable<Json>;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          fields?: NonNullable<Json>;
          id?: string;
          is_active?: boolean;
          settings?: NonNullable<Json>;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          fields?: NonNullable<Json>;
          id?: string;
          is_active?: boolean;
          settings?: NonNullable<Json>;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      installation_settings: {
        Row: {
          created_at: string;
          id: boolean;
          owner_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: boolean;
          owner_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: boolean;
          owner_id?: string | null;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          role: string;
          token_hash: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          role: string;
          token_hash: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          role?: string;
          token_hash?: string;
        };
        Relationships: [];
      };
      invoices: {
        Row: {
          amount: number;
          client_id: string | null;
          created_at: string;
          due_date: string | null;
          id: string;
          invoice_number: string;
          paid_date: string | null;
          project_id: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: number;
          client_id?: string | null;
          created_at?: string;
          due_date?: string | null;
          id?: string;
          invoice_number: string;
          paid_date?: string | null;
          project_id?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          amount?: number;
          client_id?: string | null;
          created_at?: string;
          due_date?: string | null;
          id?: string;
          invoice_number?: string;
          paid_date?: string | null;
          project_id?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      lead_services: {
        Row: {
          created_at: string;
          id: string;
          lead_id: string;
          service_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          lead_id: string;
          service_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          lead_id?: string;
          service_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lead_services_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lead_services_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          attachment_path: string | null;
          budget_max: number | null;
          budget_min: number | null;
          company: string | null;
          created_at: string;
          custom_data: NonNullable<Json>;
          deadline: string | null;
          email: string;
          id: string;
          message: string | null;
          name: string;
          phone: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attachment_path?: string | null;
          budget_max?: number | null;
          budget_min?: number | null;
          company?: string | null;
          created_at?: string;
          custom_data?: NonNullable<Json>;
          deadline?: string | null;
          email: string;
          id?: string;
          message?: string | null;
          name: string;
          phone?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          attachment_path?: string | null;
          budget_max?: number | null;
          budget_min?: number | null;
          company?: string | null;
          created_at?: string;
          custom_data?: NonNullable<Json>;
          deadline?: string | null;
          email?: string;
          id?: string;
          message?: string | null;
          name?: string;
          phone?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      members: {
        Row: {
          created_at: string;
          email: string;
          name: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          name?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          name?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          link: string | null;
          message: string;
          read: boolean;
          title: string;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message: string;
          read?: boolean;
          title: string;
          type?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message?: string;
          read?: boolean;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      portfolio_views: {
        Row: {
          id: string;
          project_id: string;
          timestamp: string;
          user_id: string;
          viewer_user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          project_id: string;
          timestamp?: string;
          user_id: string;
          viewer_user_agent?: string | null;
        };
        Update: {
          id?: string;
          project_id?: string;
          timestamp?: string;
          user_id?: string;
          viewer_user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "portfolio_views_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          company_address: string | null;
          company_description: string | null;
          company_email: string | null;
          company_name: string | null;
          company_phone: string | null;
          company_website: string | null;
          created_at: string;
          currency: string;
          email: string | null;
          full_name: string | null;
          id: string;
          lead_form_config: NonNullable<Json>;
          logo_url: string | null;
          portfolio_cta_text: string | null;
          portfolio_headline: string | null;
          portfolio_subheadline: string | null;
          primary_color: string | null;
          secondary_color: string | null;
          social_links: NonNullable<Json>;
          terms_and_conditions: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          company_address?: string | null;
          company_description?: string | null;
          company_email?: string | null;
          company_name?: string | null;
          company_phone?: string | null;
          company_website?: string | null;
          created_at?: string;
          currency?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
          lead_form_config?: NonNullable<Json>;
          logo_url?: string | null;
          portfolio_cta_text?: string | null;
          portfolio_headline?: string | null;
          portfolio_subheadline?: string | null;
          primary_color?: string | null;
          secondary_color?: string | null;
          social_links?: NonNullable<Json>;
          terms_and_conditions?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          company_address?: string | null;
          company_description?: string | null;
          company_email?: string | null;
          company_name?: string | null;
          company_phone?: string | null;
          company_website?: string | null;
          created_at?: string;
          currency?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          lead_form_config?: NonNullable<Json>;
          logo_url?: string | null;
          portfolio_cta_text?: string | null;
          portfolio_headline?: string | null;
          portfolio_subheadline?: string | null;
          primary_color?: string | null;
          secondary_color?: string | null;
          social_links?: NonNullable<Json>;
          terms_and_conditions?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_images: {
        Row: {
          caption: string | null;
          created_at: string;
          display_order: number;
          id: string;
          image_url: string;
          project_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          image_url: string;
          project_id: string;
          user_id?: string;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          image_url?: string;
          project_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_images_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: {
          budget: number | null;
          client_id: string | null;
          created_at: string;
          description: string | null;
          due_date: string | null;
          id: string;
          is_public: boolean;
          name: string;
          portfolio_description: string | null;
          progress: number;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          budget?: number | null;
          client_id?: string | null;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          is_public?: boolean;
          name: string;
          portfolio_description?: string | null;
          progress?: number;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          budget?: number | null;
          client_id?: string | null;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          is_public?: boolean;
          name?: string;
          portfolio_description?: string | null;
          progress?: number;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      proposals: {
        Row: {
          client_id: string | null;
          created_at: string;
          id: string;
          introduction: string | null;
          lead_id: string | null;
          line_items: NonNullable<Json>;
          payment_link: string | null;
          primary_color: string | null;
          recipient_email: string;
          secondary_color: string | null;
          status: string;
          title: string;
          total: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          client_id?: string | null;
          created_at?: string;
          id?: string;
          introduction?: string | null;
          lead_id?: string | null;
          line_items?: NonNullable<Json>;
          payment_link?: string | null;
          primary_color?: string | null;
          recipient_email: string;
          secondary_color?: string | null;
          status?: string;
          title: string;
          total?: number;
          user_id?: string;
        };
        Update: {
          client_id?: string | null;
          created_at?: string;
          id?: string;
          introduction?: string | null;
          lead_id?: string | null;
          line_items?: NonNullable<Json>;
          payment_link?: string | null;
          primary_color?: string | null;
          recipient_email?: string;
          secondary_color?: string | null;
          status?: string;
          title?: string;
          total?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "proposals_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "proposals_lead_id_fkey";
            columns: ["lead_id"];
            isOneToOne: false;
            referencedRelation: "leads";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          id: string;
          is_active: boolean;
          name: string;
          price_from: number | null;
          price_to: number | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name: string;
          price_from?: number | null;
          price_to?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          price_from?: number | null;
          price_to?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          assigned_to: string | null;
          completed: boolean;
          created_at: string;
          description: string | null;
          due_date: string | null;
          id: string;
          priority: string;
          project_id: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_to?: string | null;
          completed?: boolean;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          priority?: string;
          project_id?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          assigned_to?: string | null;
          completed?: boolean;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          priority?: string;
          project_id?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "members";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "tasks_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      templates: {
        Row: {
          content: string;
          created_at: string;
          id: string;
          title: string;
          type: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content?: string;
          created_at?: string;
          id?: string;
          title: string;
          type: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: string;
          title?: string;
          type?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: undefined };
      convert_lead_to_client: { Args: { p_lead_id: string }; Returns: string };
      create_invitation: { Args: { p_email: string; p_role: string }; Returns: string };
      get_invitation: {
        Args: { p_token: string };
        Returns: {
          agency: string;
          email: string;
        }[];
      };
      get_public_agency: {
        Args: Record<PropertyKey, never>;
        Returns: {
          currency: string;
          description: string;
          form_layout: string;
          logo_url: string;
          name: string;
          portfolio_cta_text: string;
          portfolio_headline: string;
          portfolio_subheadline: string;
          primary_color: string;
          social_links: Json;
          website: string;
        }[];
      };
      get_public_form: {
        Args: { p_form_id: string };
        Returns: {
          description: string;
          fields: Json;
          id: string;
          submit_text: string;
          success_message: string;
          title: string;
        }[];
      };
      get_public_portfolio: {
        Args: Record<PropertyKey, never>;
        Returns: {
          client_company: string;
          description: string;
          id: string;
          images: Json;
          name: string;
          status: string;
        }[];
      };
      get_public_services: {
        Args: Record<PropertyKey, never>;
        Returns: {
          description: string;
          id: string;
          name: string;
          price_from: number;
          price_to: number;
        }[];
      };
      hash_invite_token: { Args: { p_token: string }; Returns: string };
      installation_owner_id: { Args: Record<PropertyKey, never>; Returns: string };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_installation_claimed: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_installation_owner: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_member: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_name: { Args: Record<PropertyKey, never>; Returns: string };
      set_my_name: { Args: { p_name: string }; Returns: undefined };
      submit_lead: {
        Args: {
          p_attachment_path?: string;
          p_budget_max?: number;
          p_budget_min?: number;
          p_company?: string;
          p_custom_data?: Json;
          p_deadline?: string;
          p_email: string;
          p_message?: string;
          p_name: string;
          p_phone?: string;
          p_service_ids?: string[];
        };
        Returns: undefined;
      };
      track_portfolio_view: { Args: { p_project_id: string }; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;

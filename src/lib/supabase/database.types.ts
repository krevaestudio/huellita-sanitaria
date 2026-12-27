// Hand-written to match supabase/migrations (0001_init.sql through 0006_multi_pet.sql) (Supabase `Database` type shape).
// Checked against `supabase gen types typescript --local` (CLI 3.6). Intentional differences:
// create_pet's optional args accept null and try_uuid returns `string | null` (the generator
// types neither as nullable); the generated graphql_public schema, Relationships and Constants
// are omitted because the app does not use them.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      app_settings: {
        Row: {
          bootstrap_claimed_at: string | null;
          id: boolean;
          signup_mode: string;
        };
        Insert: {
          bootstrap_claimed_at?: string | null;
          id?: boolean;
          signup_mode?: string;
        };
        Update: {
          bootstrap_claimed_at?: string | null;
          id?: boolean;
          signup_mode?: string;
        };
        Relationships: [];
      };
      // created_by is left out: clients cannot read it (column grant) and a trigger sets it.
      donations: {
        Row: {
          id: string;
          donor_name: string | null;
          amount: number;
          currency: string;
          donated_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          donor_name?: string | null;
          amount: number;
          currency: string;
          donated_on: string;
          created_at?: string;
        };
        // Column grant: only these four can be updated.
        Update: {
          donor_name?: string | null;
          amount?: number;
          currency?: string;
          donated_on?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          status: string;
          created_by: string | null;
          created_at: string;
          donation_link: string | null;
          storage_limit_bytes: number;
        };
        // No client writes: create_organization, set_organization_status,
        // set_organization_donation_link and set_organization_storage_limit.
        Insert: never;
        Update: never;
        Relationships: [];
      };
      // Read by the team (RLS). No client writes: set_organization_profile,
      // set_organization_profile_published and set_organization_banner.
      organization_profiles: {
        Row: {
          organization_id: string;
          slug: string | null;
          description: string | null;
          whatsapp: string | null;
          instagram: string | null;
          address: string | null;
          banner_path: string | null;
          published: boolean;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      // Admins only (RLS); written through create/revoke/accept_organization_invite.
      organization_invites: {
        Row: {
          id: string;
          organization_id: string;
          token: string;
          role: string;
          created_by: string | null;
          created_at: string;
          expires_at: string;
          accepted_by: string | null;
          accepted_at: string | null;
          revoked_at: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      organization_members: {
        Row: {
          organization_id: string;
          user_id: string;
          role: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      pets: {
        Row: {
          id: string;
          name: string;
          species: string;
          breed: string | null;
          sex: string | null;
          birth_date: string | null;
          weight_kg: number | null;
          notes: string | null;
          created_at: string;
          organization_id: string | null;
          shelter_status: string | null;
          intake_date: string | null;
          microchip: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          species: string;
          breed?: string | null;
          sex?: string | null;
          birth_date?: string | null;
          weight_kg?: number | null;
          notes?: string | null;
          created_at?: string;
          organization_id?: string | null;
          shelter_status?: string | null;
          intake_date?: string | null;
          microchip?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          species?: string;
          breed?: string | null;
          sex?: string | null;
          birth_date?: string | null;
          weight_kg?: number | null;
          notes?: string | null;
          created_at?: string;
          organization_id?: string | null;
          shelter_status?: string | null;
          intake_date?: string | null;
          microchip?: string | null;
        };
        Relationships: [];
      };
      pet_members: {
        Row: {
          pet_id: string;
          user_id: string;
          display_name: string | null;
          created_at: string;
          role: "owner" | "caregiver";
        };
        Insert: {
          pet_id: string;
          user_id: string;
          display_name?: string | null;
          created_at?: string;
          role?: "owner" | "caregiver";
        };
        Update: {
          pet_id?: string;
          user_id?: string;
          display_name?: string | null;
          created_at?: string;
          role?: "owner" | "caregiver";
        };
        Relationships: [
          {
            foreignKeyName: "pet_members_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
        ];
      };
      // Written by accept_adoption; the animal's owner may delete it (ends the organization's access).
      adoptions: {
        Row: {
          pet_id: string;
          organization_id: string;
          organization_name: string;
          intake_date: string | null;
          adopted_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "adoptions_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: true;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
        ];
      };
      // Written through set_pet_listing and set_pet_photo; only for an organization's animal.
      pet_listings: {
        Row: {
          pet_id: string;
          description: string | null;
          photo_path: string | null;
          published_at: string | null;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "pet_listings_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: true;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
        ];
      };
      pet_invites: {
        Row: {
          id: string;
          pet_id: string;
          token: string;
          created_by: string | null;
          created_at: string;
          expires_at: string;
          accepted_by: string | null;
          accepted_at: string | null;
          revoked_at: string | null;
          adoption: boolean;
        };
        Insert: {
          id?: string;
          pet_id: string;
          token?: string;
          created_by?: string | null;
          created_at?: string;
          expires_at?: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          revoked_at?: string | null;
          adoption?: boolean;
        };
        Update: {
          id?: string;
          pet_id?: string;
          token?: string;
          created_by?: string | null;
          created_at?: string;
          expires_at?: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          revoked_at?: string | null;
          adoption?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "pet_invites_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          id: string;
          pet_id: string;
          kind: Database["public"]["Enums"]["document_kind"];
          title: string;
          document_date: string | null;
          issuer: string | null;
          storage_path: string;
          mime_type: string | null;
          extracted_text: string | null;
          notes: string | null;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          kind?: Database["public"]["Enums"]["document_kind"];
          title: string;
          document_date?: string | null;
          issuer?: string | null;
          storage_path: string;
          mime_type?: string | null;
          extracted_text?: string | null;
          notes?: string | null;
          uploaded_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          pet_id?: string;
          kind?: Database["public"]["Enums"]["document_kind"];
          title?: string;
          document_date?: string | null;
          issuer?: string | null;
          storage_path?: string;
          mime_type?: string | null;
          extracted_text?: string | null;
          notes?: string | null;
          uploaded_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "documents_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
        ];
      };
      diagnoses: {
        Row: {
          id: string;
          pet_id: string;
          name: string;
          code: string | null;
          status: Database["public"]["Enums"]["diagnosis_status"];
          diagnosed_on: string | null;
          notes: string | null;
          source_document_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          name: string;
          code?: string | null;
          status?: Database["public"]["Enums"]["diagnosis_status"];
          diagnosed_on?: string | null;
          notes?: string | null;
          source_document_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          pet_id?: string;
          name?: string;
          code?: string | null;
          status?: Database["public"]["Enums"]["diagnosis_status"];
          diagnosed_on?: string | null;
          notes?: string | null;
          source_document_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "diagnoses_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "diagnoses_source_document_id_fkey";
            columns: ["source_document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      medications: {
        Row: {
          id: string;
          pet_id: string;
          name: string;
          purpose: string | null;
          active_ingredient: string | null;
          strength: string | null;
          status: Database["public"]["Enums"]["medication_status"];
          prescriber: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          name: string;
          purpose?: string | null;
          active_ingredient?: string | null;
          strength?: string | null;
          status?: Database["public"]["Enums"]["medication_status"];
          prescriber?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          pet_id?: string;
          name?: string;
          purpose?: string | null;
          active_ingredient?: string | null;
          strength?: string | null;
          status?: Database["public"]["Enums"]["medication_status"];
          prescriber?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "medications_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
        ];
      };
      medication_regimens: {
        Row: {
          id: string;
          medication_id: string;
          dose: string;
          frequency_hours: number | null;
          starts_on: string;
          ends_on: string | null;
          instructions: string | null;
          source_document_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          medication_id: string;
          dose: string;
          frequency_hours?: number | null;
          starts_on: string;
          ends_on?: string | null;
          instructions?: string | null;
          source_document_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          medication_id?: string;
          dose?: string;
          frequency_hours?: number | null;
          starts_on?: string;
          ends_on?: string | null;
          instructions?: string | null;
          source_document_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "medication_regimens_medication_id_fkey";
            columns: ["medication_id"];
            isOneToOne: false;
            referencedRelation: "medications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medication_regimens_source_document_id_fkey";
            columns: ["source_document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      study_orders: {
        Row: {
          id: string;
          pet_id: string;
          title: string;
          studies: string[];
          requested_on: string | null;
          valid_from: string | null;
          requested_by: string | null;
          instructions: string | null;
          status: Database["public"]["Enums"]["study_order_status"];
          request_document_id: string | null;
          result_document_id: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          title: string;
          studies?: string[];
          requested_on?: string | null;
          valid_from?: string | null;
          requested_by?: string | null;
          instructions?: string | null;
          status?: Database["public"]["Enums"]["study_order_status"];
          request_document_id?: string | null;
          result_document_id?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          pet_id?: string;
          title?: string;
          studies?: string[];
          requested_on?: string | null;
          valid_from?: string | null;
          requested_by?: string | null;
          instructions?: string | null;
          status?: Database["public"]["Enums"]["study_order_status"];
          request_document_id?: string | null;
          result_document_id?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_orders_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_orders_request_document_id_fkey";
            columns: ["request_document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_orders_result_document_id_fkey";
            columns: ["result_document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      lab_results: {
        Row: {
          id: string;
          pet_id: string;
          document_id: string | null;
          sampled_on: string;
          panel: string | null;
          analyte: string;
          analyte_code: string | null;
          value_numeric: number | null;
          value_text: string | null;
          unit: string | null;
          ref_low: number | null;
          ref_high: number | null;
          ref_text: string | null;
          flag: Database["public"]["Enums"]["result_flag"] | null;
          method: string | null;
          lab: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          document_id?: string | null;
          sampled_on: string;
          panel?: string | null;
          analyte: string;
          analyte_code?: string | null;
          value_numeric?: number | null;
          value_text?: string | null;
          unit?: string | null;
          ref_low?: number | null;
          ref_high?: number | null;
          ref_text?: string | null;
          flag?: Database["public"]["Enums"]["result_flag"] | null;
          method?: string | null;
          lab?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          pet_id?: string;
          document_id?: string | null;
          sampled_on?: string;
          panel?: string | null;
          analyte?: string;
          analyte_code?: string | null;
          value_numeric?: number | null;
          value_text?: string | null;
          unit?: string | null;
          ref_low?: number | null;
          ref_high?: number | null;
          ref_text?: string | null;
          flag?: Database["public"]["Enums"]["result_flag"] | null;
          method?: string | null;
          lab?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lab_results_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lab_results_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_analyses: {
        Row: {
          id: string;
          pet_id: string;
          document_id: string | null;
          provider: Database["public"]["Enums"]["ai_provider"];
          model: string | null;
          mode: Database["public"]["Enums"]["ai_mode"];
          prompt: string | null;
          response: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          document_id?: string | null;
          provider: Database["public"]["Enums"]["ai_provider"];
          model?: string | null;
          mode?: Database["public"]["Enums"]["ai_mode"];
          prompt?: string | null;
          response: string;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          pet_id?: string;
          document_id?: string | null;
          provider?: Database["public"]["Enums"]["ai_provider"];
          model?: string | null;
          mode?: Database["public"]["Enums"]["ai_mode"];
          prompt?: string | null;
          response?: string;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_analyses_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ai_analyses_document_id_fkey";
            columns: ["document_id"];
            isOneToOne: false;
            referencedRelation: "documents";
            referencedColumns: ["id"];
          },
        ];
      };
      // 0011_activity_log.sql: written by triggers only; owners can read, nobody can write.
      activity_log: {
        Row: {
          id: number;
          pet_id: string;
          actor_id: string | null;
          actor_name: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          entity_label: string | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          pet_id: string;
          actor_id?: string | null;
          actor_name?: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          entity_label?: string | null;
          created_at?: string;
        };
        Update: {
          id?: never;
          pet_id?: string;
          actor_id?: string | null;
          actor_name?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string;
          entity_label?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_log_pet_id_fkey";
            columns: ["pet_id"];
            isOneToOne: false;
            referencedRelation: "pets";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_pet_invite: {
        Args: { p_token: string };
        Returns: string;
      };
      create_pet: {
        Args: {
          p_name: string;
          p_species: string;
          p_breed?: string | null;
          p_sex?: string | null;
          p_birth_date?: string | null;
          p_weight_kg?: number | null;
          p_notes?: string | null;
        };
        Returns: string;
      };
      create_pet_invite: {
        Args: { p_pet_id: string };
        Returns: string;
      };
      get_signup_mode: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      hook_before_user_created: {
        Args: { event: Json };
        Returns: Json;
      };
      is_pet_member: {
        Args: { target_pet: string };
        Returns: boolean;
      };
      is_pet_owner: {
        Args: { target_pet: string };
        Returns: boolean;
      };
      is_platform_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_org_member: {
        Args: { target_org: string };
        Returns: boolean;
      };
      is_org_admin: {
        Args: { target_org: string };
        Returns: boolean;
      };
      create_organization_invite: {
        Args: { p_org: string; p_role: string };
        Returns: string;
      };
      revoke_organization_invite: {
        Args: { p_invite: string };
        Returns: undefined;
      };
      accept_organization_invite: {
        Args: { p_token: string };
        Returns: string;
      };
      set_organization_member_role: {
        Args: { p_org: string; p_user: string; p_role: string };
        Returns: undefined;
      };
      remove_organization_member: {
        Args: { p_org: string; p_user: string };
        Returns: undefined;
      };
      leave_organization: {
        Args: { p_org: string };
        Returns: undefined;
      };
      set_organization_donation_link: {
        Args: { p_org: string; p_link: string | null };
        Returns: undefined;
      };
      set_organization_profile: {
        Args: {
          p_org: string;
          p_slug: string;
          p_description: string | null;
          p_whatsapp: string | null;
          p_instagram: string | null;
          p_address: string | null;
        };
        Returns: undefined;
      };
      set_organization_profile_published: {
        Args: { p_org: string; p_published: boolean };
        Returns: undefined;
      };
      // Returns the path of the banner it replaces, if any.
      set_organization_banner: {
        Args: { p_org: string; p_path: string | null };
        Returns: string | null;
      };
      // Public (anon too): only a published page of an approved organization.
      get_organization_profile: {
        Args: { p_slug: string };
        Returns: {
          name: string;
          description: string | null;
          whatsapp: string | null;
          instagram: string | null;
          address: string | null;
          donation_link: string | null;
          banner_path: string | null;
        }[];
      };
      set_pet_listing: {
        Args: { p_pet: string; p_description: string | null; p_published: boolean };
        Returns: undefined;
      };
      // Returns the path of the photo it replaces, if any.
      set_pet_photo: {
        Args: { p_pet: string; p_path: string | null };
        Returns: string | null;
      };
      // Public (anon too): the animals the team chose, on a published page only.
      get_organization_animals: {
        Args: { p_slug: string };
        Returns: {
          name: string;
          species: string;
          breed: string | null;
          sex: string | null;
          age_months: number | null;
          weight_kg: number | null;
          shelter_status: string;
          description: string | null;
          photo_path: string | null;
        }[];
      };
      set_organization_storage_limit: {
        Args: { p_org: string; p_bytes: number };
        Returns: undefined;
      };
      organization_storage_used: {
        Args: { p_org: string };
        Returns: number;
      };
      create_organization: {
        Args: { p_name: string };
        Returns: string;
      };
      set_organization_status: {
        Args: { p_org: string; p_status: string };
        Returns: undefined;
      };
      create_org_pet: {
        Args: {
          p_org: string;
          p_name: string;
          p_species: string;
          p_breed?: string | null;
          p_sex?: string | null;
          p_birth_date?: string | null;
          p_weight_kg?: number | null;
          p_notes?: string | null;
          p_shelter_status?: string;
          p_intake_date?: string | null;
          p_microchip?: string | null;
        };
        Returns: string;
      };
      mfa_satisfied: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      leave_pet: {
        Args: { p_pet_id: string };
        Returns: undefined;
      };
      list_pet_members: {
        Args: { p_pet: string };
        Returns: {
          user_id: string;
          role: string;
          label: string | null;
          name: string | null;
          email: string | null;
        }[];
      };
      get_my_name: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      set_my_name: {
        Args: { p_name: string };
        Returns: undefined;
      };
      remove_pet_member: {
        Args: { p_pet_id: string; p_user_id: string };
        Returns: undefined;
      };
      require_mfa: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      create_adoption_invite: {
        Args: { p_pet: string };
        Returns: string;
      };
      get_adoption_invite: {
        Args: { p_token: string };
        Returns: { pet_name: string; species: string; organization_name: string }[];
      };
      accept_adoption: {
        Args: { p_token: string };
        Returns: string;
      };
      revoke_pet_invite: {
        Args: { p_invite_id: string };
        Returns: undefined;
      };
      transfer_pet_ownership: {
        Args: { p_pet_id: string; p_user_id: string };
        Returns: undefined;
      };
      try_uuid: {
        Args: { value: string };
        Returns: string | null;
      };
    };
    Enums: {
      document_kind: "lab_result" | "imaging" | "prescription" | "consultation" | "study_request" | "clinical_history" | "certificate" | "other";
      diagnosis_status: "suspected" | "active" | "resolved";
      medication_status: "active" | "paused" | "stopped" | "completed";
      study_order_status: "pending" | "completed" | "cancelled";
      result_flag: "low" | "normal" | "high" | "abnormal";
      ai_provider: "claude" | "chatgpt" | "gemini" | "other";
      ai_mode: "manual" | "mcp" | "api";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

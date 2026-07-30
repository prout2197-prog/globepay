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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      card_products: {
        Row: {
          code: string
          created_at: string
          currency: string
          daily_limit_cents: number
          features: Json
          id: string
          is_active: boolean
          monthly_fee_cents: number
          monthly_limit_cents: number
          name: string
          price_cents: number
          scheme: string
          sort_order: number
          tier: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          currency?: string
          daily_limit_cents?: number
          features?: Json
          id?: string
          is_active?: boolean
          monthly_fee_cents?: number
          monthly_limit_cents?: number
          name: string
          price_cents?: number
          scheme?: string
          sort_order?: number
          tier: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          currency?: string
          daily_limit_cents?: number
          features?: Json
          id?: string
          is_active?: boolean
          monthly_fee_cents?: number
          monthly_limit_cents?: number
          name?: string
          price_cents?: number
          scheme?: string
          sort_order?: number
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      card_secrets: {
        Row: {
          card_id: string
          card_number: string
          created_at: string
          cvv: string
        }
        Insert: {
          card_id: string
          card_number: string
          created_at?: string
          cvv: string
        }
        Update: {
          card_id?: string
          card_number?: string
          created_at?: string
          cvv?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_secrets_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: true
            referencedRelation: "user_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_submissions: {
        Row: {
          back_path: string | null
          country_code: string
          created_at: string
          document_number: string
          document_type: string
          extra: Json
          front_path: string | null
          id: string
          proof_of_address_path: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_path: string | null
          status: Database["public"]["Enums"]["kyc_status"]
          tax_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          back_path?: string | null
          country_code: string
          created_at?: string
          document_number: string
          document_type: string
          extra?: Json
          front_path?: string | null
          id?: string
          proof_of_address_path?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path?: string | null
          status?: Database["public"]["Enums"]["kyc_status"]
          tax_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          back_path?: string | null
          country_code?: string
          created_at?: string
          document_number?: string
          document_type?: string
          extra?: Json
          front_path?: string | null
          id?: string
          proof_of_address_path?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path?: string | null
          status?: Database["public"]["Enums"]["kyc_status"]
          tax_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mining_plans: {
        Row: {
          code: string
          created_at: string
          daily_return_cents: number
          duration_days: number
          features: Json
          hash_rate: string
          id: string
          is_active: boolean
          name: string
          price_cents: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          daily_return_cents: number
          duration_days?: number
          features?: Json
          hash_rate?: string
          id?: string
          is_active?: boolean
          name: string
          price_cents: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          daily_return_cents?: number
          duration_days?: number
          features?: Json
          hash_rate?: string
          id?: string
          is_active?: boolean
          name?: string
          price_cents?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      mining_subscriptions: {
        Row: {
          created_at: string
          daily_return_cents: number
          earned_cents: number
          ends_at: string
          id: string
          invested_cents: number
          last_payout_at: string | null
          plan_id: string
          started_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          daily_return_cents: number
          earned_cents?: number
          ends_at?: string
          id?: string
          invested_cents: number
          last_payout_at?: string | null
          plan_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          daily_return_cents?: number
          earned_cents?: number
          ends_at?: string
          id?: string
          invested_cents?: number
          last_payout_at?: string | null
          plan_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mining_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "mining_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      money_requests: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          decided_at: string | null
          id: string
          note: string | null
          payer_id: string
          requester_id: string
          status: Database["public"]["Enums"]["money_request_status"]
          updated_at: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          currency?: string
          decided_at?: string | null
          id?: string
          note?: string | null
          payer_id: string
          requester_id: string
          status?: Database["public"]["Enums"]["money_request_status"]
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          decided_at?: string | null
          id?: string
          note?: string | null
          payer_id?: string
          requester_id?: string
          status?: Database["public"]["Enums"]["money_request_status"]
          updated_at?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          code: string
          created_at: string
          description: string | null
          fee_flat_cents: number
          fee_percent: number
          fields: Json
          id: string
          instructions: string | null
          is_active: boolean
          kind: Database["public"]["Enums"]["gateway_kind"]
          max_cents: number
          min_cents: number
          name: string
          processing_time: string | null
          qr_image_url: string | null
          sort_order: number
          type: Database["public"]["Enums"]["gateway_type"]
          updated_at: string
          wallet_address: string | null
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          fee_flat_cents?: number
          fee_percent?: number
          fields?: Json
          id?: string
          instructions?: string | null
          is_active?: boolean
          kind: Database["public"]["Enums"]["gateway_kind"]
          max_cents?: number
          min_cents?: number
          name: string
          processing_time?: string | null
          qr_image_url?: string | null
          sort_order?: number
          type?: Database["public"]["Enums"]["gateway_type"]
          updated_at?: string
          wallet_address?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          fee_flat_cents?: number
          fee_percent?: number
          fields?: Json
          id?: string
          instructions?: string | null
          is_active?: boolean
          kind?: Database["public"]["Enums"]["gateway_kind"]
          max_cents?: number
          min_cents?: number
          name?: string
          processing_time?: string | null
          qr_image_url?: string | null
          sort_order?: number
          type?: Database["public"]["Enums"]["gateway_type"]
          updated_at?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_no: string
          account_type: Database["public"]["Enums"]["account_type"]
          address_line: string | null
          card_activated: boolean
          city: string | null
          company_incorporated_on: string | null
          company_name: string | null
          company_reg_no: string | null
          country_code: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          full_name: string | null
          id: string
          kyc_status: Database["public"]["Enums"]["kyc_status"]
          onboarding_completed: boolean
          phone: string | null
          postal_code: string | null
          updated_at: string
        }
        Insert: {
          account_no?: string
          account_type?: Database["public"]["Enums"]["account_type"]
          address_line?: string | null
          card_activated?: boolean
          city?: string | null
          company_incorporated_on?: string | null
          company_name?: string | null
          company_reg_no?: string | null
          country_code?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"]
          onboarding_completed?: boolean
          phone?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Update: {
          account_no?: string
          account_type?: Database["public"]["Enums"]["account_type"]
          address_line?: string | null
          card_activated?: boolean
          city?: string | null
          company_incorporated_on?: string | null
          company_name?: string | null
          company_reg_no?: string | null
          country_code?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"]
          onboarding_completed?: boolean
          phone?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      transactions: {
        Row: {
          admin_note: string | null
          amount_cents: number
          counterparty_account: string | null
          created_at: string
          currency: string
          details: Json
          fee_cents: number
          id: string
          method_id: string | null
          method_name: string | null
          net_cents: number
          note: string | null
          reference: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["tx_status"]
          type: Database["public"]["Enums"]["tx_type"]
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          amount_cents: number
          counterparty_account?: string | null
          created_at?: string
          currency?: string
          details?: Json
          fee_cents?: number
          id?: string
          method_id?: string | null
          method_name?: string | null
          net_cents?: number
          note?: string | null
          reference?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["tx_status"]
          type: Database["public"]["Enums"]["tx_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount_cents?: number
          counterparty_account?: string | null
          created_at?: string
          currency?: string
          details?: Json
          fee_cents?: number
          id?: string
          method_id?: string | null
          method_name?: string | null
          net_cents?: number
          note?: string | null
          reference?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["tx_status"]
          type?: Database["public"]["Enums"]["tx_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_method_id_fkey"
            columns: ["method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      user_cards: {
        Row: {
          activated_at: string | null
          activation_code: string | null
          created_at: string
          expiry_month: number
          expiry_year: number
          holder_name: string
          id: string
          is_primary: boolean
          last4: string
          product_id: string
          scheme: string
          status: Database["public"]["Enums"]["card_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          activated_at?: string | null
          activation_code?: string | null
          created_at?: string
          expiry_month: number
          expiry_year: number
          holder_name: string
          id?: string
          is_primary?: boolean
          last4: string
          product_id: string
          scheme?: string
          status?: Database["public"]["Enums"]["card_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string | null
          activation_code?: string | null
          created_at?: string
          expiry_month?: number
          expiry_year?: number
          holder_name?: string
          id?: string
          is_primary?: boolean
          last4?: string
          product_id?: string
          scheme?: string
          status?: Database["public"]["Enums"]["card_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_cards_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "card_products"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance_cents: number
          created_at: string
          currency: string
          id: string
          locked_cents: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance_cents?: number
          created_at?: string
          currency?: string
          id?: string
          locked_cents?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance_cents?: number
          created_at?: string
          currency?: string
          id?: string
          locked_cents?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wheel_segments: {
        Row: {
          color: string
          created_at: string
          id: string
          is_active: boolean
          label: string
          prize_cents: number
          sort_order: number
          updated_at: string
          weight: number
        }
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          prize_cents?: number
          sort_order?: number
          updated_at?: string
          weight?: number
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          prize_cents?: number
          sort_order?: number
          updated_at?: string
          weight?: number
        }
        Relationships: []
      }
      wheel_spins: {
        Row: {
          created_at: string
          id: string
          label: string
          prize_cents: number
          segment_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          prize_cents?: number
          segment_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          prize_cents?: number
          segment_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wheel_spins_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "wheel_segments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_wallet: {
        Args: { _amount_cents: number; _reason?: string; _user_id: string }
        Returns: {
          balance_cents: number
          created_at: string
          currency: string
          id: string
          locked_cents: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "wallets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_review_kyc: {
        Args: {
          _decision: Database["public"]["Enums"]["kyc_status"]
          _notes?: string
          _submission_id: string
        }
        Returns: {
          back_path: string | null
          country_code: string
          created_at: string
          document_number: string
          document_type: string
          extra: Json
          front_path: string | null
          id: string
          proof_of_address_path: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_path: string | null
          status: Database["public"]["Enums"]["kyc_status"]
          tax_id: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "kyc_submissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_review_transaction: {
        Args: {
          _admin_note?: string
          _decision: Database["public"]["Enums"]["tx_status"]
          _tx_id: string
        }
        Returns: {
          admin_note: string | null
          amount_cents: number
          counterparty_account: string | null
          created_at: string
          currency: string
          details: Json
          fee_cents: number
          id: string
          method_id: string | null
          method_name: string | null
          net_cents: number
          note: string | null
          reference: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["tx_status"]
          type: Database["public"]["Enums"]["tx_type"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "transactions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_set_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      claim_admin_role: { Args: never; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      respond_money_request: {
        Args: {
          _decision: Database["public"]["Enums"]["money_request_status"]
          _request_id: string
        }
        Returns: {
          amount_cents: number
          created_at: string
          currency: string
          decided_at: string | null
          id: string
          note: string | null
          payer_id: string
          requester_id: string
          status: Database["public"]["Enums"]["money_request_status"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "money_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      spin_wheel: {
        Args: never
        Returns: {
          created_at: string
          id: string
          label: string
          prize_cents: number
          segment_id: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "wheel_spins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      account_type: "personal" | "corporate"
      app_role: "admin" | "moderator" | "user"
      card_status: "pending" | "active" | "frozen" | "cancelled"
      gateway_kind: "deposit" | "withdrawal"
      gateway_type: "bank" | "crypto" | "ewallet" | "other"
      kyc_status: "not_started" | "pending" | "approved" | "rejected"
      money_request_status: "pending" | "approved" | "declined" | "cancelled"
      subscription_status: "pending" | "active" | "completed" | "cancelled"
      tx_status: "pending" | "approved" | "rejected" | "completed" | "cancelled"
      tx_type:
        | "deposit"
        | "withdrawal"
        | "transfer_in"
        | "transfer_out"
        | "mining_payout"
        | "bonus"
        | "fee"
        | "adjustment"
        | "card_fee"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      account_type: ["personal", "corporate"],
      app_role: ["admin", "moderator", "user"],
      card_status: ["pending", "active", "frozen", "cancelled"],
      gateway_kind: ["deposit", "withdrawal"],
      gateway_type: ["bank", "crypto", "ewallet", "other"],
      kyc_status: ["not_started", "pending", "approved", "rejected"],
      money_request_status: ["pending", "approved", "declined", "cancelled"],
      subscription_status: ["pending", "active", "completed", "cancelled"],
      tx_status: ["pending", "approved", "rejected", "completed", "cancelled"],
      tx_type: [
        "deposit",
        "withdrawal",
        "transfer_in",
        "transfer_out",
        "mining_payout",
        "bonus",
        "fee",
        "adjustment",
        "card_fee",
      ],
    },
  },
} as const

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
      admin_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      admin_users: {
        Row: {
          created_at: string
          id: string
          password_hash: string
          updated_at: string
          username: string
        }
        Insert: {
          created_at?: string
          id?: string
          password_hash: string
          updated_at?: string
          username: string
        }
        Update: {
          created_at?: string
          id?: string
          password_hash?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          featured: boolean
          id: string
          logo_url: string | null
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          featured?: boolean
          id?: string
          logo_url?: string | null
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          featured?: boolean
          id?: string
          logo_url?: string | null
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      loyalty_points: {
        Row: {
          created_at: string
          email: string
          id: string
          lifetime_points: number
          points_balance: number
          tier: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          lifetime_points?: number
          points_balance?: number
          tier?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          lifetime_points?: number
          points_balance?: number
          tier?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          price: number
          product_id: string | null
          product_name: string
          quantity: number
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          price: number
          product_id?: string | null
          product_name: string
          quantity: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          price?: number
          product_id?: string | null
          product_name?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          delivery_status: string | null
          delivery_status_raw: string | null
          delivery_status_updated_at: string | null
          email: string
          id: string
          shipping_address: Json | null
          sideup_shipment_id: string | null
          sideup_shipment_code: string | null
          sideup_tracking_code: string | null
          sideup_last_poll_at: string | null
          sideup_api_host: string | null
          sideup_poll_claimed_at: string | null
          sideup_sync_error: string | null
          sideup_sync_lock_at: string | null
          sideup_synced_at: string | null
          sideup_tracking_url: string | null
          status: string
          stripe_session_id: string | null
          total: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          delivery_status?: string | null
          delivery_status_raw?: string | null
          delivery_status_updated_at?: string | null
          email: string
          id?: string
          shipping_address?: Json | null
          sideup_shipment_id?: string | null
          sideup_shipment_code?: string | null
          sideup_tracking_code?: string | null
          sideup_last_poll_at?: string | null
          sideup_api_host?: string | null
          sideup_poll_claimed_at?: string | null
          sideup_sync_error?: string | null
          sideup_sync_lock_at?: string | null
          sideup_synced_at?: string | null
          sideup_tracking_url?: string | null
          status?: string
          stripe_session_id?: string | null
          total: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          delivery_status?: string | null
          delivery_status_raw?: string | null
          delivery_status_updated_at?: string | null
          email?: string
          id?: string
          shipping_address?: Json | null
          sideup_shipment_id?: string | null
          sideup_shipment_code?: string | null
          sideup_tracking_code?: string | null
          sideup_last_poll_at?: string | null
          sideup_api_host?: string | null
          sideup_poll_claimed_at?: string | null
          sideup_sync_error?: string | null
          sideup_sync_lock_at?: string | null
          sideup_synced_at?: string | null
          sideup_tracking_url?: string | null
          status?: string
          stripe_session_id?: string | null
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      points_transactions: {
        Row: {
          created_at: string
          description: string | null
          id: string
          loyalty_id: string
          order_id: string | null
          points: number
          transaction_type: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          loyalty_id: string
          order_id?: string | null
          points: number
          transaction_type: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          loyalty_id?: string
          order_id?: string | null
          points?: number
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_transactions_loyalty_id_fkey"
            columns: ["loyalty_id"]
            isOneToOne: false
            referencedRelation: "loyalty_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          is_default: boolean | null
          name: string
          price_adjustment: number | null
          product_id: string
          sku: string | null
          stock: number
          updated_at: string
          variant_type: string
          variant_value: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_default?: boolean | null
          name: string
          price_adjustment?: number | null
          product_id: string
          sku?: string | null
          stock?: number
          updated_at?: string
          variant_type: string
          variant_value: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_default?: boolean | null
          name?: string
          price_adjustment?: number | null
          product_id?: string
          sku?: string | null
          stock?: number
          updated_at?: string
          variant_type?: string
          variant_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string | null
          category_id: string | null
          created_at: string
          description: string | null
          description_ar: string | null
          featured: boolean | null
          id: string
          is_published: boolean
          image_url: string | null
          images: string[] | null
          name: string
          original_price: number | null
          parent_id: string | null
          price: number
          protocol: string | null
          seo_description: string | null
          seo_keywords: string[] | null
          seo_title: string | null
          sku: string | null
          slug: string
          specifications: Json | null
          stock: number
          tags: string[] | null
          updated_at: string
          variant_axis: string | null
          variant_label: string | null
          video_url: string | null
        }
        Insert: {
          brand?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          description_ar?: string | null
          featured?: boolean | null
          id?: string
          is_published?: boolean
          image_url?: string | null
          images?: string[] | null
          name: string
          original_price?: number | null
          parent_id?: string | null
          price: number
          protocol?: string | null
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          sku?: string | null
          slug: string
          specifications?: Json | null
          stock?: number
          tags?: string[] | null
          updated_at?: string
          variant_axis?: string | null
          variant_label?: string | null
          video_url?: string | null
        }
        Update: {
          brand?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          description_ar?: string | null
          featured?: boolean | null
          id?: string
          is_published?: boolean
          image_url?: string | null
          images?: string[] | null
          name?: string
          original_price?: number | null
          parent_id?: string | null
          price?: number
          protocol?: string | null
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          sku?: string | null
          slug?: string
          specifications?: Json | null
          stock?: number
          tags?: string[] | null
          updated_at?: string
          variant_axis?: string | null
          variant_label?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          created_at: string
          email: string | null
          enabled: boolean
          fcm_token: string
          id: string
          locale: string | null
          platform: string
          updated_at: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          enabled?: boolean
          fcm_token: string
          id?: string
          locale?: string | null
          platform?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          enabled?: boolean
          fcm_token?: string
          id?: string
          locale?: string | null
          platform?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      quotes: {
        Row: {
          ai_analysis: Json | null
          created_at: string
          devices: Json
          email: string | null
          floor_plan_url: string | null
          id: string
          installation_fee: number
          phone: string | null
          property_type: string
          rooms: Json
          status: string
          subtotal: number
          total: number
          updated_at: string
        }
        Insert: {
          ai_analysis?: Json | null
          created_at?: string
          devices?: Json
          email?: string | null
          floor_plan_url?: string | null
          id?: string
          installation_fee?: number
          phone?: string | null
          property_type: string
          rooms?: Json
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          ai_analysis?: Json | null
          created_at?: string
          devices?: Json
          email?: string | null
          floor_plan_url?: string | null
          id?: string
          installation_fee?: number
          phone?: string | null
          property_type?: string
          rooms?: Json
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      site_info: {
        Row: {
          created_at: string
          id: string
          key: string
          section: string
          updated_at: string
          value: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          section: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          section?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      welcome_emails_sent: {
        Row: {
          email: string
          id: string
          sent_at: string
        }
        Insert: {
          email: string
          id?: string
          sent_at?: string
        }
        Update: {
          email?: string
          id?: string
          sent_at?: string
        }
        Relationships: []
      }
      wishlists: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          city: string | null
          area: string | null
          created_at: string
          id: string
          is_verified: boolean
          name: string
          notes: string | null
          phone: string | null
          supplier_type: string | null
          updated_at: string
          website: string | null
          whatsapp: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          area?: string | null
          created_at?: string
          id?: string
          is_verified?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          supplier_type?: string | null
          updated_at?: string
          website?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          area?: string | null
          created_at?: string
          id?: string
          is_verified?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          supplier_type?: string | null
          updated_at?: string
          website?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      product_sources: {
        Row: {
          address: string | null
          area: string | null
          availability: string | null
          city: string | null
          created_at: string
          id: string
          last_checked: string
          match_confidence: number
          notes: string | null
          phone: string | null
          price_egp: number | null
          product_id: string
          product_url: string
          supplier_id: string | null
          supplier_name: string
          supplier_url: string | null
          whatsapp: string | null
        }
        Insert: {
          address?: string | null
          area?: string | null
          availability?: string | null
          city?: string | null
          created_at?: string
          id?: string
          last_checked?: string
          match_confidence?: number
          notes?: string | null
          phone?: string | null
          price_egp?: number | null
          product_id: string
          product_url: string
          supplier_id?: string | null
          supplier_name: string
          supplier_url?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          area?: string | null
          availability?: string | null
          city?: string | null
          created_at?: string
          id?: string
          last_checked?: string
          match_confidence?: number
          notes?: string | null
          phone?: string | null
          price_egp?: number | null
          product_id?: string
          product_url?: string
          supplier_id?: string | null
          supplier_name?: string
          supplier_url?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_sources_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_sources_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          }
        ]
      }
      product_audits: {
        Row: {
          action_taken: string
          audit_date: string
          cairo_source_status: string
          description_status: string
          id: string
          image_status: string
          price_status: string
          previous_data: Json | null
          product_id: string | null
          product_name: string
          reason: string | null
          updated_data: Json | null
        }
        Insert: {
          action_taken?: string
          audit_date?: string
          cairo_source_status?: string
          description_status?: string
          id?: string
          image_status?: string
          price_status?: string
          previous_data?: Json | null
          product_id?: string | null
          product_name: string
          reason?: string | null
          updated_data?: Json | null
        }
        Update: {
          action_taken?: string
          audit_date?: string
          cairo_source_status?: string
          description_status?: string
          id?: string
          image_status?: string
          price_status?: string
          previous_data?: Json | null
          product_id?: string | null
          product_name?: string
          reason?: string | null
          updated_data?: Json | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_merge_variants: {
        Args: {
          p_axis: string
          p_labels?: Json
          p_master_id: string
          p_token: string
          p_variant_ids: string[]
        }
        Returns: Json
      }
      admin_unmerge_variant: {
        Args: { p_id: string; p_token: string }
        Returns: Json
      }
      award_loyalty_points: {
        Args: {
          p_email: string
          p_order_id: string
          p_order_total: number
          p_user_id?: string
        }
        Returns: number
      }
      redeem_loyalty_points: {
        Args: { p_email: string; p_order_id?: string; p_points: number }
        Returns: boolean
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
    Enums: {},
  },
} as const

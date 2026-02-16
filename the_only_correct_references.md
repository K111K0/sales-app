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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      analytics_quotations: {
        Row: {
          action: string | null
          amount: number | null
          created_at: string
          created_by: string | null
          customer_name: string
          details: string | null
          id: string
          status: string | null
          timestamp: string
          user_email: string
        }
        Insert: {
          action?: string | null
          amount?: number | null
          created_at?: string
          created_by?: string | null
          customer_name: string
          details?: string | null
          id?: string
          status?: string | null
          timestamp: string
          user_email: string
        }
        Update: {
          action?: string | null
          amount?: number | null
          created_at?: string
          created_by?: string | null
          customer_name?: string
          details?: string | null
          id?: string
          status?: string | null
          timestamp?: string
          user_email?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action_type: string
          component: string
          created_at: string
          id: string
          payload: Json | null
          user_id: string
          user_name: string
          user_role: string
        }
        Insert: {
          action_type: string
          component: string
          created_at?: string
          id?: string
          payload?: Json | null
          user_id: string
          user_name: string
          user_role: string
        }
        Update: {
          action_type?: string
          component?: string
          created_at?: string
          id?: string
          payload?: Json | null
          user_id?: string
          user_name?: string
          user_role?: string
        }
        Relationships: []
      }
      bnpl_branches: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          location: string | null
          manager_email: string | null
          manager_name: string | null
          manager_phone: string | null
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          location?: string | null
          manager_email?: string | null
          manager_name?: string | null
          manager_phone?: string | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          location?: string | null
          manager_email?: string | null
          manager_name?: string | null
          manager_phone?: string | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      bnpl_customer_actions: {
        Row: {
          action_type: string
          assigned_to: string | null
          assigned_to_name: string | null
          completed_date: string | null
          created_at: string | null
          created_by: string | null
          created_by_name: string | null
          customer_id: string
          description: string | null
          due_date: string | null
          id: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          action_type: string
          assigned_to?: string | null
          assigned_to_name?: string | null
          completed_date?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_name?: string | null
          customer_id: string
          description?: string | null
          due_date?: string | null
          id?: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          action_type?: string
          assigned_to?: string | null
          assigned_to_name?: string | null
          completed_date?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_name?: string | null
          customer_id?: string
          description?: string | null
          due_date?: string | null
          id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bnpl_customer_actions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_customer_actions_customer_id_fkey1"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      bnpl_customers: {
        Row: {
          created_at: string | null
          credit_limit: number | null
          current_balance: number | null
          email: string | null
          id: string
          name: string
          next_payment_due: string | null
          notes: string | null
          phone: string | null
          risk_score: number | null
          sales_rep_id: string | null
          sales_rep_name: string | null
          status: string | null
          total_credit: number | null
          total_debt: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          credit_limit?: number | null
          current_balance?: number | null
          email?: string | null
          id?: string
          name: string
          next_payment_due?: string | null
          notes?: string | null
          phone?: string | null
          risk_score?: number | null
          sales_rep_id?: string | null
          sales_rep_name?: string | null
          status?: string | null
          total_credit?: number | null
          total_debt?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          credit_limit?: number | null
          current_balance?: number | null
          email?: string | null
          id?: string
          name?: string
          next_payment_due?: string | null
          notes?: string | null
          phone?: string | null
          risk_score?: number | null
          sales_rep_id?: string | null
          sales_rep_name?: string | null
          status?: string | null
          total_credit?: number | null
          total_debt?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      bnpl_documents: {
        Row: {
          created_at: string | null
          customer_id: string
          document_type: string
          file_size: string | null
          id: string
          name: string
          order_id: string
          pages: number | null
          required: boolean | null
          signed_by: string | null
          signed_date: string | null
          status: string | null
          updated_at: string | null
          upload_date: string | null
          url: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id: string
          document_type: string
          file_size?: string | null
          id?: string
          name: string
          order_id: string
          pages?: number | null
          required?: boolean | null
          signed_by?: string | null
          signed_date?: string | null
          status?: string | null
          updated_at?: string | null
          upload_date?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          document_type?: string
          file_size?: string | null
          id?: string
          name?: string
          order_id?: string
          pages?: number | null
          required?: boolean | null
          signed_by?: string | null
          signed_date?: string | null
          status?: string | null
          updated_at?: string | null
          upload_date?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bnpl_documents_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_documents_customer_id_fkey1"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_documents_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "bnpl_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_documents_order_id_fkey1"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "bnpl_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      bnpl_orders: {
        Row: {
          branch_id: string | null
          created_at: string | null
          customer_id: string
          customer_name: string
          due_date: string
          id: string
          notes: string | null
          order_number: string
          paid_amount: number | null
          remaining_amount: number | null
          risk_score: number | null
          sales_rep_id: string | null
          sales_rep_name: string | null
          start_date: string
          status: string | null
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          customer_id: string
          customer_name: string
          due_date: string
          id?: string
          notes?: string | null
          order_number: string
          paid_amount?: number | null
          remaining_amount?: number | null
          risk_score?: number | null
          sales_rep_id?: string | null
          sales_rep_name?: string | null
          start_date: string
          status?: string | null
          total_amount: number
          updated_at?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          customer_id?: string
          customer_name?: string
          due_date?: string
          id?: string
          notes?: string | null
          order_number?: string
          paid_amount?: number | null
          remaining_amount?: number | null
          risk_score?: number | null
          sales_rep_id?: string | null
          sales_rep_name?: string | null
          start_date?: string
          status?: string | null
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bnpl_orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "bnpl_branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_orders_customer_id_fkey1"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      bnpl_system_events: {
        Row: {
          action: string
          created_at: string | null
          customer_id: string | null
          details: string | null
          id: string
          metadata: Json | null
          module: string | null
          order_id: string | null
          severity: string | null
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          customer_id?: string | null
          details?: string | null
          id?: string
          metadata?: Json | null
          module?: string | null
          order_id?: string | null
          severity?: string | null
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          customer_id?: string | null
          details?: string | null
          id?: string
          metadata?: Json | null
          module?: string | null
          order_id?: string | null
          severity?: string | null
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bnpl_system_events_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_system_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "bnpl_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      bnpl_transactions: {
        Row: {
          amount: number
          created_at: string | null
          created_by: string | null
          created_by_name: string | null
          customer_id: string
          id: string
          notes: string | null
          order_id: string
          reference_number: string | null
          status: string | null
          transaction_date: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          created_by?: string | null
          created_by_name?: string | null
          customer_id: string
          id?: string
          notes?: string | null
          order_id: string
          reference_number?: string | null
          status?: string | null
          transaction_date: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          created_by?: string | null
          created_by_name?: string | null
          customer_id?: string
          id?: string
          notes?: string | null
          order_id?: string
          reference_number?: string | null
          status?: string | null
          transaction_date?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bnpl_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_transactions_customer_id_fkey1"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "bnpl_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "bnpl_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bnpl_transactions_order_id_fkey1"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "bnpl_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      calls_submit: {
        Row: {
          call_duration_seconds: number | null
          call_notes: string | null
          call_status: string
          created_at: string
          customer_id: string
          customer_name: string
          id: string
          next_action: string | null
          requires_urgent_action: boolean | null
          user_id: string
        }
        Insert: {
          call_duration_seconds?: number | null
          call_notes?: string | null
          call_status: string
          created_at?: string
          customer_id: string
          customer_name: string
          id?: string
          next_action?: string | null
          requires_urgent_action?: boolean | null
          user_id: string
        }
        Update: {
          call_duration_seconds?: number | null
          call_notes?: string | null
          call_status?: string
          created_at?: string
          customer_id?: string
          customer_name?: string
          id?: string
          next_action?: string | null
          requires_urgent_action?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      cs_cart_admin_users: {
        Row: {
          created_at: string | null
          cs_cart_user_id: string
          email: string | null
          first_name: string | null
          id: string
          last_login: string | null
          last_name: string | null
          phone: string | null
          profile_id: string | null
          raw: Json
          status: string | null
          updated_at: string | null
          user_type: string | null
        }
        Insert: {
          created_at?: string | null
          cs_cart_user_id: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_login?: string | null
          last_name?: string | null
          phone?: string | null
          profile_id?: string | null
          raw: Json
          status?: string | null
          updated_at?: string | null
          user_type?: string | null
        }
        Update: {
          created_at?: string | null
          cs_cart_user_id?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_login?: string | null
          last_name?: string | null
          phone?: string | null
          profile_id?: string | null
          raw?: Json
          status?: string | null
          updated_at?: string | null
          user_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cs_cart_admin_users_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_carts: {
        Row: {
          cart_id: string | null
          cs_cart_user_id: string | null
          fetched_at: string | null
          id: number
          order_id: string | null
          raw_payload: Json | null
          total: number | null
          user_id: string | null
        }
        Insert: {
          cart_id?: string | null
          cs_cart_user_id?: string | null
          fetched_at?: string | null
          id?: number
          order_id?: string | null
          raw_payload?: Json | null
          total?: number | null
          user_id?: string | null
        }
        Update: {
          cart_id?: string | null
          cs_cart_user_id?: string | null
          fetched_at?: string | null
          id?: number
          order_id?: string | null
          raw_payload?: Json | null
          total?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cs_carts_cs_cart_user_id_fkey"
            columns: ["cs_cart_user_id"]
            isOneToOne: false
            referencedRelation: "cs_cart_admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      cscart_customers: {
        Row: {
          customer_id: string | null
          email: string | null
          full_record: Json | null
          id: number
          inserted_at: string | null
          username: string | null
        }
        Insert: {
          customer_id?: string | null
          email?: string | null
          full_record?: Json | null
          id?: never
          inserted_at?: string | null
          username?: string | null
        }
        Update: {
          customer_id?: string | null
          email?: string | null
          full_record?: Json | null
          id?: never
          inserted_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      cscart_orders: {
        Row: {
          company: string | null
          company_id: string | null
          created_at: string | null
          cs_cart_user_id: string | null
          email: string | null
          firstname: string | null
          is_parent_order: boolean | null
          issuer_email: string | null
          issuer_id: string | null
          issuer_name: string | null
          lastname: string | null
          order_id: string
          parent_order_id: string | null
          phone: string | null
          status: string | null
          status_name: string | null
          timestamp: string | null
          total: number | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          company?: string | null
          company_id?: string | null
          created_at?: string | null
          cs_cart_user_id?: string | null
          email?: string | null
          firstname?: string | null
          is_parent_order?: boolean | null
          issuer_email?: string | null
          issuer_id?: string | null
          issuer_name?: string | null
          lastname?: string | null
          order_id: string
          parent_order_id?: string | null
          phone?: string | null
          status?: string | null
          status_name?: string | null
          timestamp?: string | null
          total?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          company?: string | null
          company_id?: string | null
          created_at?: string | null
          cs_cart_user_id?: string | null
          email?: string | null
          firstname?: string | null
          is_parent_order?: boolean | null
          issuer_email?: string | null
          issuer_id?: string | null
          issuer_name?: string | null
          lastname?: string | null
          order_id?: string
          parent_order_id?: string | null
          phone?: string | null
          status?: string | null
          status_name?: string | null
          timestamp?: string | null
          total?: number | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cscart_orders_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "cscart_vendors_full"
            referencedColumns: ["company_id"]
          },
          {
            foreignKeyName: "cscart_orders_cs_cart_user_id_fkey"
            columns: ["cs_cart_user_id"]
            isOneToOne: false
            referencedRelation: "cs_cart_admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      cscart_orders_audit: {
        Row: {
          changed_at: string
          id: string
          new_row: Json | null
          old_row: Json | null
          op: string
          order_id: string | null
          performed_by: string | null
        }
        Insert: {
          changed_at?: string
          id?: string
          new_row?: Json | null
          old_row?: Json | null
          op: string
          order_id?: string | null
          performed_by?: string | null
        }
        Update: {
          changed_at?: string
          id?: string
          new_row?: Json | null
          old_row?: Json | null
          op?: string
          order_id?: string | null
          performed_by?: string | null
        }
        Relationships: []
      }
      cscart_products: {
        Row: {
          company_id: string | null
          id: number
          inserted_at: string | null
          list_price: number | null
          price: number | null
          product_code: string | null
          product_id: string | null
          product_name: string | null
          raw_record: Json | null
        }
        Insert: {
          company_id?: string | null
          id?: never
          inserted_at?: string | null
          list_price?: number | null
          price?: number | null
          product_code?: string | null
          product_id?: string | null
          product_name?: string | null
          raw_record?: Json | null
        }
        Update: {
          company_id?: string | null
          id?: never
          inserted_at?: string | null
          list_price?: number | null
          price?: number | null
          product_code?: string | null
          product_id?: string | null
          product_name?: string | null
          raw_record?: Json | null
        }
        Relationships: []
      }
      cscart_vendors_full: {
        Row: {
          company_id: string | null
          company_name: string | null
          full_record: Json | null
          id: number
          inserted_at: string | null
          state_names: string | null
        }
        Insert: {
          company_id?: string | null
          company_name?: string | null
          full_record?: Json | null
          id?: never
          inserted_at?: string | null
          state_names?: string | null
        }
        Update: {
          company_id?: string | null
          company_name?: string | null
          full_record?: Json | null
          id?: never
          inserted_at?: string | null
          state_names?: string | null
        }
        Relationships: []
      }
      customers_import: {
        Row: {
          assignee: string | null
          buildingtype: string | null
          call_assignee: string | null
          city: string | null
          class: string | null
          class_type: string | null
          companyaddress: string | null
          customer_email: string | null
          customer_location: string | null
          customer_name: string | null
          customer_type: string | null
          customerid: string
          district: string | null
          phone_number: string | null
        }
        Insert: {
          assignee?: string | null
          buildingtype?: string | null
          call_assignee?: string | null
          city?: string | null
          class?: string | null
          class_type?: string | null
          companyaddress?: string | null
          customer_email?: string | null
          customer_location?: string | null
          customer_name?: string | null
          customer_type?: string | null
          customerid: string
          district?: string | null
          phone_number?: string | null
        }
        Update: {
          assignee?: string | null
          buildingtype?: string | null
          call_assignee?: string | null
          city?: string | null
          class?: string | null
          class_type?: string | null
          companyaddress?: string | null
          customer_email?: string | null
          customer_location?: string | null
          customer_name?: string | null
          customer_type?: string | null
          customerid?: string
          district?: string | null
          phone_number?: string | null
        }
        Relationships: []
      }
      idle_order_comments: {
        Row: {
          comment_text: string
          created_at: string
          id: string
          order_id: string
          updated_at: string
          user_id: string | null
          user_name: string
        }
        Insert: {
          comment_text: string
          created_at?: string
          id?: string
          order_id: string
          updated_at?: string
          user_id?: string | null
          user_name: string
        }
        Update: {
          comment_text?: string
          created_at?: string
          id?: string
          order_id?: string
          updated_at?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: []
      }
      location_tracking: {
        Row: {
          accuracy: number | null
          altitude: number | null
          created_at: string
          heading: number | null
          id: string
          lat: number
          lng: number
          role: Database["public"]["Enums"]["user_role"] | null
          speed: number | null
          user_id: string
        }
        Insert: {
          accuracy?: number | null
          altitude?: number | null
          created_at?: string
          heading?: number | null
          id?: string
          lat: number
          lng: number
          role?: Database["public"]["Enums"]["user_role"] | null
          speed?: number | null
          user_id: string
        }
        Update: {
          accuracy?: number | null
          altitude?: number | null
          created_at?: string
          heading?: number | null
          id?: string
          lat?: number
          lng?: number
          role?: Database["public"]["Enums"]["user_role"] | null
          speed?: number | null
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          created_by: string
          created_by_name: string | null
          id: string
          level: string | null
          message: string
          read_by: string[] | null
          title: string
        }
        Insert: {
          created_at?: string
          created_by: string
          created_by_name?: string | null
          id?: string
          level?: string | null
          message: string
          read_by?: string[] | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          created_by_name?: string | null
          id?: string
          level?: string | null
          message?: string
          read_by?: string[] | null
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cs_cart_user_id: string | null
          email: string | null
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"] | null
          updated_at: string | null
        }
        Insert: {
          cs_cart_user_id?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Update: {
          cs_cart_user_id?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_cs_cart_user_id_fkey"
            columns: ["cs_cart_user_id"]
            isOneToOne: false
            referencedRelation: "cs_cart_admin_users"
            referencedColumns: ["cs_cart_user_id"]
          },
        ]
      }
      realtime_messages: {
        Row: {
          created_at: string
          event: string
          id: string
          payload: Json
          room_id: string
          sender_id: string
        }
        Insert: {
          created_at?: string
          event?: string
          id?: string
          payload?: Json
          room_id: string
          sender_id: string
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          payload?: Json
          room_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      targets: {
        Row: {
          created_at: string
          email: string
          id: string
          Name: string | null
          target_calls: number | null
          target_gmv: number | null
          target_quotations: number | null
          target_reachability: number | null
          target_visits: number | null
          updated_at: string
          working_days: number | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          Name?: string | null
          target_calls?: number | null
          target_gmv?: number | null
          target_quotations?: number | null
          target_reachability?: number | null
          target_visits?: number | null
          updated_at?: string
          working_days?: number | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          Name?: string | null
          target_calls?: number | null
          target_gmv?: number | null
          target_quotations?: number | null
          target_reachability?: number | null
          target_visits?: number | null
          updated_at?: string
          working_days?: number | null
        }
        Relationships: []
      }
      users: {
        Row: {
          cs_cart_user_id: string | null
          Name: string | null
          Role: string
          User: string
          user_id: string | null
        }
        Insert: {
          cs_cart_user_id?: string | null
          Name?: string | null
          Role: string
          User: string
          user_id?: string | null
        }
        Update: {
          cs_cart_user_id?: string | null
          Name?: string | null
          Role?: string
          User?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_cs_cart_user_id_fkey"
            columns: ["cs_cart_user_id"]
            isOneToOne: false
            referencedRelation: "cs_cart_admin_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "cs_cart_admin_users"
            referencedColumns: ["cs_cart_user_id"]
          },
        ]
      }
      visits: {
        Row: {
          created_at: string
          customer_id: string
          customer_name: string
          decision_maker_status: string
          duration_seconds: number | null
          follow_up_scheduled: string | null
          id: string
          interest_level: string
          lat: number
          lng: number
          manager_phone_number: string | null
          next_action: string
          notes: string | null
          photo_url: string | null
          rejection_reason: string | null
          requires_urgent_action: boolean | null
          timestamp: string
          user_id: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          customer_name: string
          decision_maker_status: string
          duration_seconds?: number | null
          follow_up_scheduled?: string | null
          id?: string
          interest_level: string
          lat: number
          lng: number
          manager_phone_number?: string | null
          next_action: string
          notes?: string | null
          photo_url?: string | null
          rejection_reason?: string | null
          requires_urgent_action?: boolean | null
          timestamp: string
          user_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          customer_name?: string
          decision_maker_status?: string
          duration_seconds?: number | null
          follow_up_scheduled?: string | null
          id?: string
          interest_level?: string
          lat?: number
          lng?: number
          manager_phone_number?: string | null
          next_action?: string
          notes?: string | null
          photo_url?: string | null
          rejection_reason?: string | null
          requires_urgent_action?: boolean | null
          timestamp?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      visits_submit: {
        Row: {
          created_at: string | null
          customer_id: string | null
          customer_name: string | null
          decision_maker_status: string | null
          duration_seconds: number | null
          id: string | null
          interest_level: string | null
          lat: number | null
          lng: number | null
          next_action: string | null
          notes: string | null
          photo_url: string | null
          requires_urgent_action: boolean | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          decision_maker_status?: string | null
          duration_seconds?: number | null
          id?: string | null
          interest_level?: string | null
          lat?: number | null
          lng?: number | null
          next_action?: string | null
          notes?: string | null
          photo_url?: string | null
          requires_urgent_action?: boolean | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          decision_maker_status?: string | null
          duration_seconds?: number | null
          id?: string | null
          interest_level?: string | null
          lat?: number | null
          lng?: number | null
          next_action?: string | null
          notes?: string | null
          photo_url?: string | null
          requires_urgent_action?: boolean | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_current_user_role: { Args: never; Returns: string }
      get_daily_stats: {
        Args: { start_days_back?: number }
        Returns: {
          call_count: number
          day: string
          day_name: string
          visit_count: number
        }[]
      }
      get_team_performance_summary: {
        Args: never
        Returns: {
          active_users: number
          avg_call_duration: unknown
          avg_visit_duration: unknown
          total_calls: number
          total_users: number
          total_visits: number
        }[]
      }
      get_urgent_actions: {
        Args: never
        Returns: {
          action_required: string
          created_at: string
          customer_name: string
          urgency_level: string
          user_name: string
          visit_id: string
        }[]
      }
      get_user_activity_summary: {
        Args: { user_id_param: string }
        Returns: {
          avg_visit_duration: unknown
          calls_this_week: number
          calls_today: number
          visits_this_week: number
          visits_today: number
        }[]
      }
      is_admin_or_manager:
        | { Args: { uid: string }; Returns: boolean }
        | { Args: { user_id: string }; Returns: boolean }
      sample_schema_tables: {
        Args: { p_limit?: number; p_schema: string }
        Returns: {
          sample_rows: Json
          tbl_name: string
        }[]
      }
    }
    Enums: {
      user_role:
        | "user"
        | "sales_team"
        | "admin"
        | "manager"
        | "full_admin"
        | "supervisor"
        | "sales_agent"
        | "telesales"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      user_role: [
        "user",
        "sales_team",
        "admin",
        "manager",
        "full_admin",
        "supervisor",
        "sales_agent",
        "telesales",
      ],
    },
  },
} as const

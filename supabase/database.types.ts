import type { Database as GeneratedDatabase, Json } from './generated_types_supabase';

type AdminSchema = {
  Tables: {
    full_admin_users: {
      Row: {
        id: string;
        email: string;
        created_at: string | null;
        created_by: string | null;
        reason: string | null;
        is_active: boolean | null;
        deactivated_at: string | null;
        deactivated_reason: string | null;
      };
      Insert: {
        id?: string;
        email: string;
        created_at?: string | null;
        created_by?: string | null;
        reason?: string | null;
        is_active?: boolean | null;
        deactivated_at?: string | null;
        deactivated_reason?: string | null;
      };
      Update: {
        id?: string;
        email?: string;
        created_at?: string | null;
        created_by?: string | null;
        reason?: string | null;
        is_active?: boolean | null;
        deactivated_at?: string | null;
        deactivated_reason?: string | null;
      };
      Relationships: [];
    };
    modules: {
      Row: {
        id: string;
        created_at: string | null;
        updated_at: string | null;
        code: string;
        name: string;
        description: string | null;
        category: 'sales' | 'admin' | 'monitoring' | 'settings';
        icon: string | null;
        route: string | null;
        requires_approval: boolean | null;
        is_active: boolean | null;
        created_by: string | null;
      };
      Insert: {
        id?: string;
        created_at?: string | null;
        updated_at?: string | null;
        code: string;
        name: string;
        description?: string | null;
        category: 'sales' | 'admin' | 'monitoring' | 'settings';
        icon?: string | null;
        route?: string | null;
        requires_approval?: boolean | null;
        is_active?: boolean | null;
        created_by?: string | null;
      };
      Update: {
        id?: string;
        created_at?: string | null;
        updated_at?: string | null;
        code?: string;
        name?: string;
        description?: string | null;
        category?: 'sales' | 'admin' | 'monitoring' | 'settings';
        icon?: string | null;
        route?: string | null;
        requires_approval?: boolean | null;
        is_active?: boolean | null;
        created_by?: string | null;
      };
      Relationships: [];
    };
    permission_audit: {
      Row: {
        id: string;
        created_at: string | null;
        action_type: 'grant' | 'revoke' | 'modify' | 'expire';
        target_type: string;
        target_id: string;
        user_id: string | null;
        module_id: string | null;
        role_id: string | null;
        old_value: Json | null;
        new_value: Json | null;
        modified_by: string | null;
        reason: string | null;
      };
      Insert: {
        id?: string;
        created_at?: string | null;
        action_type: 'grant' | 'revoke' | 'modify' | 'expire';
        target_type: string;
        target_id: string;
        user_id?: string | null;
        module_id?: string | null;
        role_id?: string | null;
        old_value?: Json | null;
        new_value?: Json | null;
        modified_by?: string | null;
        reason?: string | null;
      };
      Update: {
        id?: string;
        created_at?: string | null;
        action_type?: 'grant' | 'revoke' | 'modify' | 'expire';
        target_type?: string;
        target_id?: string;
        user_id?: string | null;
        module_id?: string | null;
        role_id?: string | null;
        old_value?: Json | null;
        new_value?: Json | null;
        modified_by?: string | null;
        reason?: string | null;
      };
      Relationships: [];
    };
    role_modules: {
      Row: {
        id: string;
        created_at: string | null;
        role_id: string;
        module_id: string;
        can_view: boolean | null;
        can_create: boolean | null;
        can_edit: boolean | null;
        can_delete: boolean | null;
        can_approve: boolean | null;
      };
      Insert: {
        id?: string;
        created_at?: string | null;
        role_id: string;
        module_id: string;
        can_view?: boolean | null;
        can_create?: boolean | null;
        can_edit?: boolean | null;
        can_delete?: boolean | null;
        can_approve?: boolean | null;
      };
      Update: {
        id?: string;
        created_at?: string | null;
        role_id?: string;
        module_id?: string;
        can_view?: boolean | null;
        can_create?: boolean | null;
        can_edit?: boolean | null;
        can_delete?: boolean | null;
        can_approve?: boolean | null;
      };
      Relationships: [];
    };
    roles: {
      Row: {
        id: string;
        created_at: string | null;
        updated_at: string | null;
        code: string;
        name: string;
        description: string | null;
        is_system_role: boolean | null;
        hierarchy_level: number;
        is_active: boolean | null;
        created_by: string | null;
      };
      Insert: {
        id?: string;
        created_at?: string | null;
        updated_at?: string | null;
        code: string;
        name: string;
        description?: string | null;
        is_system_role?: boolean | null;
        hierarchy_level: number;
        is_active?: boolean | null;
        created_by?: string | null;
      };
      Update: {
        id?: string;
        created_at?: string | null;
        updated_at?: string | null;
        code?: string;
        name?: string;
        description?: string | null;
        is_system_role?: boolean | null;
        hierarchy_level?: number;
        is_active?: boolean | null;
        created_by?: string | null;
      };
      Relationships: [];
    };
    user_modules: {
      Row: {
        id: string;
        created_at: string | null;
        updated_at: string | null;
        user_id: string;
        module_id: string;
        can_view: boolean | null;
        can_create: boolean | null;
        can_edit: boolean | null;
        can_delete: boolean | null;
        can_approve: boolean | null;
        reason: string | null;
        granted_by: string | null;
        expires_at: string | null;
      };
      Insert: {
        id?: string;
        created_at?: string | null;
        updated_at?: string | null;
        user_id: string;
        module_id: string;
        can_view?: boolean | null;
        can_create?: boolean | null;
        can_edit?: boolean | null;
        can_delete?: boolean | null;
        can_approve?: boolean | null;
        reason?: string | null;
        granted_by?: string | null;
        expires_at?: string | null;
      };
      Update: {
        id?: string;
        created_at?: string | null;
        updated_at?: string | null;
        user_id?: string;
        module_id?: string;
        can_view?: boolean | null;
        can_create?: boolean | null;
        can_edit?: boolean | null;
        can_delete?: boolean | null;
        can_approve?: boolean | null;
        reason?: string | null;
        granted_by?: string | null;
        expires_at?: string | null;
      };
      Relationships: [];
    };
    user_roles: {
      Row: {
        id: string;
        created_at: string | null;
        user_id: string;
        role_id: string;
        assigned_by: string | null;
        reason: string | null;
      };
      Insert: {
        id?: string;
        created_at?: string | null;
        user_id: string;
        role_id: string;
        assigned_by?: string | null;
        reason?: string | null;
      };
      Update: {
        id?: string;
        created_at?: string | null;
        user_id?: string;
        role_id?: string;
        assigned_by?: string | null;
        reason?: string | null;
      };
      Relationships: [];
    };
  };
  Views: {
    [_ in never]: never;
  };
  Functions: {
    [_ in never]: never;
  };
  Enums: {
    [_ in never]: never;
  };
  CompositeTypes: {
    [_ in never]: never;
  };
};

export type Db = GeneratedDatabase & {
  admin: AdminSchema;
};

export type PublicRow<T extends keyof Db['public']['Tables']> = Db['public']['Tables'][T]['Row'];
export type PublicInsert<T extends keyof Db['public']['Tables']> = Db['public']['Tables'][T]['Insert'];
export type PublicUpdate<T extends keyof Db['public']['Tables']> = Db['public']['Tables'][T]['Update'];

export type AdminRow<T extends keyof Db['admin']['Tables']> = Db['admin']['Tables'][T]['Row'];
export type AdminInsert<T extends keyof Db['admin']['Tables']> = Db['admin']['Tables'][T]['Insert'];
export type AdminUpdate<T extends keyof Db['admin']['Tables']> = Db['admin']['Tables'][T]['Update'];

export type UserRoleValue = Db['public']['Enums']['user_role'];
export type UserState = Db['public']['Enums'];  

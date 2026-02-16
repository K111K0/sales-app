-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE admin.full_admin_users (
  id uuid NOT NULL,
  email character varying NOT NULL UNIQUE CHECK (email::text ~ '^\S+@\S+\.\S+$'::text),
  created_at timestamp with time zone DEFAULT now(),
  created_by character varying DEFAULT 'system'::character varying,
  reason text,
  is_active boolean DEFAULT true,
  deactivated_at timestamp with time zone,
  deactivated_reason text,
  CONSTRAINT full_admin_users_pkey PRIMARY KEY (id)
);
CREATE TABLE admin.modules (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  code character varying NOT NULL UNIQUE,
  name character varying NOT NULL,
  description text,
  category character varying NOT NULL CHECK (category::text = ANY (ARRAY['sales'::character varying, 'admin'::character varying, 'monitoring'::character varying, 'settings'::character varying]::text[])),
  icon character varying,
  route character varying,
  requires_approval boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_by uuid,
  CONSTRAINT modules_pkey PRIMARY KEY (id),
  CONSTRAINT modules_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE admin.permission_audit (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  action_type character varying NOT NULL CHECK (action_type::text = ANY (ARRAY['grant'::character varying, 'revoke'::character varying, 'modify'::character varying, 'expire'::character varying]::text[])),
  target_type character varying NOT NULL,
  target_id uuid NOT NULL,
  user_id uuid,
  module_id uuid,
  role_id uuid,
  old_value jsonb,
  new_value jsonb,
  modified_by uuid,
  reason text,
  CONSTRAINT permission_audit_pkey PRIMARY KEY (id),
  CONSTRAINT permission_audit_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT permission_audit_module_id_fkey FOREIGN KEY (module_id) REFERENCES admin.modules(id),
  CONSTRAINT permission_audit_role_id_fkey FOREIGN KEY (role_id) REFERENCES admin.roles(id),
  CONSTRAINT permission_audit_modified_by_fkey FOREIGN KEY (modified_by) REFERENCES auth.users(id)
);
CREATE TABLE admin.role_modules (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  role_id uuid NOT NULL,
  module_id uuid NOT NULL,
  can_view boolean DEFAULT true,
  can_create boolean DEFAULT false,
  can_edit boolean DEFAULT false,
  can_delete boolean DEFAULT false,
  can_approve boolean DEFAULT false,
  CONSTRAINT role_modules_pkey PRIMARY KEY (id),
  CONSTRAINT role_modules_role_id_fkey FOREIGN KEY (role_id) REFERENCES admin.roles(id),
  CONSTRAINT role_modules_module_id_fkey FOREIGN KEY (module_id) REFERENCES admin.modules(id)
);
CREATE TABLE admin.roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  code character varying NOT NULL UNIQUE,
  name character varying NOT NULL,
  description text,
  is_system_role boolean DEFAULT false,
  hierarchy_level integer NOT NULL CHECK (hierarchy_level >= 10 AND hierarchy_level <= 100),
  is_active boolean DEFAULT true,
  created_by uuid,
  CONSTRAINT roles_pkey PRIMARY KEY (id),
  CONSTRAINT roles_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE admin.user_modules (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  user_id uuid NOT NULL,
  module_id uuid NOT NULL,
  can_view boolean,
  can_create boolean,
  can_edit boolean,
  can_delete boolean,
  can_approve boolean,
  reason character varying,
  granted_by uuid,
  expires_at timestamp with time zone,
  CONSTRAINT user_modules_pkey PRIMARY KEY (id),
  CONSTRAINT user_modules_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT user_modules_module_id_fkey FOREIGN KEY (module_id) REFERENCES admin.modules(id),
  CONSTRAINT user_modules_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES auth.users(id)
);
CREATE TABLE admin.user_roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  assigned_by uuid,
  reason character varying,
  CONSTRAINT user_roles_pkey PRIMARY KEY (id),
  CONSTRAINT user_roles_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES auth.users(id),
  CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES admin.roles(id)
);
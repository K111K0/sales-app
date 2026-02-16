/**
 * COMPREHENSIVE SQL SCHEMA FOR DhyafaTech Management
 * Contains all necessary tables for:
 * - Customer assignments with history
 * - Target management and KPIs
 * - User activity monitoring
 * - Roles & permissions RBAC
 * - Quotations and products
 * - Location tracking and analytics
 * 
 * Created: 2026-02-14
 * Author: System Admin
 */

-- ============================================================================
-- ADMIN SCHEMA TABLES (for RBAC - Role Based Access Control)
-- ============================================================================

-- Create admin schema if not exists
CREATE SCHEMA IF NOT EXISTS admin;

-- Admin Roles
CREATE TABLE IF NOT EXISTS admin.roles (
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

-- Admin Modules (system features/pages)
CREATE TABLE IF NOT EXISTS admin.modules (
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

-- Role to Module Permissions Mapping
CREATE TABLE IF NOT EXISTS admin.role_modules (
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
  CONSTRAINT role_modules_unique UNIQUE(role_id, module_id),
  CONSTRAINT role_modules_role_id_fkey FOREIGN KEY (role_id) REFERENCES admin.roles(id) ON DELETE CASCADE,
  CONSTRAINT role_modules_module_id_fkey FOREIGN KEY (module_id) REFERENCES admin.modules(id) ON DELETE CASCADE
);

-- User to Role Mapping
CREATE TABLE IF NOT EXISTS admin.user_roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  assigned_by uuid,
  reason character varying,
  CONSTRAINT user_roles_pkey PRIMARY KEY (id),
  CONSTRAINT user_roles_unique UNIQUE(user_id, role_id),
  CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES admin.roles(id) ON DELETE CASCADE,
  CONSTRAINT user_roles_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES auth.users(id)
);

-- User Module Permissions (override role defaults)
CREATE TABLE IF NOT EXISTS admin.user_modules (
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
  CONSTRAINT user_modules_unique UNIQUE(user_id, module_id),
  CONSTRAINT user_modules_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT user_modules_module_id_fkey FOREIGN KEY (module_id) REFERENCES admin.modules(id) ON DELETE CASCADE,
  CONSTRAINT user_modules_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES auth.users(id)
);

-- Permission Audit Trail
CREATE TABLE IF NOT EXISTS admin.permission_audit (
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

-- Full Admin Users
CREATE TABLE IF NOT EXISTS admin.full_admin_users (
  id uuid NOT NULL,
  email character varying NOT NULL UNIQUE CHECK (email::text ~ '^\S+@\S+\.\S+$'::text),
  created_at timestamp with time zone DEFAULT now(),
  created_by character varying DEFAULT 'system'::character varying,
  reason text,
  is_active boolean DEFAULT true,
  deactivated_at timestamp with time zone,
  deactivated_reason text,
  CONSTRAINT full_admin_users_pkey PRIMARY KEY (id),
  CONSTRAINT full_admin_users_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- ============================================================================
-- PUBLIC SCHEMA TABLES - ENHANCED
-- ============================================================================

-- Customer Assignment History & Audit Log
CREATE TABLE IF NOT EXISTS public.customer_assignments_log (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  customer_id text NOT NULL,
  customer_name text,
  assignee_email_old text,
  assignee_email_new text,
  call_assignee_email_old text,
  call_assignee_email_new text,
  assigned_by uuid,
  assigned_by_name text,
  reason text,
  source text DEFAULT 'manual'::text,
  CONSTRAINT customer_assignments_log_pkey PRIMARY KEY (id),
  CONSTRAINT customer_assignments_log_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES auth.users(id)
);

-- User Activity Summary (Daily, Weekly, Monthly)
CREATE TABLE IF NOT EXISTS public.user_activity_summary (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  user_id uuid NOT NULL,
  summary_date date NOT NULL,
  period_type text NOT NULL CHECK (period_type::text = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text]::text[])),
  visits_count integer DEFAULT 0,
  calls_count integer DEFAULT 0,
  quotations_count integer DEFAULT 0,
  orders_count integer DEFAULT 0,
  revenue numeric DEFAULT 0,
  first_activity_at timestamp with time zone,
  last_activity_at timestamp with time zone,
  location_bypasses_count integer DEFAULT 0,
  is_online boolean DEFAULT false,
  total_duration_seconds integer DEFAULT 0,
  CONSTRAINT user_activity_summary_pkey PRIMARY KEY (id),
  CONSTRAINT user_activity_summary_unique UNIQUE(user_id, summary_date, period_type),
  CONSTRAINT user_activity_summary_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- KPI Definitions (Flexible KPI system)
CREATE TABLE IF NOT EXISTS public.kpi_definitions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  code character varying NOT NULL UNIQUE,
  name character varying NOT NULL,
  description text,
  type text NOT NULL CHECK (type::text = ANY (ARRAY['visits'::text, 'calls'::text, 'quotations'::text, 'revenue'::text, 'orders'::text, 'custom'::text]::text[])),
  unit character varying NOT NULL,
  formula text,
  is_active boolean DEFAULT true,
  created_by uuid,
  CONSTRAINT kpi_definitions_pkey PRIMARY KEY (id),
  CONSTRAINT kpi_definitions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);

-- Enhanced Targets Table with KPI Support
CREATE TABLE IF NOT EXISTS public.targets_kpis (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  target_id uuid NOT NULL,
  kpi_id uuid NOT NULL,
  target_value numeric NOT NULL,
  actual_value numeric DEFAULT 0,
  achieved boolean DEFAULT false,
  CONSTRAINT targets_kpis_pkey PRIMARY KEY (id),
  CONSTRAINT targets_kpis_unique UNIQUE(target_id, kpi_id),
  CONSTRAINT targets_kpis_target_id_fkey FOREIGN KEY (target_id) REFERENCES public.targets(id) ON DELETE CASCADE,
  CONSTRAINT targets_kpis_kpi_id_fkey FOREIGN KEY (kpi_id) REFERENCES public.kpi_definitions(id) ON DELETE CASCADE
);

-- Location Bypass Events (for geofence override tracking)
CREATE TABLE IF NOT EXISTS public.location_bypass_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  user_id uuid NOT NULL,
  customer_id text,
  bypass_reason text,
  location_data jsonb,
  approved_by uuid,
  is_suspicious boolean DEFAULT false,
  severity text CHECK (severity::text = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text]::text[])),
  CONSTRAINT location_bypass_events_pkey PRIMARY KEY (id),
  CONSTRAINT location_bypass_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT location_bypass_events_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES auth.users(id)
);

-- Quotation Templates
CREATE TABLE IF NOT EXISTS public.quotation_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid NOT NULL,
  name character varying NOT NULL,
  description text,
  template_products jsonb NOT NULL,
  discount_percent numeric DEFAULT 0,
  tax_percent numeric DEFAULT 0,
  is_active boolean DEFAULT true,
  CONSTRAINT quotation_templates_pkey PRIMARY KEY (id),
  CONSTRAINT quotation_templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);

-- Quotation Requests (Trackable quotation history)
CREATE TABLE IF NOT EXISTS public.quotation_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid NOT NULL,
  customer_id text,
  customer_name text,
  customer_email text,
  total_amount numeric NOT NULL,
  discount_amount numeric DEFAULT 0,
  tax_amount numeric DEFAULT 0,
  final_amount numeric NOT NULL,
  status text NOT NULL DEFAULT 'draft'::text CHECK (status::text = ANY (ARRAY['draft'::text, 'sent'::text, 'viewed'::text, 'accepted'::text, 'rejected'::text, 'expired'::text]::text[])),
  valid_until timestamp with time zone,
  products jsonb NOT NULL,
  notes text,
  template_id uuid,
  CONSTRAINT quotation_requests_pkey PRIMARY KEY (id),
  CONSTRAINT quotation_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id),
  CONSTRAINT quotation_requests_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.quotation_templates(id) ON DELETE SET NULL
);

-- Product Catalog Enhancement
CREATE TABLE IF NOT EXISTS public.product_categorization (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  product_id text NOT NULL,
  category text,
  subcategory text,
  vendor_id text,
  is_available boolean DEFAULT true,
  stock_level integer DEFAULT 0,
  last_updated timestamp with time zone DEFAULT now(),
  CONSTRAINT product_categorization_pkey PRIMARY KEY (id),
  CONSTRAINT product_categorization_unique UNIQUE(product_id, vendor_id)
);

-- System Activity Audit
CREATE TABLE IF NOT EXISTS public.system_activity_audit (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  user_id uuid,
  user_name text,
  action text NOT NULL,
  module text,
  resource_type text,
  resource_id text,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  user_agent text,
  status text DEFAULT 'success'::text,
  error_message text,
  CONSTRAINT system_activity_audit_pkey PRIMARY KEY (id),
  CONSTRAINT system_activity_audit_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Daily Metrics Cache (for performance optimization)
CREATE TABLE IF NOT EXISTS public.daily_metrics_cache (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT now(),
  cache_date date NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  visits_count integer DEFAULT 0,
  calls_count integer DEFAULT 0,
  quotations_count integer DEFAULT 0,
  target_visits integer DEFAULT 0,
  target_calls integer DEFAULT 0,
  target_quotations integer DEFAULT 0,
  completion_percent integer DEFAULT 0,
  CONSTRAINT daily_metrics_cache_pkey PRIMARY KEY (id),
  CONSTRAINT daily_metrics_cache_unique UNIQUE(cache_date, user_id),
  CONSTRAINT daily_metrics_cache_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_customer_assignments_log_customer_id ON public.customer_assignments_log(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_assignments_log_created_at ON public.customer_assignments_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_assignments_log_assigned_by ON public.customer_assignments_log(assigned_by);

CREATE INDEX IF NOT EXISTS idx_user_activity_summary_user_id ON public.user_activity_summary(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_summary_date ON public.user_activity_summary(summary_date DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_summary_period ON public.user_activity_summary(period_type);

CREATE INDEX IF NOT EXISTS idx_location_bypass_events_user_id ON public.location_bypass_events(user_id);
CREATE INDEX IF NOT EXISTS idx_location_bypass_events_created_at ON public.location_bypass_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_location_bypass_events_suspicious ON public.location_bypass_events(is_suspicious);

CREATE INDEX IF NOT EXISTS idx_quotation_requests_created_by ON public.quotation_requests(created_by);
CREATE INDEX IF NOT EXISTS idx_quotation_requests_status ON public.quotation_requests(status);
CREATE INDEX IF NOT EXISTS idx_quotation_requests_customer_id ON public.quotation_requests(customer_id);

CREATE INDEX IF NOT EXISTS idx_system_activity_audit_user_id ON public.system_activity_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_system_activity_audit_created_at ON public.system_activity_audit(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_activity_audit_action ON public.system_activity_audit(action);

CREATE INDEX IF NOT EXISTS idx_daily_metrics_cache_user_id ON public.daily_metrics_cache(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_metrics_cache_date ON public.daily_metrics_cache(cache_date DESC);

CREATE INDEX IF NOT EXISTS idx_admin_roles_active ON admin.roles(is_active);
CREATE INDEX IF NOT EXISTS idx_admin_modules_active ON admin.modules(is_active, category);
CREATE INDEX IF NOT EXISTS idx_admin_user_roles_user_id ON admin.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_user_modules_user_id ON admin.user_modules(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_user_modules_expires ON admin.user_modules(expires_at) WHERE expires_at IS NOT NULL;

-- ============================================================================
-- RLS POLICIES (Row Level Security)
-- ============================================================================

-- These need to be run by SUPERUSER or proper admin
-- Enable RLS on new tables
ALTER TABLE IF EXISTS public.customer_assignments_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_activity_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.location_bypass_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.quotation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.quotation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.system_activity_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.daily_metrics_cache ENABLE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS admin.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admin.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admin.role_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admin.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admin.user_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admin.permission_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admin.full_admin_users ENABLE ROW LEVEL SECURITY;

-- User can view their own activity
CREATE POLICY IF NOT EXISTS user_activity_summary_self ON public.user_activity_summary
  FOR SELECT USING (auth.uid() = user_id);

-- User can view their own quotation requests
CREATE POLICY IF NOT EXISTS quotation_requests_self ON public.quotation_requests
  FOR SELECT USING (auth.uid() = created_by);

-- Admin can view all system activity
CREATE POLICY IF NOT EXISTS system_activity_audit_admin ON public.system_activity_audit
  FOR SELECT USING (auth.role() = 'admin' OR auth.role() = 'full_admin');

-- ============================================================================
-- SAMPLE DATA / MIGRATIONS REFERENCE
-- ============================================================================

-- NOTE: Use these as reference for initial setup
-- INSERT INTO admin.roles (code, name, hierarchy_level) VALUES ('ADMIN', 'Administrator', 100);
-- INSERT INTO admin.roles (code, name, hierarchy_level) VALUES ('MANAGER', 'Manager', 70);
-- INSERT INTO admin.roles (code, name, hierarchy_level) VALUES ('SUPERVISOR', 'Supervisor', 50);
-- INSERT INTO admin.roles (code, name, hierarchy_level) VALUES ('SALES_REP', 'Sales Representative', 30);

-- INSERT INTO admin.modules (code, name, category, route) VALUES ('DASHBOARD', 'Dashboard', 'admin', '/admin/dashboard');
-- INSERT INTO admin.modules (code, name, category, route) VALUES ('CUSTOMER_ASSIGNMENTS', 'Customer Assignments', 'admin', '/admin/assignments');
-- INSERT INTO admin.modules (code, name, category, route) VALUES ('TARGETS', 'Targets Management', 'admin', '/admin/targets');
-- INSERT INTO admin.modules (code, name, category, route) VALUES ('USERS_ACTIVITY', 'Users Activity', 'monitoring', '/admin/activity');
-- INSERT INTO admin.modules (code, name, category, route) VALUES ('ROLES_PERMISSIONS', 'Roles & Permissions', 'settings', '/admin/roles');
-- INSERT INTO admin.modules (code, name, category, route) VALUES ('QUOTATION_GENERATOR', 'Quotation Generator', 'sales', '/admin/quotations');
-- INSERT INTO admin.modules (code, name, category, route) VALUES ('CONTROL_CENTER', 'Control Center', 'admin', '/admin/control');

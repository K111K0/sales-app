-- ============================================================================
-- RLS Policies for customers_import Table
-- ============================================================================
-- This script enables Row Level Security (RLS) on the customers_import table
-- with policies that:
-- 1. Allow authenticated users to READ all customers (filtering per assignee is 
--    handled in application code in services/api.ts)
-- 2. Ensure only admins can INSERT/UPDATE/DELETE customer records
-- 3. Enforce admin role check: admin, manager, supervisor, or full_admin
--
-- IMPORTANT: The filtering by assignee email is handled in the application code
-- in services/api.ts - the database RLS simply ensures authentication-level access
--
-- To apply: Run this in Supabase SQL Editor
-- ============================================================================

-- Step 1: Check current RLS status
-- This should show rowsecurity = true if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'customers_import';

-- Step 2: Enable RLS on customers_import table
-- If already enabled, this is idempotent
ALTER TABLE public.customers_import ENABLE ROW LEVEL SECURITY;

-- Step 3: Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "customers_read_all" ON public.customers_import;
DROP POLICY IF EXISTS "customers_write_admin" ON public.customers_import;
DROP POLICY IF EXISTS "admins_all_customers" ON public.customers_import;
DROP POLICY IF EXISTS "users_assigned_customers" ON public.customers_import;
DROP POLICY IF EXISTS "admin_insert_customers" ON public.customers_import;
DROP POLICY IF EXISTS "admin_update_customers" ON public.customers_import;
DROP POLICY IF EXISTS "admin_delete_customers" ON public.customers_import;

-- Step 4: CREATE POLICY - Allow all authenticated users to READ
-- The application code (services/api.ts) handles filtering by assignee email
-- The database ensures only authenticated users can access this reference table
CREATE POLICY "customers_read_all"
ON public.customers_import
FOR SELECT
USING (auth.role() = 'authenticated');

-- Step 5: CREATE POLICY - Allow INSERT for admins only
-- Admins can assign/import customers
CREATE POLICY "customers_insert_admin"
ON public.customers_import
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'manager', 'full_admin')
  )
);

-- Step 6: CREATE POLICY - Allow UPDATE for admins only
-- Admins can edit customer assignment fields (assignee, call_assignee)
CREATE POLICY "customers_update_admin"
ON public.customers_import
FOR UPDATE
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'manager', 'full_admin')
  )
);

-- Step 7: CREATE POLICY - Allow DELETE for admins only (full_admin and admin roles)
CREATE POLICY "customers_delete_admin"
ON public.customers_import
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role IN ('admin', 'full_admin')
  )
);

-- Step 8: Verify RLS is enabled
-- You should see: tablename = customers_import, rowsecurity = true (t)
SELECT 
  tablename, 
  rowsecurity,
'RLS enabled' as status
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'customers_import';

-- Step 9: Verify all policies are created
-- You should see 4 policies: customers_read_all, customers_insert_admin, customers_update_admin, customers_delete_admin
SELECT 
  schemaname, 
  tablename, 
  policyname, 
  permissive, 
  quals,
  with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'customers_import'
ORDER BY policyname;

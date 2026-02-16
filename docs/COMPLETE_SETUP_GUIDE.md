# Dhyafatech Management - Complete Setup & Troubleshooting Guide

## 🔴 CRITICAL: Database Setup Instructions

### Step 1: Backup Your Current Database
1. Go to https://app.supabase.com
2. Select your project
3. Click "Settings" → "Backup Management"
4. Click "Create backup now" (optional but recommended)

### Step 2: Run Consolidated Schema (RECOMMENDED)
**This is the clean, single-source-of-truth schema that fixes all conflicts**

1. Go to **SQL Editor** in Supabase
2. Create a new query
3. Copy entire content from `CONSOLIDATED_SCHEMA.sql` 
4. Paste into SQL editor
5. Click **Run**
6. Wait for completion (should show no errors)

**Result:** All tables, RLS policies, triggers created correctly

### Step 3: (OPTIONAL) Run Admin Schema for Advanced Features
**Only if you need admin dashboard with role-based access control**

1. Go to **SQL Editor**
2. Copy entire content from `ADMIN_SCHEMA.sql`
3. Paste and run
4. **Note:** This is optional - core app works without it

### Step 4: Configure Environment Variables
1. Create or open `.env.local` file in project root
2. Add these lines (replace with YOUR credentials):
```
VITE_SUPABASE_URL=https://your-project-name.supabase.co
VITE_SUPABASE_KEY=your_anon_key_here
```

3. Find your credentials in Supabase:
   - Go to **Settings** → **API**
   - Copy "Project URL" → paste in VITE_SUPABASE_URL
   - Copy "anon public key" → paste in VITE_SUPABASE_KEY

4. **IMPORTANT:** Never commit `.env.local` to git (already in .gitignore)

### Step 5: Make Yourself Admin (Optional)
1. Get your Supabase user ID:
   - Go to **Authentication** → **Users**
   - Click your user
   - Copy the ID (long UUID string)

2. In SQL Editor, run:
```sql
UPDATE public.profiles 
SET role = 'admin' 
WHERE id = 'paste-your-user-id-here';
```

3. Restart your app - you'll now have admin access

### Step 6: Verify Setup in App
1. Start your dev server: `npm run dev`
2. Open browser console: `F12` or `Ctrl+Shift+J`
3. Look for these success messages:
   ```
   ✅ Supabase client initialized
   📍 Project: your-project-name
   ✅ Session found, initializing user profile...
   ✅ Profile loaded successfully
   ```

4. **Any red ❌ errors** should now be minimal

---

## 🔧 Troubleshooting Common Issues

### ❌ "Supabase credentials are missing"
**Cause:** `.env.local` not found or variables not set

**Fix:**
1. Create `.env.local` in project root (same folder as `package.json`)
2. Add:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_KEY=eyJh...
```
3. Restart dev server: `npm run dev`

---

### ❌ "RLS Policy Error: customers_import..."
**Cause:** Table has RLS enabled but missing policies

**Fix:**
1. Go to Supabase SQL Editor
2. Run:
```sql
CREATE POLICY if not exists "Authenticated users can view customers"
ON public.customers_import FOR SELECT
USING (auth.role() = 'authenticated');
```

---

### ❌ "Failed to fetch customers" or "No customers found"
**Cause:** Customer data not imported yet

**Fix:**
1. You need to import customer CSV data into `customers_import` table
2. In Supabase:
   - Go to **Table Editor**
   - Click **customers_import**
   - Click **Insert** → **Insert from CSV**
   - Upload your customer CSV file
3. Restart app

**CSV Format Required:**
- Column: `customer_name`
- Column: `phone_number`
- Column: `city`
- Column: `customer_location` (optional, format: "lat,lng")
- Column: `class` (optional, values: A, B, C, D, E)

---

### ❌ "Users can view own profile" or similar auth errors
**Cause:** RLS policies blocking access (likely wrong schema)

**Fix:**
1. Go to Supabase **Table Editor**
2. For each table (profiles, visits, calls_submit, etc.):
   - Click table
   - Click **RLS** button (top right)
   - Delete conflicting policies
   - Re-run `CONSOLIDATED_SCHEMA.sql` to get fresh policies

---

### ❌ "Profile not found" after login
**Cause:** Trigger that creates profile failed

**Fix:**
1. In SQL Editor, check if trigger exists:
```sql
SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
```

2. If empty, re-run `CONSOLIDATED_SCHEMA.sql`

3. If trigger exists but profile still not created:
   - Manually create profile:
```sql
INSERT INTO public.profiles (id, full_name, role)
VALUES ('paste-your-user-id', 'Your Name', 'admin')
ON CONFLICT (id) DO NOTHING;
```

---

### ❌ "Failed to submit visit" or "Failed to submit call"
**Cause:** Missing `user_id` or RLS blocking insert

**Fix:**
1. Verify you're logged in (check store console logs)
2. Check RLS policy allows insert:
```sql
CREATE POLICY if not exists "Users can insert their own visits"
ON public.visits FOR INSERT
WITH CHECK (auth.uid() = user_id);
```

---

### ❌ Admin features not working
**Cause:** ADMIN_SCHEMA.sql not run, or using core API

**Fix:**
1. Run `ADMIN_SCHEMA.sql` in SQL Editor (optional)
2. Admin features are gracefully disabled if admin schema missing
3. Core app features still work perfectly

---

## 📊 Database Schema Overview

### Public Schema (Core - Always Required)
- `profiles` - User info and RBAC
- `customers_import` - Read-only customer master data
- `visits` - Visit records
- `calls_submit` - Call tracking
- `location_tracking` - GPS locations
- `targets` - Visit/call goals
- `audit_logs` - Activity logs

### Admin Schema (Optional Advanced Features)
- `modules` - Feature definitions
- `roles` - Role definitions
- `role_modules` - What each role can access
- `user_modules` - User-specific overrides
- `full_admin_users` - Super admin whitelist
- `permission_audit` - Permission change log

---

## 🔐 RLS Security Model

### Three-Tier Access Control

**1. Data Isolation (RLS)**
- Users only see their own visits/calls/locations
- Admins can see everything
- Customers_import is read-only for all authenticated users

**2. Feature Access**
- Roles: admin, manager, supervisor, sales_team
- Each role has different dashboard/features available

**3. Admin Schema Permissions**
- Full_admin: Complete system control
- Admin: User management + analytics
- Manager: Team supervision
- Supervisor: Team reports
- Sales_team: Personal dashboard only

---

## ✅ Verification Checklist

After setup, verify each step:

- [ ] `.env.local` exists with VITE_SUPABASE_* variables
- [ ] `npm run dev` starts without errors
- [ ] Browser console shows "✅ Supabase client initialized"
- [ ] Can sign up for account
- [ ] After signup, see "✅ Session found" in console
- [ ] Dashboard loads with customer data
- [ ] Can submit a visit
- [ ] Visit appears in history
- [ ] Admin features (if using admin schema) accessible
- [ ] No RLS errors in browser console

---

## 🚀 Next Steps

1. **Quick Start:** Run `CONSOLIDATED_SCHEMA.sql` + set `.env.local`
2. **Import Data:** Add customer CSV to `customers_import` table
3. **Test Auth:** Sign up with test account
4. **Test Features:** Submit visit, check in, make call
5. **Enable Admin:** (optional) Run `ADMIN_SCHEMA.sql` for admin dashboard

---

## 📞 Need Help?

### Check Browser Console (F12)
Most issues show detailed error messages here

### Enable Debug Logging
Add to `store.ts` for verbose output:
```typescript
localStorage.debug = '*';
```

### Check Supabase Logs
1. Go to Supabase Dashboard
2. Click **Logs** in left sidebar
3. Check for query errors

### Reset Everything (Nuclear Option)
```sql
-- In Supabase SQL Editor (CAUTION: Deletes all data)
DROP SCHEMA public CASCADE;
DROP SCHEMA admin CASCADE;
-- Then re-run CONSOLIDATED_SCHEMA.sql
```

---

## 📝 Schema Conflicts Resolved

### ✅ Fixed in This Update:
- Consolidated `supabase_schema.sql` and `ADMIN_SCHEMA.sql`
- Removed duplicate `handle_new_user()` function
- Fixed `customers_import` field types
- Standardized RLS policies across all tables
- Proper error handling for missing admin schema
- Added retry logic for profile creation
- Better environment variable validation
- Graceful degradation without admin schema

### ✅ What Works Now:
- Auth flow: signup → profile creation → data fetch
- All core features work independently
- Admin features are optional (app doesn't break if missing)
- Clear error messages for misconfiguration
- Automatic profile creation on user signup
- RLS policies consistent and correct

---

**Last Updated:** January 26, 2026
**Schema Version:** 2.0 (Consolidated & Unified)

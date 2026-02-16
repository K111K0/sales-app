# 🚨 URGENT: Fix Infinite Recursion Error

## The Problem
**Error**: `infinite recursion detected in policy for relation "profiles"`  
**Code**: `42P17`

This happens because RLS policies are checking the `profiles` table, which triggers the RLS policy check again, creating infinite recursion.

## ✅ The Fix

I've created **TWO fix files**:

### Option 1: Quick Fix (Recommended)
**File**: `FIX_INFINITE_RECURSION.sql`  
**Time**: 30 seconds

This is a targeted fix that only addresses the infinite recursion issue.

### Option 2: Complete Fix
**File**: `FIX_SUPABASE_ISSUES.sql`  
**Time**: 1 minute

This fixes all RLS issues including the infinite recursion.

## 🚀 How to Execute (Choose One)

### Method 1: Supabase Dashboard (Easiest)

1. **Open Supabase Dashboard**
   - Go to: https://app.supabase.com
   - Select project: `ehbdfyrswygyofrqcpcl`

2. **Open SQL Editor**
   - Click "SQL Editor" in left sidebar
   - Click "New query"

3. **Copy & Run**
   - Open `FIX_INFINITE_RECURSION.sql` (or `FIX_SUPABASE_ISSUES.sql`)
   - Copy ALL contents (Ctrl+A, Ctrl+C)
   - Paste into SQL Editor (Ctrl+V)
   - Click "Run" button

4. **Verify**
   - Should see "Success" message
   - Refresh your app
   - Errors should be gone!

### Method 2: Using MCP (If Available)

If you have Supabase MCP configured, you can ask:
- "Execute FIX_INFINITE_RECURSION.sql using MCP tools"

## 📋 What the Fix Does

1. ✅ **Drops problematic admin policies** that cause recursion
2. ✅ **Creates `is_admin_or_manager()` function** with `SECURITY DEFINER` and `SET search_path`
3. ✅ **Recreates admin policies** using the safe function
4. ✅ **Fixes INSERT policies** for profiles and targets
5. ✅ **Bypasses RLS** in the function to prevent recursion

## 🎯 Expected Results

After running the fix:
- ✅ No more "infinite recursion" errors
- ✅ Profiles can be fetched
- ✅ Visits can be loaded
- ✅ Calls can be loaded
- ✅ Targets can be accessed
- ✅ All API calls work

## ⚡ Quick Test

After running the SQL, refresh your app and check the console. You should see:
- ✅ No more 500 errors
- ✅ Profile loads successfully
- ✅ Data loads correctly

## 🔍 If Issues Persist

1. **Check Supabase Logs**
   - Dashboard > Logs > Postgres Logs
   - Look for any SQL errors

2. **Run Diagnostic**
   - Browser console: `diagnoseSupabase()`
   - Review the output

3. **Verify Function Exists**
   ```sql
   SELECT routine_name 
   FROM information_schema.routines 
   WHERE routine_schema = 'public' 
   AND routine_name = 'is_admin_or_manager';
   ```

## ✨ Ready to Fix!

The SQL is ready. Just copy `FIX_INFINITE_RECURSION.sql` into Supabase SQL Editor and run it. The infinite recursion will be fixed immediately!

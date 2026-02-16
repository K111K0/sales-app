# Supabase 500 Error Diagnostics & Fixes

## 🔍 Problem
All Supabase API calls are returning 500 errors, making it impossible to:
- Fetch user profiles
- Load visits and calls
- Access targets
- Create audit logs
- Track locations

## ✅ Changes Made

### 1. Enhanced Error Logging
**File: `services/api.ts`**

Added a comprehensive `logSupabaseError()` helper function that logs:
- Full error message
- Error code (PGRST codes)
- Error details and hints
- HTTP status codes
- Contextual information
- Helpful solutions based on error type

**Benefits:**
- You'll now see the **actual Supabase error messages** instead of just "500"
- Error codes help identify the root cause (RLS, missing tables, etc.)
- Suggested solutions appear automatically

### 2. Updated All API Functions
All API functions now use the improved error logging:
- `fetchUserProfile()`
- `fetchCustomers()`
- `fetchUserTargets()`
- `fetchVisits()`
- `fetchCalls()`
- `submitVisit()`
- `submitCall()`
- `trackLocation()`
- `createAuditLog()`
- `fetchAuditLogs()`

### 3. Diagnostic Utility
**File: `utils/diagnose-supabase.ts`**

A comprehensive diagnostic tool that checks:
- ✅ Supabase connection
- ✅ Authentication status
- ✅ Table existence and accessibility
- ✅ RLS policy issues
- ✅ Profile access

**How to use:**
1. Open your browser console (F12)
2. Type: `diagnoseSupabase()`
3. Press Enter
4. Review the detailed report

## 🔧 Next Steps

### Step 1: Check the Console
After refreshing the app, check the browser console. You should now see detailed error messages like:

```
❌ Supabase Error [fetchUserProfile]: {
  operation: "fetchUserProfile",
  message: "new row violates row-level security policy",
  code: "PGRST301",
  ...
}
🔒 RLS Policy Error: Row Level Security is blocking this operation.
💡 Solution: Check your RLS policies in Supabase Dashboard > Authentication > Policies
```

### Step 2: Run Diagnostics
In the browser console, run:
```javascript
diagnoseSupabase()
```

This will:
- Test all database connections
- Check if tables exist
- Verify RLS policies
- Provide specific solutions for each issue

### Step 3: Common Issues & Solutions

#### Issue: "Table does not exist" (PGRST204)
**Solution:**
1. Go to Supabase Dashboard > SQL Editor
2. Copy the contents of `supabase_schema.sql`
3. Paste and run it
4. Verify tables were created

#### Issue: "Row-level security policy" (PGRST301)
**Solution:**
1. Go to Supabase Dashboard > Authentication > Policies
2. Check each table has proper policies
3. Verify policies allow authenticated users to:
   - SELECT their own rows
   - INSERT their own rows
   - UPDATE their own rows

#### Issue: "Permission denied" or 500 errors
**Possible causes:**
1. **RLS policies have SQL errors**
   - Check Supabase Dashboard > Logs > Postgres Logs
   - Look for SQL syntax errors in policies

2. **Missing database trigger**
   - The `handle_new_user()` trigger might not exist
   - Run the trigger creation SQL from `supabase_schema.sql`

3. **Database connection issues**
   - Check Supabase project status
   - Verify API keys are correct in `.env.local`

### Step 4: Verify Database Schema
Run this SQL in Supabase SQL Editor to check if tables exist:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

Expected tables:
- `profiles`
- `visits`
- `calls_submit`
- `targets`
- `location_tracking`
- `audit_logs`
- `customers_import`

### Step 5: Check RLS Policies
Run this SQL to see all RLS policies:

```sql
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

## 📋 Error Code Reference

| Code | Meaning | Solution |
|------|---------|----------|
| PGRST204 | Table/view does not exist | Run schema SQL |
| PGRST301 | RLS policy violation | Check/update RLS policies |
| PGRST116 | No rows returned (normal) | Use `.maybeSingle()` |
| 500 | Server error | Check Postgres logs in Supabase Dashboard |

## 🎯 Quick Fix Checklist

- [ ] Check browser console for detailed error messages
- [ ] Run `diagnoseSupabase()` in console
- [ ] Verify all tables exist in Supabase
- [ ] Check RLS policies are correct
- [ ] Verify database triggers exist
- [ ] Check Supabase project status
- [ ] Verify `.env.local` has correct credentials

## 💡 Tips

1. **Always check the console first** - The new error logging will show exactly what's wrong
2. **Use the diagnostic tool** - It provides a comprehensive health check
3. **Check Supabase logs** - Dashboard > Logs > Postgres Logs shows server-side errors
4. **Test one table at a time** - Use the diagnostic tool to isolate issues

## 📞 Still Having Issues?

If errors persist after following these steps:

1. Share the console output (with the new detailed error messages)
2. Share the output from `diagnoseSupabase()`
3. Check Supabase Dashboard > Logs > Postgres Logs for server-side errors
4. Verify your Supabase project is active and not paused

The enhanced error logging should now make it much easier to identify and fix the root cause!

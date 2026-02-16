# Supabase 500 Error Fixes - Summary

## ✅ What I've Done

### 1. Enhanced Error Logging
- **File**: `services/api.ts`
- Added comprehensive `logSupabaseError()` function
- All API functions now log detailed error information
- You'll see actual error messages instead of just "500"

### 2. Created Diagnostic Utility
- **File**: `utils/diagnose-supabase.ts`
- Run `diagnoseSupabase()` in browser console
- Tests all database connections and identifies issues

### 3. Created SQL Fix Script
- **File**: `FIX_SUPABASE_ISSUES.sql`
- Comprehensive fix for RLS policy issues
- Fixes circular dependencies
- Creates safe admin check function
- Updates all policies correctly

### 4. Improved Store Error Handling
- **File**: `store.ts`
- Better error details in profile initialization
- More helpful error messages

## 🔧 Root Cause Analysis

The 500 errors are caused by:

1. **Circular RLS Policy Dependency**
   - Admin policies check `profiles` table to see if user is admin
   - But if you can't read `profiles`, you can't check if you're admin
   - This creates a circular dependency causing 500 errors

2. **Missing INSERT Policy on Profiles**
   - Users can't insert their own profiles
   - Trigger might fail silently
   - Profile creation fails, causing subsequent queries to fail

3. **Unsafe Admin Checks**
   - Direct `EXISTS` queries in RLS policies can fail
   - Need `SECURITY DEFINER` function for safe checks

## 🚀 How to Fix (Choose One Method)

### Method 1: Manual SQL Execution (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select project: `ehbdfyrswygyofrqcpcl`

2. **Open SQL Editor**
   - Click "SQL Editor" → "New query"

3. **Run Fix Script**
   - Open `FIX_SUPABASE_ISSUES.sql`
   - Copy entire contents
   - Paste into SQL Editor
   - Click "Run"

4. **Verify**
   - Check for errors in output
   - Refresh your app
   - Check browser console

### Method 2: Use MCP Tools (If Available)

If you have Supabase MCP server configured:

1. Ask Cursor: "Execute the SQL from FIX_SUPABASE_ISSUES.sql using MCP tools"
2. Or try: "Use MCP to run SQL fixes for my Supabase database"

**Note**: MCP tools may require:
- Supabase MCP server configured
- Proper authentication
- Project access permissions

## 📋 What the Fix Script Does

1. ✅ Fixes role column defaults
2. ✅ Adds INSERT policy for profiles
3. ✅ Creates `is_admin_or_manager()` function (SECURITY DEFINER)
4. ✅ Updates all admin policies to use safe function
5. ✅ Fixes targets table policies
6. ✅ Ensures customers_import policy exists
7. ✅ Updates handle_new_user() trigger
8. ✅ Grants proper permissions
9. ✅ Creates missing profiles for existing users

## 🎯 Expected Results

After running the fix:
- ✅ No more 500 errors
- ✅ `fetchUserProfile()` works
- ✅ `fetchVisits()` works
- ✅ `fetchCalls()` works
- ✅ `fetchUserTargets()` works
- ✅ `createAuditLog()` works
- ✅ All API calls succeed

## 🔍 Verification Steps

1. **Check Console**
   - Refresh app
   - Look for detailed error messages (if any remain)
   - Should see success messages

2. **Run Diagnostics**
   ```javascript
   diagnoseSupabase()
   ```
   - Should show all tables accessible
   - No errors in summary

3. **Test API Calls**
   - Profile should load
   - Visits should load
   - Calls should load
   - No 500 errors in network tab

## 📝 Files Created/Modified

### New Files:
- `FIX_SUPABASE_ISSUES.sql` - SQL fix script
- `MCP_FIX_INSTRUCTIONS.md` - MCP usage guide
- `SUPABASE_ERROR_DIAGNOSTICS.md` - Detailed diagnostics guide
- `utils/diagnose-supabase.ts` - Diagnostic utility

### Modified Files:
- `services/api.ts` - Enhanced error logging
- `store.ts` - Better error handling
- `index.tsx` - Added diagnostic import

## ⚠️ Important Notes

1. **Backup First**: Consider backing up your database before running the fix
2. **Test Environment**: If possible, test on a staging environment first
3. **Monitor Logs**: Check Supabase Dashboard > Logs after running fixes
4. **Error Messages**: The enhanced logging will show exact issues if any remain

## 🆘 If Issues Persist

1. **Check Supabase Logs**
   - Dashboard > Logs > Postgres Logs
   - Look for SQL errors

2. **Run Diagnostics**
   ```javascript
   diagnoseSupabase()
   ```
   - Share the output

3. **Check Error Messages**
   - Browser console will show detailed errors
   - Look for specific error codes

4. **Verify Schema**
   - Ensure all tables exist
   - Check RLS policies are correct

## 📞 Next Steps

1. **Run the SQL fix** (Method 1 or 2 above)
2. **Refresh your app**
3. **Check the console** for detailed error messages
4. **Run diagnostics** to verify fixes
5. **Test all features** to ensure everything works

The enhanced error logging will make it much easier to identify any remaining issues!

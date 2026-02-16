# Using MCP to Fix Supabase Issues

## Quick Fix Instructions

### Option 1: Use MCP Tools (If Available)

If you have Supabase MCP server configured, you can run:

```javascript
// In Cursor, try asking:
"Execute the SQL from FIX_SUPABASE_ISSUES.sql in my Supabase database using MCP tools"
```

### Option 2: Manual Fix (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select your project: `ehbdfyrswygyofrqcpcl`

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New query"

3. **Run the Fix Script**
   - Open `FIX_SUPABASE_ISSUES.sql` from this project
   - Copy the entire contents
   - Paste into Supabase SQL Editor
   - Click "Run" (or press Ctrl+Enter)

4. **Verify Fixes**
   - Check the console output for any errors
   - Refresh your app
   - Check browser console for detailed error messages

## What the Fix Does

The `FIX_SUPABASE_ISSUES.sql` script:

1. ✅ Fixes role column type mismatches
2. ✅ Fixes circular RLS policy dependencies
3. ✅ Creates safe admin check function
4. ✅ Updates all RLS policies to work correctly
5. ✅ Ensures profiles can be created/read
6. ✅ Creates missing profiles for existing users
7. ✅ Grants proper permissions

## Expected Results

After running the fix:
- ✅ No more 500 errors
- ✅ Profiles can be fetched
- ✅ Visits can be loaded
- ✅ Calls can be loaded
- ✅ Targets can be accessed
- ✅ Audit logs work

## Troubleshooting

If you still see errors after running the fix:

1. **Check Supabase Logs**
   - Dashboard > Logs > Postgres Logs
   - Look for SQL errors

2. **Run Diagnostic**
   - In browser console: `diagnoseSupabase()`
   - Review the detailed report

3. **Check Error Messages**
   - The enhanced error logging will show exact issues
   - Look for specific error codes (PGRST204, PGRST301, etc.)

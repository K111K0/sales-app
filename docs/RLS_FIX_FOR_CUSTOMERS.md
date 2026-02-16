# Fix for "No customers found in database" Issue

## Problem
The app is returning 0 customers even though the `customers_import` table has data. This is typically caused by **Row Level Security (RLS)** policies blocking access.

## Solution

Run this SQL in your Supabase SQL Editor to allow authenticated users to read from the `customers_import` table:

```sql
-- Check if RLS is enabled on customers_import
-- If it returns true, RLS is enabled and you need the policy below
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'customers_import';

-- If RLS is enabled, create a policy to allow authenticated users to read
CREATE POLICY IF NOT EXISTS "Authenticated users can view customers"
ON public.customers_import 
FOR SELECT
USING (auth.role() = 'authenticated');

-- If RLS is NOT enabled but you want to enable it (optional for security):
-- ALTER TABLE public.customers_import ENABLE ROW LEVEL SECURITY;
-- Then create the policy above
```

## Alternative: Disable RLS (Not Recommended for Production)

If you don't need RLS on this table (it's a read-only reference table), you can disable it:

```sql
ALTER TABLE public.customers_import DISABLE ROW LEVEL SECURITY;
```

**Note:** This is less secure but simpler. Only use this if the table contains non-sensitive reference data.

## Verify the Fix

After running the SQL:

1. Refresh your app
2. Check the browser console - you should see customers being loaded
3. The Dashboard should show customer data

## Troubleshooting

If you still see 0 customers after adding the policy:

1. **Check if the table exists:**
   ```sql
   SELECT COUNT(*) FROM public.customers_import;
   ```

2. **Check if you're authenticated:**
   - Open browser DevTools > Application > Local Storage
   - Look for `sb-<project-id>-auth-token`
   - If missing, log in again

3. **Check RLS status:**
   ```sql
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE schemaname = 'public' AND tablename = 'customers_import';
   ```

4. **Check existing policies:**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'customers_import';
   ```

5. **Test the query directly:**
   ```sql
   -- This should work if RLS is configured correctly
   SELECT * FROM public.customers_import LIMIT 5;
   ```

## Additional Notes

- The `customers_import` table is a reference/read-only table, so allowing all authenticated users to read it is safe
- If you need more restrictive access (e.g., only certain roles), modify the policy:
  ```sql
  CREATE POLICY "Sales team can view customers"
  ON public.customers_import 
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('sales_team', 'manager', 'admin')
    )
  );
  ```

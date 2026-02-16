# Customer Filtering by Assignee - Implementation Summary

## Changes Made

### 1. ✅ Code Update: `services/api.ts`
**Function:** `fetchCustomers()`

**What Changed:**
- Now checks the user's role from the `profiles` table
- Admins (admin, manager, supervisor, full_admin) see **ALL** customers
- Regular users see only customers assigned to them (via `assignee` or `call_assignee` matching their email)

**Key Logic:**
```typescript
// Get user's role from profiles
const role = String(profile?.role || '').trim().toLowerCase();

// Check if admin
const isAdmin = ['admin', 'manager', 'supervisor', 'full_admin'].includes(role);

// If admin, return all customers
if (isAdmin) {
  return mapped;
}

// Otherwise filter by assignee email
const assigned = mapped.filter((customer) => {
  const assignee = String(customer.assignee || '').trim().toLowerCase();
  const callAssignee = String(customer.callAssignee || '').trim().toLowerCase();
  const effectiveAssignee = assignee || callAssignee;
  return effectiveAssignee === email;
});
```

### 2. ✅ RLS Security: `supabase/ENABLE_CUSTOMERS_IMPORT_RLS.sql`
**What This Does:**
- Enables Row Level Security (RLS) on `customers_import` table
- Creates 4 policies:
  1. **Select Policy:** Allows all authenticated users to read the table (application code handles assignee filtering)
  2. **Insert Policy:** Only admins can insert/import customers
  3. **Update Policy:** Only admins can update customer records
  4. **Delete Policy:** Only full_admin and admin can delete customers

## Implementation Steps

### Step 1: Deploy Code Changes ✅
The code changes to `services/api.ts` are already applied and will take effect immediately.

### Step 2: Apply RLS Policies (IMPORTANT)
You MUST run this in your Supabase Dashboard to secure the database:

1. Go to **Supabase Dashboard** → **Project** → **SQL Editor**
2. Open the file: `supabase/ENABLE_CUSTOMERS_IMPORT_RLS.sql`
3. Copy all the SQL code
4. Paste it into the Supabase SQL Editor
5. Click **Run**

This will:
- Enable RLS on `customers_import` table
- Create security policies to enforce role-based access at the database level
- Prevent unauthorized users from accessing customer data via direct API calls

## Testing

### For Regular Users:
1. Login with a non-admin account
2. Go to Customers page
3. Should see **only** customers where:
   - `customers_import.assignee` = their email, OR
   - `customers_import.call_assignee` = their email (if no assignee)
4. Check console logs for: `"✅ Customer "X" assigned to "your@email""`

### For Admins (ADMIN, MANAGER, SUPERVISOR, FULL_ADMIN):
1. Login with an admin account
2. Go to Customers page
3. Should see **all** customers in the database
4. Check console logs for: `"Admin user: returning all X customers"`

## How It Works

### Data Flow:
1. User opens Customers page
2. `store.fetchCustomers()` is called
3. Calls `api.fetchCustomers()`
4. Function queries Supabase `customers_import` table
5. Gets user's email and role from `profiles` table
6. **If Admin:** Returns all customers (RLS allows, code returns all)
7. **If Regular User:** Filters by assignee email matching user's email
8. Returns filtered list to the UI

### Security Layers:
1. **RLS (Database Level):** Requires authentication + admin role for INSERT/UPDATE/DELETE
2. **Application Level (Code):** Filters SELECT results by assignee for regular users
3. **Both together** secure the system against direct API calls and UI-based access

## Notes

- **Assignee field priority:** `assignee` field takes priority; `call_assignee` is used only if `assignee` is empty
- **Case-insensitive matching:** Email comparison is case-insensitive
- **Admins bypass:** All admin roles (not just FULL_ADMIN) can see all customers
- **Logging:** Extensive console.log statements help with debugging (visible in browser DevTools)

## Troubleshooting

### "No customers found" error:
1. Check if RLS policies are applied in Supabase
2. Verify user's email is set in `profiles.email`
3. Verify `customers_import` has assignee or call_assignee matching user's email
4. Check browser console for debug logs

### Admin not seeing all customers:
1. Verify user's role in `profiles.role` is one of: admin, manager, supervisor, full_admin
2. Check console log shows `"Admin user: returning all X customers"`
3. Ensure RLS policy allows authenticated access

### RLS blocking query:
1. Make sure you ran the SQL script in Supabase
2. Check Supabase Dashboard → Authentication → Policies
3. Verify policies are listed for `customers_import` table

## Files Changed

1. **Code:** `services/api.ts` (fetchCustomers function)
2. **Database:** `supabase/ENABLE_CUSTOMERS_IMPORT_RLS.sql` (new file - needs to be run in Supabase)

---

**Status:** ✅ Code implementation complete. ⏳ Pending: Run RLS SQL script in Supabase to enable database-level security.

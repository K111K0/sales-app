# Comprehensive Supabase & Code Integration Review

**Rule: Supabase is always right.** Code is validated against the live schema and RLS. This document lists all issues and resolutions.

---

## 1. Tables Used by the App (from code scan)

| Table / View | Used In | In FIX_RLS_POLICIES? | In schema types? |
|--------------|---------|----------------------|-------------------|
| `customers_import` | api.ts, supabaseConfig.ts | **NO** | Yes |
| `visits` | api.ts, activityService, dashboardService, performanceAnalyticsService | Yes | Yes |
| `calls_submit` | api.ts, activityService, dashboardService, performanceAnalyticsService | Yes | Yes |
| `profiles` | api.ts, activityService, admin services | Yes | Yes |
| `targets` | api.ts, supabaseConfig.ts, activityService, dashboardService | Yes | Yes |
| `cscart_orders` | api.ts, orderFulfillmentService, activityService, bnplService, SectionRenderer, OrdersTable | Yes | Yes |
| `cscart_products` | QuotationGenerator | Yes | Yes |
| `cscart_vendors_full` | orderFulfillmentService, activityService, bnplService | Yes | Yes |
| `analytics_quotations` | api.ts, activityService, dashboardService, performanceAnalyticsService | Yes | Yes |
| `audit_logs` | api.ts | **NO** | Yes |
| `notifications` | api.ts | **NO** | Yes |
| `location_tracking` | api.ts | **NO** | Yes |
| `idle_order_comments` | CommentModal.tsx, OrderFulfillmentOverview.tsx | **NO** | **NO** |
| `cs_cart_admin_users` | activityService, adminPermissions | Yes | Yes |
| `bnpl_*` (customers, orders, branches, transactions, documents, customer_actions, system_events) | bnplService.ts | **NO** | Yes |
| **admin schema** | adminPermissions, emailApprovalService, adminAudit | N/A (admin schema) | Yes (AdminSchema) |

---

## 2. Issues Identified

### 2.1 RLS blocking results (high impact)

- **customers_import** – Referenced in docs/RLS_FIX_FOR_CUSTOMERS.md but not in FIX_RLS_POLICIES.sql. If RLS is enabled without a policy, SELECT returns 0 rows.
- **audit_logs** – Used for create/fetch; no RLS policy in FIX_RLS_POLICIES.sql. Inserts/selects can be blocked.
- **notifications** – Used for create/update/select; no RLS policy. Can cause “no notifications” or insert/update failures.
- **location_tracking** – Used for insert; no RLS policy. Track location can fail silently.
- **idle_order_comments** – Used for SELECT and INSERT; table not in generated schema and has no RLS. Comments will fail or return empty if table/RLS missing.
- **bnpl_*** – All BNPL tables used by bnplService have no RLS in FIX_RLS_POLICIES.sql. Admin BNPL views can return empty.

### 2.2 Schema / types (Supabase is source of truth)

- **idle_order_comments** – Used in code but **not** in `supabase/supabase (1).ts`. Either:
  - The table exists in Supabase: add it to generated types (or extend types) and add RLS.
  - The table does not exist: create it in Supabase, then add types and RLS.
- **profiles** – Schema has `full_name`, `email`, `role`. Code uses them; no mismatch found.
- **targets** – Schema has `email`, `Name`, `target_calls`, `target_visits`. supabaseConfig and api use these; OK.
- **customers_import** – Schema has `customerid`, `customer_name`, `district`, `city`, `customer_location`, `phone_number`, `class_type`, `class`. api.ts mapCustomerRow uses these; OK.

### 2.3 Code / data issues

- **fetchCustomerOrders** – Uses `.or(\`firstname.ilike.${customerName},...\`)` without escaping. Special characters in `customerName` (e.g. `%`, `\`) can break the query or cause wrong results. Should escape or use parameterized filter.
- **getAdminDashboardStats** – Returns `totalOrders` and `activeUsers`; types are optional on `DashboardStats`. OK.
- **Error handling** – Several services return `null` or `[]` on Supabase error and only log. RLS or missing tables then look like “no data”. Consider surfacing error state to UI where relevant.
- **Admin schema** – admin services use `.schema('admin').from(...)`. RLS (or equivalent) on `admin` schema must allow the authenticated admin user; otherwise admin modules (permissions, email approval, audit) will get empty results.

### 2.4 Normalization / “not normal data”

- **supabaseConfig.ts** – `fetchNormalizationLookups` uses `customers_import` and `targets`. If RLS blocks these, lookups are empty and names/emails show as blank or “Unknown”.
- **activityService / dashboardService** – Rely on profiles, targets, cscart_orders, visits, calls. If any of these are blocked by RLS, dashboards show zeros or incomplete data.
- **OrderFulfillmentOverview** – Idle orders and comments depend on `cscart_orders` and `idle_order_comments`. Missing table or RLS on comments yields empty comments only.

---

## 3. Resolutions Applied

1. **RLS** – Added `RLS_ADDITIONAL_TABLES.sql` with policies for: `customers_import`, `audit_logs`, `notifications`, `location_tracking`, `idle_order_comments`, and all `bnpl_*` tables. Run it in Supabase SQL Editor after `FIX_RLS_POLICIES.sql`.
2. **idle_order_comments** – Same script creates the table if missing (`CREATE TABLE IF NOT EXISTS`), then enables RLS and adds SELECT/INSERT policies. TypeScript types added in `supabase/supabase (1).ts` so code aligns with Supabase.
3. **Code** – `services/api.ts`: `escapeForLike()` added and used in `fetchCustomerOrders` and `fetchCustomerQuotations` so `%`/`_` in search strings don’t break queries. `getAdminDashboardStats` now checks each Supabase response for `error` and logs it; counts use `count ?? 0` when no error.
4. **Check script** – `check-rls-policies.js` updated to include: `customers_import`, `targets`, `analytics_quotations`, `audit_logs`, `notifications`, `location_tracking`, `idle_order_comments`, `cscart_vendors_full`, `cs_cart_admin_users`.

---

## 4. How to apply

1. In Supabase Dashboard → SQL Editor, run **`FIX_RLS_POLICIES.sql`** if not already applied.
2. Then run **`RLS_ADDITIONAL_TABLES.sql`** (creates `idle_order_comments` if missing and adds all missing RLS policies).
3. Optionally run `node check-rls-policies.js` (with `.env.local` containing `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`) to confirm anon key can access the listed tables.

## 5. Verification checklist (after applying fixes)

- [ ] Run `RLS_ADDITIONAL_TABLES.sql` in Supabase (creates `idle_order_comments` if needed).
- [ ] Sales: Login → Dashboard → check visits/calls and targets; Customers list; submit visit/call.
- [ ] Admin: Login → Dashboard stats; Order Fulfillment (orders + idle comments); BNPL views; Activity logs.
- [ ] Notifications: create and mark read.
- [ ] Location tracking: trigger once and confirm row in `location_tracking`.
- [ ] Run `node check-rls-policies.js` to confirm anon key can read the extended table list.

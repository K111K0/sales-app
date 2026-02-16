# Admin Data Fetch Inventory (BNPL + Fulfillment)

## Scope
This document inventories data **read/fetched** in the BNPL and fulfillment flow implemented in:
- `pages/admin/components/OrderFulfillmentOverview.tsx`
- `pages/admin/components/BNPLVault.tsx`
- `pages/admin/services/bnplService.ts`
- `pages/admin/components/ActivityLogsModal.tsx`

It includes:
- Data source (table/view/auth API)
- Selected columns
- Server-side filters/sort/limits
- Client-side filters/transforms after fetch
- Exact code references

## High-Level Query Inventory

| ID | Function / Location | Data Source | Columns Selected | Server Filters | Sort | Limit |
|---|---|---|---|---|---|---|
| Q1 | `load` in `OrderFulfillmentOverview` | `order_fulfillment_overview` (Supabase view/table) | `timestamp, created_at, company, company_id, status, status_name, total, total_amount, amount` | `timestamp >= rangeStart` | `timestamp DESC` | `1000` |
| Q2 | `fetchBNPLOrdersFromSheet` (now Supabase-only) | `bnpl_orders` with `bnpl_transactions`, `bnpl_documents` | `ORDER_SELECT` columns (ids, customer/sales, totals, status, dates, notes, nested tx/doc fields) | optional `customer_id` | `created_at DESC` | none |
| Q3 | `getAuditContext` | `supabase.auth.getUser()` | auth user object | current session user | n/a | n/a |
| Q4 | `getAuditContext` | `profiles` | `full_name, role` | `id = auth.user.id` | none | `maybeSingle()` |
| Q5 | `fetchUsers` | `profiles` | `id, full_name, role, email, user_email` | none | `full_name ASC` | none |
| Q6 | `fetchForms` | `cscart_orders` | `*` | none | `timestamp DESC` | none |
| Q7 | `fetchTargetsInternal` | `targets` | `*` | none | none | none |
| Q8 | `fetchCustomerInfo` (path A) | `customers_import` | `*` | `customerid = query` | none | `1`, `maybeSingle()` |
| Q9 | `fetchCustomerInfo` (path B fallback) | `customers_import` | `*` | `phone_number = query` | none | `1`, `maybeSingle()` |
| Q10 | `fetchBNPLOrders` | `cscart_orders` | `*` | none | `timestamp DESC` | `500` |
| Q11 | `fetchBNPLCustomers` | `bnpl_customers` | explicit columns | `status = ACTIVE` | `updated_at DESC` | none |
| Q12 | `fetchCustomerById` | `bnpl_customers` | explicit columns | `id = customerId` | none | `single()` |
| Q13 | `fetchBNPLBranches` | `bnpl_branches` | explicit columns | `is_active = true` | `name ASC` | none |
| Q14 | `fetchSupabaseBNPLOrders` | `bnpl_orders` + `bnpl_transactions` + `bnpl_documents` | `ORDER_SELECT` columns | optional `customer_id = customerId` | `created_at DESC` | none |
| Q15 | `fetchTransactionsByOrder` | `bnpl_transactions` | explicit columns | `order_id = orderId` | `transaction_date DESC` | none |
| Q16 | `fetchTransactionsByCustomer` | `bnpl_transactions` | explicit columns | `customer_id = customerId` | `transaction_date DESC` | none |
| Q17 | `addPaymentToDatabase` readback | `bnpl_orders` | `paid_amount, total_amount` | `id = transaction.order_id` | none | `single()` |
| Q18 | `addPaymentToDatabase` readback | `bnpl_customers` | `total_credit, current_balance` | `id = transaction.customer_id` | none | `single()` |
| Q19 | `fetchDocumentsByOrder` | `bnpl_documents` | explicit columns | `order_id = orderId` | `upload_date DESC` | none |
| Q20 | `fetchDocumentsByCustomer` | `bnpl_documents` | explicit columns | `customer_id = customerId` | `upload_date DESC` | none |
| Q21 | `fetchCustomerActions` | `bnpl_customer_actions` | explicit columns | `customer_id = customerId` | `created_at DESC` | none |

## Detailed Mapping

### Q1: Fulfillment Overview Fetch
- Code: `pages/admin/components/OrderFulfillmentOverview.tsx:99`
- Query:
  - `from('order_fulfillment_overview')`
  - `select('*')`
  - `gte('timestamp', rangeStart.toISOString())`
  - `order('timestamp', { ascending: false })`
  - `limit(1000)`
- Columns actually consumed after fetch (from `normalizeOrder`):
  - `timestamp` or fallback `created_at`
  - `company` or fallback `company_id`
  - `status`
  - `status_name`
  - `total` or fallback `total_amount` or fallback `amount`
- Server-side filter:
  - Last 60-day window boundary from `rangeStart` state (`RANGE_DAYS = 60`)
- Client-side filters/transforms:
  - Drops rows with invalid/missing timestamp (`normalizeOrder` returns `null`)
  - Drops rows with missing vendor identity key
  - Buckets status into: `DELIVERED`, `PENDING`, `IDLE`, `ISSUES`
  - Aggregates by normalized vendor key

### Q2: BNPL Vault Primary Data Load (Supabase only)
- Entry point code: `pages/admin/services/bnplService.ts:46`
- Called from: `pages/admin/components/BNPLVault.tsx:44`
- Query:
  - `from('bnpl_orders').select(ORDER_SELECT)` where `ORDER_SELECT` expands to explicit order columns plus nested `bnpl_transactions` and `bnpl_documents` columns.
  - Optional `eq('customer_id', customerId)` when a customer filter is passed.
  - Sorted by `created_at DESC`.
- Columns consumed in mapping:
  - Orders: `id (UUID)`, `order_number`, `customer_id`, `customer_name`, `branch_id`, `sales_rep_id`, `sales_rep_name`, `total_amount`, `paid_amount`, `remaining_amount`, `status`, `risk_score`, `start_date`, `due_date`, `notes`, `created_at`, `updated_at`
  - Transactions: `id, amount, reference_number, transaction_date, status, notes, created_by, created_by_name`
  - Documents: `id, document_type, name, status, url, file_size, pages, required, signed_by, signed_date, upload_date, created_at, updated_at`
- Client-side transforms:
  - Maps order status into the BNPL UI status set (`ACTIVE`, `COMPLETED`, `DEFAULTED`, `PENDING_DOCS`, `UNDER_REVIEW`).
  - Converts numeric/date fields via `parseNumber`/`parseDateOrNow`.
  - Surfaces `orderRecordId`, `orderNumber`, and `customerId` for downstream persistence.

### Q3 + Q4: Audit Context Fetches (indirectly used by BNPL Vault actions)
- Triggered by: `logSystemEventInDB` (no Google Sheets fallbacks)
- Call sites in BNPL Vault:
  - `pages/admin/components/BNPLVault.tsx:101`
  - `pages/admin/components/BNPLVault.tsx:158`
  - `pages/admin/components/BNPLVault.tsx:205`

#### Q4 Auth fetch
- Code: `pages/admin/services/googleSheetsService.ts:13`
- API: `supabase.auth.getUser()`
- Data fetched:
  - Authenticated user object (uses `id`, `email`)

#### Q5 Profile fetch
- Code: `pages/admin/services/googleSheetsService.ts:17`
- Query:
  - `from('profiles')`
  - `select('full_name, role')`
  - `eq('id', user.id)`
  - `maybeSingle()`
- Columns consumed:
  - `full_name`, `role`

### Q6: Users Listing
- Code: `pages/admin/services/googleSheetsService.ts:89`
- Query:
  - `from('profiles')`
  - `select('id, full_name, role, email, user_email')`
  - `order('full_name', { ascending: true })`
- Columns consumed in mapping:
  - `id`, `full_name`, `role`, `email`, `user_email`

### Q7: Forms Listing
- Code: `pages/admin/services/googleSheetsService.ts:108`
- Query:
  - `from('cscart_orders')`
  - `select('*')`
  - `order('timestamp', { ascending: false })`
- Server-side filter: none
- Columns consumed in this function: not narrowed (returns raw rows)

### Q8: Targets Fetch
- Code: `pages/admin/services/googleSheetsService.ts:59`
- Query:
  - `from('targets').select('*')`
- Server-side filter: none
- Client-side filter/transform:
  - Deduplicates by normalized `email`
- Columns consumed directly:
  - `email` (for dedupe key)

### Q9 + Q10: Customer Info Lookup
- Code: `pages/admin/services/googleSheetsService.ts:194`

#### Q9 Primary path
- Query:
  - `from('customers_import')`
  - `select('*')`
  - `eq('customerid', normalizedQuery)`
  - `limit(1)`
  - `maybeSingle()`

#### Q10 Fallback path (if Q9 not found)
- Query:
  - `from('customers_import')`
  - `select('*')`
  - `eq('phone_number', normalizedQuery)`
  - `limit(1)`
  - `maybeSingle()`

### Q11: BNPL Orders Fetch (legacy/helper path)
- Code: `pages/admin/services/googleSheetsService.ts:416`
- Query:
  - `from('cscart_orders')`
  - `select('*')`
  - `order('timestamp', { ascending: false })`
  - `limit(500)`

### Q12: Active BNPL Customers
- Code: `pages/admin/services/bnplService.ts:191`
- Query:
  - `from('bnpl_customers')`
  - `select('*')`
  - `eq('status', 'ACTIVE')`
  - `order('updated_at', { ascending: false })`

### Q13: BNPL Customer by ID
- Code: `pages/admin/services/bnplService.ts:202`
- Query:
  - `from('bnpl_customers')`
  - `select('*')`
  - `eq('id', customerId)`
  - `single()`

### Q14: Active BNPL Branches
- Code: `pages/admin/services/bnplService.ts:266`
- Query:
  - `from('bnpl_branches')`
  - `select('*')`
  - `eq('is_active', true)`
  - `order('name')`

### Q15: Supabase BNPL Orders with Nested Relations
- Code: `pages/admin/services/bnplService.ts:297`
- Query:
  - Base: `from('bnpl_orders')`
  - Select:
    - `*` from `bnpl_orders`
    - `bnpl_transactions(id, amount, transaction_date, status, reference_number)`
    - `bnpl_documents(*)`
  - Optional filter: `eq('customer_id', customerId)`
  - Sort: `order('created_at', { ascending: false })`
- Columns consumed in mapper:
  - `bnpl_orders`: `order_number`, `customer_name`, `total_amount`, `sales_rep_name`, `status`, `start_date`, `due_date`, `risk_score`, `notes`
  - `bnpl_transactions`: `id`, `amount`, `transaction_date`, `status`, `reference_number`
  - `bnpl_documents`: `id`, `name`, `document_type`, `status`, `url`, `file_size`, `pages`, `required`, `upload_date`, `signed_by`, `signed_date`

### Q16: Transactions by Order
- Code: `pages/admin/services/bnplService.ts:400`
- Query:
  - `from('bnpl_transactions')`
  - `select('*')`
  - `eq('order_id', orderId)`
  - `order('transaction_date', { ascending: false })`

### Q17: Transactions by Customer
- Code: `pages/admin/services/bnplService.ts:411`
- Query:
  - `from('bnpl_transactions')`
  - `select('*')`
  - `eq('customer_id', customerId)`
  - `order('transaction_date', { ascending: false })`

### Q18: Order Readback During Payment Insert
- Code: `pages/admin/services/bnplService.ts:445`
- Query:
  - `from('bnpl_orders')`
  - `select('paid_amount, total_amount')`
  - `eq('id', transaction.order_id)`
  - `single()`

### Q19: Customer Readback During Payment Insert
- Code: `pages/admin/services/bnplService.ts:466`
- Query:
  - `from('bnpl_customers')`
  - `select('total_credit, current_balance')`
  - `eq('id', transaction.customer_id)`
  - `single()`

### Q20: Documents by Order
- Code: `pages/admin/services/bnplService.ts:491`
- Query:
  - `from('bnpl_documents')`
  - `select('*')`
  - `eq('order_id', orderId)`
  - `order('upload_date', { ascending: false })`

### Q21: Documents by Customer
- Code: `pages/admin/services/bnplService.ts:502`
- Query:
  - `from('bnpl_documents')`
  - `select('*')`
  - `eq('customer_id', customerId)`
  - `order('upload_date', { ascending: false })`

### Q22: Customer Actions
- Code: `pages/admin/services/bnplService.ts:556`
- Query:
  - `from('bnpl_customer_actions')`
  - `select('*')`
  - `eq('customer_id', customerId)`
  - `order('created_at', { ascending: false })`

## Client-Side Filters (After Fetch)

### BNPLVault customer list filter
- Code: `pages/admin/components/BNPLVault.tsx:230`
- Filter logic:
  - Include customer if `customer.name` includes `searchTerm` (case-insensitive)
  - OR if `customer.salesRep` includes `searchTerm` (case-insensitive)

### ActivityLogsModal filters/search/pagination
- Code: `pages/admin/components/ActivityLogsModal.tsx:62`
- Filters:
  - Type filter: `all | order | visit | call | quotation`
  - Search filter against concatenated text fields:
    - `user`, `userDisplayName`, `customer`, `type`, `displayTime`, `amount`, `rawData(JSON)`
- Sort:
  - `timestamp` descending
- Pagination:
  - 25 items per page

### OrderFulfillmentOverview row inclusion rules
- Code: `pages/admin/components/OrderFulfillmentOverview.tsx:60`
- Rows excluded if:
  - No valid `timestamp`/`created_at`
  - No valid vendor identity (`company` / `company_id` after normalization)

## Notes on `select('*')` Usage
Several queries use `select('*')`, which means the backend returns all columns currently defined on those tables/views. This has two important implications:
- Exact returned column list can change when schema changes.
- Frontend currently consumes only a subset in most places (documented above).

Tables/views with wildcard fetches in this scope:
- `order_fulfillment_overview`
- `bnpl_orders`
- `bnpl_customers`
- `bnpl_branches`
- `bnpl_transactions`
- `bnpl_documents`
- `bnpl_customer_actions`
- `cscart_orders`
- `targets`
- `customers_import`

## Non-Fetch Components in Scope
- `pages/admin/components/ActivityLogsModal.tsx` does not fetch from backend directly; it receives `activities` via props and applies local filters/search/sort/pagination.

## Last Updated
- Generated on: 2026-02-11
- Generated from current code in the listed files.

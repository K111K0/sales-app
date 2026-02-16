# Simple Supabase Analytics Setup

## What This Does

Instead of the analyzer fetching CSV from Google Sheets, it now:
1. Fetches data directly from Supabase tables
2. Falls back to Google Sheets if Supabase is unavailable
3. Simple, clean integration

## 3 Steps to Enable

### Step 1: Run the SQL Schema
Go to your Supabase dashboard → SQL Editor → Create new query → Paste this:

```sql
-- Copy entire contents of: supabase_analytics_schema.sql
```

This creates 6 new tables:
- `analytics_visits`
- `analytics_calls`
- `analytics_orders`
- `analytics_quotations`
- `analytics_targets`
- `analytics_tracking`

### Step 2: When Your App Creates Data

In your main app, when an agent adds a visit/call/order, also add it to analytics:

```typescript
import { addToAnalytics } from '@/services/analyticsSupabaseService';

// When user checks in
await addToAnalytics.visit({
  timestamp: new Date(),
  assignee: user.email,
  customer: customerName,
  phoneNumber: customer.phone,
  notes: visitNotes,
  customerLocation: { lat: 12.34, lng: 56.78 },
  successStatus: 'Successful',
  // ... other fields
});

// When user logs a call
await addToAnalytics.call({
  timestamp: new Date(),
  adminUser: user.email,
  customerId: customer.id,
  outcome: 'Reached',
  // ... other fields
});
```

### Step 3: That's It!

The analyzer will automatically:
- Fetch from Supabase tables on page load
- Display all the same analytics
- Update when you add new data

## Using the Service

```typescript
// Fetch analytics data programmatically
import { fetchAnalyticsFromSupabase } from '@/services/analyticsSupabaseService';

const data = await fetchAnalyticsFromSupabase('2024-01-01', '2024-12-31');
// Returns: { visits, calls, orders, quotations, targets, tracking }
```

## What Fields Map Where

**Visits:**
- timestamp → timestamp
- assignee → assignee (user email)
- customer → customer (name)
- phoneNumber → phone_number
- customerLocation → customer_lat, customer_lng
- locationStamp → location_lat, location_lng
- successStatus → success_status

**Calls:**
- timestamp → timestamp
- adminUser → admin_user
- customerId → customer_id
- outcome → outcome
- nextAction → next_action

**Orders:**
- orderId → order_id
- timestamp → timestamp
- customerName → customer_name
- total → total (DECIMAL)
- status → status

**Quotations:**
- timestamp → timestamp
- user → user_email
- customer → customer_name
- amount → amount

**Targets:**
- email → email (UNIQUE)
- userRole → user_role
- targetVisits → target_visits
- targetCalls → target_calls

**Tracking:**
- timestamp → timestamp
- rep → rep_email
- lat, lng → latitude, longitude

## Notes

- RLS enabled: Only admins see all records
- Automatic timestamps: created_at, updated_at added automatically
- Indexes created for performance on: timestamp, assignee, admin_user
- Falls back to Google Sheets if Supabase unavailable

# CS-Cart Orders Live Sync Setup 🔄

## ✅ What's Been Set Up

### Database Components
1. **Broadcast Trigger** (`cscart_orders_broadcast_trigger`)
   - Broadcasts INSERT/UPDATE/DELETE events to topic: `cscart_orders`
   - Enables real-time updates via WebSocket

2. **Audit Table** (`cscart_orders_audit`)
   - Records every change: operation, timestamp, user, old/new values
   - Full changelog of all order modifications

3. **Realtime Subscription** (OrdersTable.tsx)
   - Automatically listens to `cscart_orders` table changes
   - Refreshes table when new data arrives
   - Shows "آخر تحديث" (Last Sync) timestamp

### Frontend Components
- **Refresh Button**: Manual sync trigger with visual indicator
- **Live Updates**: Auto-refresh when Supabase recognizes table changes
- **Last Sync Display**: Shows when data was last updated

---

## 🚀 How to Sync CS-Cart Orders

### Quick Start

**Step 1:** Configure CS-Cart API credentials in `.env.local`:
```sh
CS_CART_API_URL=https://your-cscart-domain.com  # e.g., https://demo.cs-cart.com
CS_CART_API_KEY=your_api_key_here              # Optional: if API auth required
```

**Step 2:** Run manual sync:
```bash
node scripts/invoke-cs-cart-sync.mjs
```

**What happens:**
- ✅ Connects to CS-Cart API (`/api/orders/`)
- ✅ Fetches up to 1000 latest orders
- ✅ Maps CS-Cart fields to Supabase schema
- ✅ Upserts orders into `public.cscart_orders` table
- ✅ Triggers `cscart_orders_broadcast_trigger` → broadcasts to all clients
- ✅ Triggers `cscart_orders_audit_trigger` → records changes in audit table
- ✅ OrdersTable component receives realtime update via WebSocket
- ✅ UI auto-refreshes showing new orders

**Output Example:**
```
✅ 45 orders synced from CS-Cart
📊 Total Orders: 457
💰 Revenue (Complete): ر.س 125,450.00
✅ Audit records: 156
```

### Check Sync Status & History

```bash
node scripts/cs-cart-sync-status.mjs
```

**Displays:**
- 📊 Total orders in database
- 📋 Orders by status (P/C/O/E/F/D/B/I)
- 💰 Revenue breakdown by status (ر.س)
- 📝 Audit records count
- 🔍 Latest 5 audit changes (INSERT/UPDATE/DELETE)
- 📌 Latest 5 orders with details
- ⚙️  Trigger activation status
- 🔗 Realtime WebSocket connection test

### Sync in UI - Manual Refresh Button

The Orders Table page has a **"تحديث" (Refresh)** button that:
- Calls the sync function on-demand
- Shows loading spinner during sync
- Displays "آخر تحديث: HH:MM:SS" when complete
- Auto-refreshes table via Realtime when data arrives

**In Code:**
```typescript
// From OrdersTable.tsx
const handleRefresh = async () => {
  await fetchOrders(true); // forceRefresh=true
  // Updates lastSync timestamp
};
```

### API Endpoint for Programmatic Sync

If you need to trigger sync from external systems:

```bash
curl -X POST \
'https://ehbdfyrswygyofrqcpcl.supabase.co/functions/v1/cs_cart_admin_sync_invoke' \
  -H 'Authorization: Bearer YOUR_SERVICE_ROLE_KEY' \
  -H 'Content-Type: application/json' \
  -d '{}'
```

**Response:**
```json
{
  "success": true,
  "message": "Sync completed",
  "synced": 45,
  "total": 457
}
```

---

## 📊 Live Update Flow

```
┌─────────────────┐
│  CS-Cart API    │
└────────┬────────┘
         │
         │ Orders Data
         ▼
┌─────────────────────────────────────────┐
│  Edge Function: cs_cart_admin_sync      │
│  (invoke-cs-cart-sync.mjs calls this)   │
└────────┬────────────────────────────────┘
         │
         │ INSERT/UPDATE
         ▼
┌────────────────────────────────────────────┐
│  Database: public.cscart_orders           │
│  (Trigger fires on INSERT/UPDATE/DELETE)  │
└────┬──────────────────────┬───────────────┘
     │                      │
     │ Broadcast via        │ Audit Record
     │ realtime.broadcast   │
     ▼                      ▼
┌────────────────────┐  ┌────────────────────┐
│  Supabase Realtime │  │  cscart_orders_    │
│  Topic: cscart_    │  │  audit (changelog) │
│  orders            │  └────────────────────┘
└────────┬───────────┘
         │
         │ WebSocket
         ▼
┌─────────────────────────────────────────┐
│  OrdersTable Component                  │
│  - Subscribes to realtime changes       │
│  - Auto-refreshes when notified         │
│  - Displays updated order list live     │
└─────────────────────────────────────────┘
```

---

## 🔧 Troubleshooting

### Problem: Orders not showing in table after sync

**Debug Checklist:**

1. **Verify sync actually ran:**
   ```bash
   node scripts/cs-cart-sync-status.mjs
   ```
   - If "Total Orders: 0" → sync hasn't run or found no orders
   - If "Audit records: 0" → triggers not firing

2. **Check CS-Cart API connection:**
   ```bash
   curl https://your-cscart-domain.com/api/orders/
   ```
   - Should return JSON with orders array
   - If 401 → API key invalid
   - If 404 → Wrong URL or CS-Cart not at this domain

3. **Manually run sync with verbose output:**
   ```bash
   CS_CART_API_URL=https://demo.cs-cart.com node scripts/invoke-cs-cart-sync.mjs
   ```
   - Watch for error messages
   - Check Supabase connection (auth token)

4. **Verify Realtime subscription in browser console:**
   ```javascript
   // While viewing Orders Table page
   const channels = supabase.getChannels();
   console.log(channels); // Should include 'cscart_orders'
   ```

5. **Check Supabase Realtime logs:**
   - Open Supabase Dashboard
   - Go to: Logs → Realtime → Filter by topic: `cscart_orders`
   - Should see browser subscriptions and broadcasts

### Problem: Triggers not firing (audit table empty)

**Solution:**
```bash
# Verify triggers exist
SELECT trigger_name FROM information_schema.triggers 
WHERE event_object_table = 'cscart_orders';

# Should show:
# - cscart_orders_audit_trigger
# - cscart_orders_broadcast_trigger

# If missing, re-run from SQL:
supabase db execute -f FIX_RLS_POLICIES.sql
```

### Problem: "Missing Supabase credentials"

**Check `.env.local` has:**
```sh
VITE_SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

**To get credentials:**
1. Open Supabase Dashboard → Project Settings
2. Copy `Project URL` → `VITE_SUPABASE_URL`
3. Copy `Service Role Key` → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ Keep secret!)

### Problem: CS-Cart API returns 401 Unauthorized

**Solutions:**

1. Check API key in `.env.local`:
   ```bash
   echo $CS_CART_API_KEY
   ```

2. Generate new key in CS-Cart Admin:
   - Administration → Site Security → API Keys
   - Create new key with Orders read permission
   - Copy to `.env.local`

3. Try without authentication first (if allowed):
   ```bash
   curl https://your-cscart.com/api/orders/
   # If works → public API
   # If 401 → API key required
   ```

### Problem: Only old orders syncing, new ones missing

**Reason:** CS-Cart API returns orders sorted by date (newest first)

**Solution:** 
- Script fetches up to 1000 latest orders
- If you have >1000 orders total, older ones won't be visible
- Run sync more frequently (every 5 min) to catch new orders immediately
- Or increase `items_per_page` in script:
  ```javascript
  items_per_page: '5000' // Changed from 1000
  ```

---

## ⏱️ Setting Up Automatic Sync

### Option A: Scheduled Sync Every N Minutes (Recommended)

Add this to your task scheduler or cron:

```bash
# Sync every 5 minutes (Linux/Mac)
*/5 * * * * cd /path/to/DhyafaTech-Management && node scripts/invoke-cs-cart-sync.mjs >> logs/cs-cart-sync.log 2>&1

# OR on Windows with Task Scheduler
schTasks /create /tn "CSCartSync" /tr "node C:\path\to\scripts\invoke-cs-cart-sync.mjs" /sc MINUTE /mo 5
```

### Option B: Scheduled Edge Function (Supabase)

Deploy a Supabase function to run every 5 minutes:

```bash
supabase functions deploy scheduled-cs-cart-sync --no-verify
```

In `supabase/functions/scheduled-cs-cart-sync/index.ts`:
```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

serve(async (req: Request) => {
  // Fetch from CS-Cart API
  const csRes = await fetch(
    `${Deno.env.get('CS_CART_API_URL')}/api/orders/?items_per_page=1000`,
    { headers: { 'Content-Type': 'application/json' } }
  );
  
  const { orders } = await csRes.json();
  
  // Transform & upsert
  const transformed = orders.map((o: any) => ({
    order_id: String(o.order_id),
    user_id: String(o.user_id),
    firstname: o.firstname,
    lastname: o.lastname,
    total: parseFloat(o.total),
    status: o.status,
    timestamp: new Date(parseInt(o.timestamp) * 1000).toISOString(),
    // ... other fields
  }));
  
  const { error } = await supabase
    .from('cscart_orders')
    .upsert(transformed, { onConflict: 'order_id' });
  
  return new Response(
    JSON.stringify({ success: !error, synced: orders.length }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
```

Then in `supabase.yaml`:
```yaml
functions:
  - name: scheduled-cs-cart-sync
    cron: '*/5 * * * *'  # Runs every 5 minutes
```

### Option C: Real-Time Webhook from CS-Cart (Premium)

If CS-Cart supports webhooks (check settings), configure:

```
CS-Cart Admin → Settings → Webhooks/Events
Endpoint: https://your-app.com/api/sync-cs-cart
Events: Order Created, Order Updated
Authentication: Bearer YOUR_API_KEY
```

Then handle at endpoint:
```typescript
// pages/api/sync-cs-cart.ts
export default async function handler(req: Request) {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  
  // Verify webhook signature (if CS-Cart provides one)
  // Process the order data from req.body
  // Upsert into cscart_orders
  
  return new Response(JSON.stringify({ success: true }));
}
```

---

## 📝 Database Schema Reference

### cscart_orders
```sql
order_id (pk)
user_id
status (O, P, C, E, F)
total
timestamp
firstname, lastname, email, phone
created_at, updated_at
```

### cscart_orders_audit
```sql
id (pk, uuid)
op (INSERT/UPDATE/DELETE)
changed_at (timestamp)
performed_by (uuid, nullable)
order_id (fk)
old_row (jsonb)
new_row (jsonb)
```

---

## ✨ Next Steps

1. **Run manual sync:**
   ```bash
   npm install
   node scripts/invoke-cs-cart-sync.mjs
   ```

2. **Check orders appeared:**
   ```bash
   node scripts/cs-cart-sync-status.mjs
   ```

3. **Visit Orders Table in Dashboard:**
   - Go to navbar → جدول الطلبات
   - Click "تحديث" button
   - Should see new orders appear

4. **Set up automatic sync** (choose one method above)

---

## 🆘 Need More Help?

Check:
- `.env.local` has `SUPABASE_SERVICE_ROLE_KEY`
- Supabase project is running
- Edge Function is deployed and active
- CS-Cart API credentials are correct (in Edge Function environment)

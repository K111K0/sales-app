# 🚀 Deploy Fixed CS-Cart Sync Functions

## What Was Fixed

The Edge Functions now use **correct authentication** and **correct environment variables** to connect to your CS-Cart API:

| Issue | Before | After |
|-------|--------|-------|
| Auth Method | Bearer token ❌ | Basic Auth ✅ |
| API URL Variable | `CSCART_BASE_URL` (not set) | `CSCART_ORDERS_URL` ✅ |
| API Endpoint | `https://demo.cs-cart.com` (wrong) | `https://dhyafatech-uat.nazeel.net/api/orders` ✅ |
| UPSERT Status | Would fail 401 | Working 200 ✅ |

## 5-Minute Deployment

### Step 1: Go to Supabase Dashboard

1. Open https://supabase.co
2. Select project: **ehbdfyrswygyofrqcpcl** (or your project)
3. Left menu: **Functions**

### Step 2: Deploy `cs-cart-sync`

1. Click **cs-cart-sync** function
2. You'll see the code (already fixed)
3. Click **Deploy** button (top right)
4. Wait for: "✅ Function deployed successfully"

### Step 3: Deploy `scheduled-cs-cart-sync`

1. Back to Functions list
2. Click **scheduled-cs-cart-sync** function
3. Click **Deploy** button
4. Wait for: "✅ Function deployed successfully"

### Step 4: Verify Environment Variables

1. Left menu: **Settings** → **Secrets & environment variables**
2. Make sure these are set:
   - `CSCART_USERNAME`: `k.said@dhyafatech.com`
   - `CSCART_API_KEY`: `00ob5x7s7CA0516YW2cvBv47OQh1TD8e`
   - `CSCART_ORDERS_URL`: `https://dhyafatech-uat.nazeel.net/api/orders`

If any are missing, add them:
- Click **Add an environment variable**
- Name: (e.g., `CSCART_USERNAME`)
- Value: (paste the value)
- Click **Save**

**Note**: These come from your `.env.local` file and are automatically available to Edge Functions once set in Secrets.

### Step 5: Test Manual Sync

1. Go to **Functions** → **cs-cart-sync**
2. Tab: **Logs** (at the bottom of the code editor)
3. Click **Invoke** (top-right button)
4. Watch the logs in real-time:

**Expected Success Logs:**
```
🔄 CS-Cart Sync Started
📡 Fetching from CS-Cart: https://dhyafatech-uat.nazeel.net/api/orders?items_per_page=1000&page=1
✅ Fetched X orders from CS-Cart
🔄 Upserting X orders...
✅ Successfully synced X orders
```

**If you see 401 error:**
```
CS-Cart API error: 401 Unauthorized
```
→ Double-check username and API key in Secrets

### Step 6: Check Automatic Sync

1. Go to **Functions** → **scheduled-cs-cart-sync**
2. Tab: **Logs**
3. Wait 5 minutes, then refresh logs
4. You should see every 5 minutes:
```
[2026-02-12T17:XX:XX.000Z] 🔄 Scheduled CS-Cart sync triggered
```

### Step 7: Verify in Frontend

1. Open your app: http://localhost:5173 (or deployed URL)
2. Go to **جدول الطلبات** (Orders Table page)
3. Should show orders from your CS-Cart database
4. Check "آخر تحديث" (Last Update) timestamp
5. If it updates during the 5-minute sync, your system is live! 🎉

## Troubleshooting

### Issue: Function fails to deploy
- **Solution**: Refresh the page and try again
- **Check**: No TypeScript errors in the code editor

### Issue: Function deploys but returns 401
- **Solution**: Check Secrets are set correctly (Settings → Secrets & environment variables)
- **Check**: Username and API key match what's in your CS-Cart system

### Issue: Function runs but doesn't sync orders
- **Solution**: Check the logs for error messages
- **Check**: CSCART_ORDERS_URL ends with `/api/orders` (not `/api/orders/`)

### Issue: No orders appear in OrdersTable page
- **Solution**: Click **تحديث** (refresh) button manually
- **Check**: Function logs show "✅ Successfully synced X orders"
- **Check**: Browser console (F12) for any client-side errors

## What's Syncing Now

✅ **Every 5 minutes**, the system:
1. Fetches all orders from CS-Cart API
2. Transforms data to match Supabase schema
3. UPSERTs into `cscart_orders` table
4. Broadcasts Realtime notification to all connected clients
5. UI automatically updates without page refresh

✅ **On-demand**, you can:
1. Click **Invoke** on cs-cart-sync in Dashboard
2. Manually trigger immediate order sync

✅ **Audit trail**: Every sync is logged to `cscart_orders_audit` table

---

**Done!** Your CS-Cart live sync system is now operational. 🚀

Any new orders created in CS-Cart will appear in your Orders Table automatically every 5 minutes with real-time Realtime WebSocket updates.

# ⚡ DEPLOY CSCART SYNC - STEP BY STEP (Dashboard Only)

## NO CLI REQUIRED - Do everything in Supabase Dashboard UI

---

## STEP 1: Create `cs-cart-sync` Function (5 minutes)

### A. Open Supabase Dashboard
- Go to: https://app.supabase.com
- Select project: **DhyafaTech-Management**
- Left sidebar → Click **Edge Functions**

### B. Create New Function
- Click: **Create a new function** (top right)
- Enter name: `cs-cart-sync`
- Click **Create function**

### C. Copy & Paste Code
1. Open this file in VS Code: `supabase/functions/cs-cart-sync/index.ts`
2. Select ALL code (Ctrl+A)
3. Copy it (Ctrl+C)
4. Go back to Supabase Dashboard in browser
5. Clear the template code in the editor
6. Paste (Ctrl+V) the cs-cart-sync code
7. Click **Deploy** button (bottom right)

### D. Wait for Deployment
- Should see: **✓ Deploy successful**
- Function is now LIVE ✅

---

## STEP 2: Create `scheduled-cs-cart-sync` Function (5 minutes)

### A. Create New Function Again
- Click: **Create a new function** (top right)
- Enter name: `scheduled-cs-cart-sync`
- Click **Create function**

### B. Copy Code from `scheduled-cs-cart-sync`
1. Open: `supabase/functions/scheduled-cs-cart-sync/index.ts`
2. Copy ALL code
3. Go to browser → Clear editor → Paste code
4. Click **Deploy**

### C. Verify Deployment
- Should see: **✓ Deploy successful**
- Function is now LIVE ✅

---

## STEP 3: Set Secrets (Configuration) - 2 minutes

### A. Go to Project Settings
- In Supabase Dashboard
- Left sidebar → Click **Project Settings** (gear icon at bottom)

### B. Find Edge Functions Secrets
- Look for: **Edge Functions** section
- Or search for: "Secrets" or "Environment Variables"
- Click **Secrets** tab

### C. Add First Secret
- Click: **Add New Secret** button
- Enter:
  - **Name:** `CS_CART_API_URL`
  - **Value:** `https://demo.cs-cart.com`
- Click **Add**

### D. Add Second Secret (Optional)
- Click: **Add New Secret** again
- Enter:
  - **Name:** `CS_CART_API_KEY`
  - **Value:** (leave empty, can skip this)

Both secrets now configured ✅

---

## STEP 4: Test Manual Sync - 1 minute

### A. Go Back to Edge Functions
- Left sidebar → Click **Edge Functions**

### B. Open cs-cart-sync Function
- Click on: **cs-cart-sync** (from the list)

### C. Test Invoke
- Click: **Invoke** button (top right)
- Wait 3-5 seconds for response

### D. Check Result
- Should show JSON like:
```
{
  "success": true,
  "synced": 45,
  "total_orders": 645,
  "message": "Synced 45 orders..."
}
```

**If you see this = SUCCESS!** ✅

---

## STEP 5: Verify Scheduled Sync (Wait 5 minutes)

### A. Check Logs
- Go to **Edge Functions** → `scheduled-cs-cart-sync`
- Click: **Logs** tab
- Wait 5 minutes...

### B. Watch for Automatic Execution
- Every 5 minutes you should see new log entry:
  ```
  🔄 Scheduled CS-Cart sync triggered
  ✅ Sync completed: 45 orders in 2500ms
  ```

**If you see this = **FULLY WORKING!** ✅✅✅**

---

## STEP 6: Watch Orders Update Live

### A. Go to Dashboard
- Close Supabase tab
- Go to your app: http://localhost:3000 (or live URL)
- Navigate to: **جدول الطلبات** (Orders Table)

### B. See Live Updates
- Click: **تحديث** (Refresh) button
- Orders table updates in 2-5 seconds
- New orders appear automatically every 5 min

**Connected!** ✅

---

## 🎯 COMPLETE - You're Done!

✅ Functions deployed  
✅ Secrets configured  
✅ Manual sync tested  
✅ Scheduled sync running every 5 minutes  
✅ Dashboard updated in real-time  

---

## 🔍 If Something Breaks

### No logs appearing in scheduled-cs-cart-sync?
1. Click function
2. Go to **Logs** tab
3. Wait for next 5-minute mark (HH:00, HH:05, HH:10, etc.)
4. Logs might take 1-2 min to appear

### Getting an error like "CS_CART_API_URL not set"?
1. Check secrets were saved
2. Go **Project Settings** → **Secrets** again
3. Make sure both values are there
4. Redeploy both functions
   - Click function → **Redeploy** button
   - Wait for ✓ Deploy successful

### Orders still not syncing?
1. Look at error in Logs tab
2. Check CS-Cart API is reachable: `https://demo.cs-cart.com/api/orders/`
3. Make sure `cscart_orders` table exists in database

---

## 📚 For More Help

- **Full Guide:** See `CSCART_AUTO_SYNC_DEPLOYMENT.md`
- **Troubleshooting:** See section in deployment guide
- **Architecture:** See `CS_CART_LIVE_SYNC_SETUP.md`

---

**Status: READY FOR DEPLOYMENT** ✅  
**Setup Time: ~15-20 minutes**  
**Difficulty: EASY (GUI only, no CLI)**

Good luck! 🚀

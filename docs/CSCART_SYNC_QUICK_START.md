# CS-Cart Auto Sync - Quick Start

## ⚡ 5-Minute Setup (No CLI Required!)

### 1️⃣ Deploy Functions via Dashboard

1. Open Supabase Dashboard → **Edge Functions**
2. Click **Create a new function** → Name: `cs-cart-sync`
3. Copy code from: `supabase/functions/cs-cart-sync/index.ts`
4. Paste into editor → Click **Deploy**

5. Repeat for: `scheduled-cs-cart-sync` using code from `supabase/functions/scheduled-cs-cart-sync/index.ts`

### 2️⃣ Add Secrets

1. Go to **Project Settings** → **Edge Functions** → **Secrets**
2. Click **Add New Secret**:
   - **Name:** `CS_CART_API_URL`
   - **Value:** `https://demo.cs-cart.com`
3. Click **Add**

### 3️⃣ Test It Works

1. Go to **Edge Functions** → Click `cs-cart-sync`
2. Click **Invoke** button
3. Should see response:
```json
{"success": true, "synced": 45, "total_orders": 645}
```

---

## ✅ What Happens Next

✅ **Every 5 minutes:** Automatic sync from CS-Cart  
✅ **Instant broadcast:** Database sends updates via WebSocket  
✅ **Auto UI refresh:** Orders Table shows new orders  
✅ **All logged:** Changes recorded in audit table

---

## 🎯 See It Working

1. Go to Dashboard → **جدول الطلبات** (Orders Table)
2. Click **تحديث** (Refresh) button
3. Watch table update immediately (2-5 seconds)
4. New orders appear every 5 minutes automatically

---

## 📊 Monitoring

**Check if sync is working:**
1. Go to **Edge Functions** → `scheduled-cs-cart-sync`
2. Click **Logs** tab
3. Should see new entries every 5 minutes:
   ```
   🔄 Scheduled CS-Cart sync triggered
   ✅ Sync completed: 45 orders in 2500ms
   ```

---

## 🔧 If Something Goes Wrong

**Orders not appearing?**
- Check **Secrets** are set (Project Settings → Edge Functions → Secrets)
- Click function → **Logs** tab, look for red errors
- Manual test: Click function → **Invoke** button

**Not seeing logs?**
- Make sure function was deployed successfully (Dashboard shows it)
- Wait a few minutes for first execution
- Check if scheduled time has passed (every 5 min: 0, 5, 10, 15...)

---

## 📋 Files Deployed

| File | Purpose |
|------|---------|
| `cs-cart-sync/index.ts` | Manual sync endpoint |
| `scheduled-cs-cart-sync/index.ts` | Auto-runs every 5 min |

---

## ❓ Need More Help?

See **CSCART_AUTO_SYNC_DEPLOYMENT.md** for:
- Detailed troubleshooting
- How it works diagram
- Configuration reference
- Using CLI (optional)

---

## 🚀 You're Done! 🎉

Orders now sync live to your dashboard automatically. Welcome to real-time order management!

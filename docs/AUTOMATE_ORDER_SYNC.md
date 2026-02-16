# 🔄 Automate Order Sync - 3 Options

## Overview

Your UPSERT script works perfectly! Here are 3 ways to automate it:

---

## ✅ Option 1: Simple NPM Command (EASIEST)

**Best for:** Developers who want manual control

### Run once:
```bash
npm run upsert:orders
```

### Run on a schedule locally (every 5 minutes):
```bash
npm run upsert:orders:watch
```

**What happens:**
- Starts in your terminal
- Fetches new orders every 5 minutes
- Shows logs in real-time
- Press `Ctrl+C` to stop

**Pros:** Easy, full logs, manual control
**Cons:** Requires terminal to stay open, won't run after computer restarts

---

## ✅ Option 2: Supabase Edge Functions (RECOMMENDED)

**Best for:** Production, zero setup, reliable

### You already have this! Functions created:

1. **cs-cart-sync** - Manual trigger via Dashboard
2. **scheduled-cs-cart-sync** - Automatic every 5 minutes

### Deploy (Supabase Dashboard):

1. Go to Functions → cs-cart-sync → Deploy
2. Go to Functions → scheduled-cs-cart-sync → Deploy
3. Verify Secrets are set (Settings → Secrets & environment variables):
   - `CSCART_USERNAME`
   - `CSCART_API_KEY`
   - `CSCART_ORDERS_URL`

### Verify it works:
- Check Logs tab - should see execution every 5 minutes
- No terminal needed, runs in cloud

**Pros:** 
- ✅ Always running (24/7)
- ✅ No terminal needed
- ✅ Survives computer restarts
- ✅ Automatic and reliable
- ✅ Already built and tested

**Cons:** Needs Supabase account

**Status:** 🟢 **Ready to deploy now!**

---

## ✅ Option 3: Windows Task Scheduler (AUTO START)

**Best for:** Local automation without terminal

### Setup Steps:

#### 1. Create a batch file: `sync-orders.bat`
```bash
@echo off
cd D:\asus-downloads\DhyafaTech-Management
node upsert-real-orders.mjs
```

Save as `D:\asus-downloads\DhyafaTech-Management\sync-orders.bat`

#### 2. Open Windows Task Scheduler:
- Press `Windows Key + R`
- Type: `taskschd.msc`
- Press Enter

#### 3. Create New Task:
- Right-click "Task Scheduler Library" → **Create Task...**
- General tab:
  - Name: `DhyafaTech ManagementOrder Sync`
  - Description: `Sync CS-Cart orders to database`
  - Check: "Run whether user is logged in or not"
  - Check: "Run with highest privileges"

#### 4. Trigger tab:
- Click **New...**
- Begin the task: **On a schedule**
- Recurring: **Daily**
- Every: **1** day
- Time: **Any time** (doesn't matter if repeat enabled)
- Advanced:
  - Check: "Repeat task every: 5 minutes"
  - For a duration of: **1 day** (repeats forever)
- Click OK

#### 5. Actions tab:
- Click **New...**
- Action: **Start a program**
- Program/script: `D:\asus-downloads\DhyafaTech-Management\sync-orders.bat`
- Click OK

#### 6. Conditions tab:
- Uncheck: "Start the task only if the computer is on AC power"

#### 7. Click OK to Create

### Test:
- Right-click task → **Run**
- Should sync orders immediately

### Verify (in Event Viewer):
- Open Event Viewer (`eventvwr.msc`)
- Windows Logs → Application
- Look for entries from Task Scheduler

**Pros:**
- Runs automatically every 5 minutes
- No terminal needed
- Runs on schedule even if user logs off
- Survives restarts

**Cons:**
- Only runs if computer is on
- Limited logging options
- Windows-specific

---

## 🚀 RECOMMENDED APPROACH

### Best Option: **Use Supabase Edge Functions** (Option 2)

Why?
1. ✅ **Already built** - Functions are created and fixed
2. ✅ **Zero setup** - Just deploy from Dashboard
3. ✅ **24/7 operation** - Runs in cloud, not dependent on your machine
4. ✅ **Secure** - API keys in Supabase Secrets, not in scripts
5. ✅ **Scalable** - Works regardless of machine availability
6. ✅ **Built for this** - Designed exactly for your use case

### Quick Deploy Checklist:

- [ ] Go to Supabase Dashboard
- [ ] Functions → cs-cart-sync → Deploy
- [ ] Functions → scheduled-cs-cart-sync → Deploy
- [ ] Settings → Secrets (verify 3 secrets are set)
- [ ] Check logs - should see sync every 5 minutes
- [ ] Done! ✅

---

## Quick Command Reference

```bash
# Option 1: Manual sync (one-time)
npm run upsert:orders

# Option 1: Automatic sync (local, every 5 min)
npm run upsert:orders:watch

# Test: Verify cron schedule works
node test-cron.mjs
```

---

## Current Status

| Method | Status | Action |
|--------|--------|--------|
| Edge Functions | ✅ Ready | Deploy from Dashboard |
| NPM Script | ✅ Ready | Run `npm run upsert:orders:watch` |
| Task Scheduler | ✅ Ready | Create batch file & task |

**Next Step:** Choose your automation method and follow the guide above!

---

**Recommendation:** Go with **Supabase Edge Functions (Option 2)** - it's production-ready and requires just a few clicks in the Dashboard! 🚀

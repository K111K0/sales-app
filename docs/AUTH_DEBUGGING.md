# Authentication Debugging Checklist

## Quick Fixes (Try These First)

### 1. Session Not Persisting After Refresh

```javascript
// Run in browser console to verify
localStorage.getItem('sb-DhyafaTech-Management-auth-token')
// Should show a token if logged in

// Check Supabase session
import { supabase } from './lib/supabase.ts'
const { data: session } = await supabase.auth.getSession()
console.log(session) // Should show user info if logged in
```

**If empty:**
- Clear cache: `localStorage.clear()`
- Ensure `.env.local` has correct Supabase URL and Key
- Restart dev server

### 2. Stuck in Processing When Logging In

**Check 1: Verify Credentials**
```javascript
// Test Supabase connection
import { supabase } from './lib/supabase.ts'
const result = await supabase.auth.signInWithPassword({
  email: 'your@email.com',
  password: 'your-password'
})
console.log(result)
```

**If error:** Credentials invalid or user doesn't exist
- Try signing up first instead of signing in
- Check email is correct

**Check 2: Verify Profiles Table Exists**
```javascript
// Check if profiles table is accessible
const { data, error } = await supabase.from('profiles').select('count(*)')
console.log(data, error)
```

**If error:** Table missing or RLS policy blocks access
- Run SQL schema from SETUP_GUIDE.md
- Ensure RLS policies are created

**Check 3: Network Request**
- Open DevTools > Network tab
- Try logging in
- Look for request to `supabase.co` 
- Check if it's blocked or timing out

### 3. Sign Up Creates User But Can't Login

**Root Cause:** Profile table not created for new user

**Solution:**
```javascript
// Manually create profile after signup
const userId = result.data.user.id
const email = result.data.user.email

const { error } = await supabase.from('profiles').insert({
  id: userId,
  email: email,
  role: 'sales',
  daily_overrides_used: 0,
  last_override_date: null
})
console.log(error) // Should be null on success
```

---

## Environment Check

### Verify Environment Variables

```bash
# Check if .env.local exists
ls -la .env.local  # macOS/Linux
dir .env.local     # Windows

# Contents should be:
# VITE_SUPABASE_URL=https://xxx.supabase.co
# VITE_SUPABASE_KEY=eyJ...
```

**If missing:**
1. Copy `.env.local.example` to `.env.local`
2. Fill in your actual Supabase credentials
3. Restart dev server (`npm run dev`)

### Get Your Supabase Credentials

1. Go to https://app.supabase.com
2. Select your project
3. Click "Settings" (bottom left)
4. Click "API"
5. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Anon Key** → `VITE_SUPABASE_KEY`

---

## Database Check

### Verify Tables Exist

1. Go to Supabase Dashboard
2. Click "SQL Editor"
3. Run:
```sql
SELECT tablename FROM pg_tables WHERE schemaname = 'public';
```

Should return:
- `profiles`
- `visits`

### Verify RLS Policies

```sql
-- Check policies on profiles table
SELECT * FROM pg_policies WHERE tablename = 'profiles';

-- Check policies on visits table
SELECT * FROM pg_policies WHERE tablename = 'visits';
```

Should return multiple policies for each table

### Test Row Access

```sql
-- As an authenticated user, can you see your profile?
SELECT * FROM profiles WHERE id = auth.uid();
```

---

## Browser Storage Check

### LocalStorage Keys

```javascript
// Check all Supabase-related keys
Object.keys(localStorage).filter(k => k.includes('sb') || k.includes('supabase'))

// Should see keys like:
// - "sb-{{project-id}}-auth-token"
// - "sb-{{project-id}}-auth"
```

### Clear All Auth Data

```javascript
// Remove all Supabase session data
const keys = Object.keys(localStorage).filter(k => k.includes('sb') || k.includes('supabase'))
keys.forEach(k => localStorage.removeItem(k))
console.log('Cleared', keys.length, 'items')
```

---

## Common Error Messages

### "Supabase URL is missing or using placeholder"
- ✅ Solution: Set `VITE_SUPABASE_URL` in `.env.local`

### "Supabase Key is missing or using placeholder"
- ✅ Solution: Set `VITE_SUPABASE_KEY` in `.env.local`

### "Invalid login credentials"
- ✅ Check email exists in Supabase
- ✅ Check password is correct
- ✅ Try signing up instead

### "relation 'public.profiles' does not exist"
- ✅ Run SQL schema from SETUP_GUIDE.md
- ✅ Or manually create table via Supabase UI

### "new row violates row-level security policy"
- ✅ RLS policies not set up correctly
- ✅ Run full SQL schema including policies

### "CORS error" or "blocked by CORS policy"
- ✅ Check Supabase project URL is accessible
- ✅ Try from different network (not corporate VPN)
- ✅ Check browser console for full error

---

## Step-by-Step Test

### Test 1: Can you connect to Supabase?

```javascript
import { supabase } from './lib/supabase.ts'

// Try a simple query
try {
  const { data, error } = await supabase.from('profiles').select('count(*)')
  if (error) throw error
  console.log('✅ Connected! Count:', data)
} catch (err) {
  console.error('❌ Connection failed:', err.message)
}
```

### Test 2: Can you create a user?

```javascript
// Try to sign up
const result = await supabase.auth.signUp({
  email: `test${Date.now()}@example.com`,
  password: 'Test@12345'
})

if (result.error) {
  console.error('❌ Signup failed:', result.error.message)
} else {
  console.log('✅ Signup success! User ID:', result.data.user?.id)
}
```

### Test 3: Can you retrieve the profile?

```javascript
const userId = result.data.user?.id

const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single()

if (error) {
  console.error('❌ Profile fetch failed:', error.message)
} else {
  console.log('✅ Profile fetched:', data)
}
```

### Test 4: Can you login?

```javascript
const login = await supabase.auth.signInWithPassword({
  email: 'your@email.com',
  password: 'your-password'
})

if (login.error) {
  console.error('❌ Login failed:', login.error.message)
} else {
  console.log('✅ Login success!')
}
```

---

## Get Help

### Check Logs

1. Browser Console (F12)
   - Look for red errors
   - Look for warnings about Supabase

2. Network Tab
   - Filter by "supabase"
   - Check response status (should be 200)
   - Check response body for error message

3. Application Tab
   - Check localStorage has `sb-` keys
   - Check values are not empty

### Supabase Dashboard Debugging

1. **Auth Logs**
   - Go to Authentication > Users
   - Check if user exists
   - Check verification status

2. **Database Logs**
   - Scroll right in Table Editor
   - Look at created timestamps
   - Check row count

3. **API Logs** (if available)
   - Logs > API
   - Look for failed requests
   - Check rate limits

---

## Nuclear Option (Reset Everything)

```bash
# 1. Stop dev server (Ctrl+C)

# 2. Clear all local data
rm -rf node_modules package-lock.json  # macOS/Linux
rmdir /s node_modules & del package-lock.json  # Windows

# 3. Clear browser storage
# Open DevTools > Application > Clear Storage > Clear All

# 4. Fresh install
npm install

# 5. Verify .env.local
cat .env.local  # macOS/Linux
type .env.local  # Windows

# 6. Start fresh
npm run dev
```

---

## Questions?

If still stuck:
1. Check SETUP_GUIDE.md
2. Read error message carefully
3. Google the error message
4. Check Supabase documentation: https://supabase.com/docs
5. Ask in Supabase Discord: https://discord.supabase.com

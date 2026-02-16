# Quick Start - Authentication Setup

## 🚀 30-Second Setup

### 1. Get Supabase Credentials
- Go to https://app.supabase.com
- Create project or use existing
- Settings > API > Copy URL and Anon Key

### 2. Create `.env.local`
```bash
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_KEY=your-anon-key-here
```

### 3. Create Database
Copy this entire block and run in Supabase SQL Editor:

```sql
create extension if not exists "uuid-ossp";
create extension if not exists "moddatetime";

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text,
  role text default 'sales' not null check (role in ('sales', 'manager', 'admin')),
  daily_overrides_used integer default 0,
  last_override_date text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists public.visits (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  customer_id text not null,
  check_in_time timestamp with time zone not null,
  check_out_time timestamp with time zone,
  status text default 'pending' check (status in ('pending', 'submitted', 'rejected')),
  notes text,
  photo_url text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default now()
);

alter table public.profiles enable row level security;
alter table public.visits enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can view own visits"
  on public.visits for select
  using (auth.uid() = user_id);

create policy "Users can insert visits"
  on public.visits for insert
  with check (auth.uid() = user_id);

create policy "Users can update own visits"
  on public.visits for update
  using (auth.uid() = user_id);

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger handle_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();
```

### 4. Run App
```bash
npm install
npm run dev
```

### 5. Test
- Sign up with email/password
- Refresh page - should stay logged in ✅
- Log out and log back in ✅

---

## ✅ Verification Checklist

- [ ] `.env.local` exists with credentials
- [ ] Supabase SQL executed without errors
- [ ] Can sign up
- [ ] Can log in
- [ ] Session persists after refresh
- [ ] App runs without console errors

---

## 🆘 If Login is Stuck

### Check 1: Credentials
```javascript
// Browser console (F12)
import { supabase } from './lib/supabase.ts'
const { data: session } = await supabase.auth.getSession()
console.log(session) // Should show user if logged in, null if not
```

### Check 2: Tables Exist
```javascript
const { data, error } = await supabase.from('profiles').select('count(*)')
console.log(error) // Should be null
```

### Check 3: Restart Dev Server
```bash
# Stop: Ctrl+C
# Start: npm run dev
```

---

## 📚 Full Guides

- **Setup Guide:** See `SETUP_GUIDE.md`
- **Debugging:** See `AUTH_DEBUGGING.md`
- **Changes Made:** See `AUTH_FIXES_SUMMARY.md`

---

## 🔑 Key Changes Made

1. ✅ **Session now persists** after page refresh
2. ✅ **Login no longer gets stuck** in processing
3. ✅ **Profile auto-created** on signup
4. ✅ **Better error handling** - doesn't block auth

---

## 💡 Pro Tips

### Test in Console
```javascript
import { supabase } from './lib/supabase.ts'

// Sign up
await supabase.auth.signUp({
  email: 'test@example.com',
  password: 'Test@12345'
})

// Sign in
await supabase.auth.signInWithPassword({
  email: 'test@example.com',
  password: 'Test@12345'
})

// Check session
const { data: { session } } = await supabase.auth.getSession()
console.log(session?.user?.email)
```

### Clear Local Auth
```javascript
// Remove all auth data
Object.keys(localStorage)
  .filter(k => k.includes('sb'))
  .forEach(k => localStorage.removeItem(k))

// Reload page
location.reload()
```

---

**Everything is configured and ready to use. Just fill in your Supabase credentials and run the SQL!**

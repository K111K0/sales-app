# Dhyafatech Management - Setup & Troubleshooting Guide

## Authentication & Supabase Setup

### Prerequisites
- Supabase account (free tier available at https://supabase.com)
- Node.js 18+ and npm installed

### Step 1: Create Supabase Project

1. Go to https://app.supabase.com and sign up/login
2. Create a new project or select existing one
3. Note the Project URL and Anon Key (Settings > API)

### Step 2: Configure Environment Variables

1. Copy `.env.local.example` to `.env.local`
2. Fill in your Supabase credentials:
   ```
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_KEY=your-anon-key
   ```

### Step 3: Create Database Tables

Run this SQL in Supabase SQL Editor (SQL > New Query):

```sql
-- Enable extensions
create extension if not exists "uuid-ossp";
create extension if not exists "moddatetime";

-- Create profiles table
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

-- Create visits table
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

-- Create RLS policies
alter table public.profiles enable row level security;
alter table public.visits enable row level security;

-- Profiles: Users can read their own, admins can read all
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Admins can view all profiles"
  on public.profiles for select
  using ((select role from profiles where id = auth.uid()) = 'admin');

-- Profiles: Users can update their own
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Visits: Users can read their own, admins can read all
create policy "Users can view own visits"
  on public.visits for select
  using (auth.uid() = user_id);

create policy "Admins can view all visits"
  on public.visits for select
  using ((select role from profiles where id = auth.uid()) = 'admin');

-- Visits: Users can insert their own visits
create policy "Users can insert visits"
  on public.visits for insert
  with check (auth.uid() = user_id);

-- Visits: Users can update their own
create policy "Users can update own visits"
  on public.visits for update
  using (auth.uid() = user_id);

-- Create trigger for updated_at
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

### Step 4: Run the Application

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:5173`

---

## Troubleshooting

### Issue: "Can't log in - stuck in processing"

**Causes:**
1. Supabase credentials are invalid
2. Network connection to Supabase is blocked
3. `profiles` table doesn't exist
4. User profile not created automatically

**Solutions:**
1. Check `.env.local` has correct credentials
2. Test Supabase connection:
   ```bash
   # In browser console:
   import { supabase } from './lib/supabase.ts'
   await supabase.auth.getSession()
   ```
3. Verify `profiles` table exists in Supabase
4. Check browser console for specific error messages
5. Clear browser cache/localStorage and retry

### Issue: "Logged out after refresh"

**Causes:**
1. Session not persisted in localStorage
2. `initializeAuth()` not completing before page load
3. Supabase session timeout

**Solutions:**
1. Check browser DevTools > Application > Local Storage for `sb-*` keys
2. Ensure Supabase URL/Key are correct
3. Check browser console for auth errors
4. Try logging in again

### Issue: "Supabase not working"

**Diagnostics:**

```typescript
// Run in browser console
import { supabase } from './lib/supabase.ts'

// Test connection
const { data, error } = await supabase.from('profiles').select('count(*)')
console.log(data, error)

// Test auth
const { data: auth } = await supabase.auth.getSession()
console.log(auth)
```

**Common Problems:**

1. **Invalid Credentials**
   - Go to Supabase Dashboard > Settings > API
   - Copy correct URL and Anon Key
   - Update `.env.local`
   - Restart dev server

2. **CORS Issues**
   - Ensure Supabase is publicly accessible
   - Check Supabase project isn't in private mode

3. **Missing Tables**
   - Copy and run SQL schema above in Supabase SQL Editor
   - Verify tables appear in Table Editor

4. **Network Issues**
   - Check browser Network tab for failed requests
   - Verify Supabase domain isn't blocked
   - Try from different network

### Issue: "Profile table errors"

**Solution:**

If profile creation fails, manually create test user:

```sql
-- In Supabase SQL Editor

-- 1. Create auth user (replace email/password)
INSERT INTO auth.users (email, encrypted_password, email_confirmed_at)
VALUES ('test@example.com', crypt('password123', gen_salt('bf')), now());

-- 2. Get the user ID from above query result
-- 3. Create corresponding profile
INSERT INTO public.profiles (id, email, role)
VALUES ('<user-id-from-above>', 'test@example.com', 'sales');
```

---

## Environment Variables Reference

```
VITE_SUPABASE_URL      Required. Your Supabase project URL
VITE_SUPABASE_KEY      Required. Your Supabase anon key
```

## Quick Start Checklist

- [ ] Supabase project created
- [ ] `.env.local` file created with credentials
- [ ] Database tables created via SQL
- [ ] RLS policies configured
- [ ] `npm install` completed
- [ ] `npm run dev` running
- [ ] Can access `http://localhost:5173`
- [ ] Can sign up for new account
- [ ] Can log in with created account
- [ ] Session persists after page refresh

---

## API Reference

### Authentication Flow

```
User enters email/password
        ↓
Login component calls: supabase.auth.signInWithPassword()
        ↓
Supabase validates credentials
        ↓
Auth state change listener fires in store.ts
        ↓
initializeAuth() fetches user profile from 'profiles' table
        ↓
Store updates with authenticated user data
        ↓
App navigates to dashboard
```

### Session Persistence

- Supabase automatically stores session in `localStorage` (key: `sb-*`)
- On app load, `App.tsx` calls `initializeAuth()`
- Store checks for existing session via `supabase.auth.getSession()`
- If session exists, profile is loaded and restored

---

## Development Tips

1. **Monitor Auth State**
   ```typescript
   // Add to any component to debug
   useEffect(() => {
     const { data: { subscription } } = supabase.auth.onAuthStateChange(
       (event, session) => {
         console.log('Auth event:', event, session?.user?.email);
       }
     );
     return () => subscription?.unsubscribe();
   }, []);
   ```

2. **Test Without Supabase**
   - Mock data is available in `services/api.ts` (RAW_LOCATIONS, CUSTOMERS)
   - Temporarily bypass auth for testing UI

3. **Reset Auth**
   - Clear localStorage: `localStorage.clear()`
   - Sign out: `supabase.auth.signOut()`
   - Check Supabase Sessions in project dashboard

---

## Contact & Support

- Supabase Docs: https://supabase.com/docs
- Supabase Community: https://discord.supabase.com
- Check browser console for detailed error messages

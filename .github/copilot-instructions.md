# GitHub Copilot Instructions for Dhyafatech Management

## KEY PRACTICES - READ FIRST

**Validation Framework (Apply Before ANY Answer):**
1. **Claim?** → What assertion am I making?
2. **Validate?** → Can I verify this with minimum 2 sources?
3. **Compare?** → Does evidence align or conflict?
4. **Gap?** → What am I not seeing?
5. **Report?** → Communicate findings transparently

**Rules:**
- Every claim = minimum 2-source validation
- Mismatch found = investigation required, not ignored
- Always ask: "What am I not seeing?"
- Reference this framework before complex tasks

---

## TOP PRIORITY - UNTOUCHABLE RULES

✅ **RULE 1:** DATA EXISTS in Supabase (`orders`, `calls`, `visits`, `users`, etc.) - DO NOT QUESTION DATA EXISTENCE  
✅ **RULE 2:** URL, API keys, ANON keys are 100% CORRECT - NO TOUCHING `.env.local`  
✅ **RULE 3:** Tables schema is defined in SQL files and TypeScript types (see `public-tables.sql`, `admin-tables.sql`)  
✅ **RULE 4:** **When data doesn't appear = CODE ISSUE ONLY** - Trace line by line from start to end  

**Known Issues Resolved:**
- RLS Policies block ANON key but not SERVICE key → Apply `FIX_RLS_POLICIES.sql` if data doesn't show
- Queries are correct; filtering/processing may need audit

If something isn't working:

Check the function implementation
Verify type definitions and mappings
Trace the import chain
Review how the function is being called
Inspect argument transformation
Validate return value handling
The code is the source of truth. If it's correct, the issue is likely with the data or environment. If it's incorrect, fix the code and add comments to prevent future confusion. Always ensure type safety and proper error handling in all functions.
## Architecture Overview

**Tech Stack:** TypeScript + React 19 (functional components) + Vite + Zustand + Supabase + Tailwind CSS

This is a field sales management app with real-time GPS tracking, visit workflows, call logging, and admin oversight. The core workflows are:
1. **Visit Check-In:** 3-stage wizard (timer → details → proof) with geofence verification at `pages/CheckIn.tsx`
2. **Call Logging:** Minimal state tracking via store at `pages/Calls.tsx`
3. **Admin Telemetry:** Audit logging of all sensitive actions routed through `services/api.ts → api.createAuditLog()`
4. **Auth:** Supabase session persistence with auto-profile creation (see `store.ts:initializeAuth()`)

**Data Model** (`types.ts`):
- **Customer:** id, name, location (coords), classType (A-E), district, phone
- **Visit:** 3-stage enum system: `DecisionMakerStatus` → `InterestLevel` → `NextAction` (not old "outcome" field)
- **Call:** callStatus enum (initiated/completed/etc)
- **User Role:** Enum includes ADMIN/MANAGER/SUPERVISOR/FULL_ADMIN (case-sensitive in RLS)

## State Management & Persistence

**Zustand store** (`store.ts`) manages:
- Auth state (user id/name/role, recovered from Supabase on app load)
- Active visit/call (persisted to localStorage at keys `salespro_active_visit` / `salespro_active_call`)
- Customer/visit/call lists (fetched from Supabase on demand)
- Override state (3 daily geofence overrides per user, stored in localStorage by userId)
- Audit logs (admin-only fetch)

**Critical workflows in store:**
- `initializeAuth()`: Async, checks Supabase session, auto-creates user profile if missing, prevents duplicate calls via `authInitialized` flag
- `startVisit()`: Sets activeVisit with startTime & startLocation (for geofence calculations)
- `checkIn()`: Calls `api.submitVisit()`, clears localStorage, updates visits list
- `logActivity()`: Wraps `api.createAuditLog()` for abuse detection

## Visit Check-In Workflow (Most Complex Feature)

**Location**: `pages/CheckIn.tsx` (787 lines). Three-step form with geofence protection:

1. **Step 1 (Timer):** User taps large button to start visit (calls `startVisit()` to store startLocation), elapsed time counts up. On checkout, moves to Step 2.
2. **Step 2 (Details):** Three mandatory questions:
   - "Who did you meet?" → `DecisionMakerStatus` enum (MET_DECISION_MAKER | MET_EMPLOYEE_ONLY | NO_CONTACT)
   - "What was the outcome?" → `InterestLevel` enum (HIGH_IMMEDIATE | MEDIUM_CONSIDERING | LOW_INTEREST | EMPLOYEE_COOPERATIVE | CLOSED_TEMPORARY | etc)
   - "Next action?" → `NextAction` enum (CREATE_ORDER_NOW | SEND_QUOTATION_NOW | FOLLOW_UP_24H | etc)
   - Plus notes & optional photo upload
3. **Step 3 (Geofence Check & Submit):** On submit:
   - Fetch current GPS location via `getCurrentPosition()` from `utils/location.ts`
   - Calculate distance from startLocation to endLocation
   - If **> 100 meters (0.1 km):** Show geofence alert modal with override option
   - If override consumed (3/day limit tracked in store): Bypass check
   - If no overrides left: Block submission, show admin contact message
   - Valid submission calls `checkIn()` which saves visit to Supabase

**Key constraints:**
- Geofence 100m from **start location**, not customer pin (prevents location spoofing mid-visit)
- Photo/proof optional but encouraged (uploaded to Supabase Storage via `api.submitVisit()`)
- Urgent actions (e.g., CREATE_ORDER_NOW) trigger admin alerts

## Admin Features & Role-Based Access

**Access Control:**
- Routes protected via `PrivateRoute` wrapper in `App.tsx` with role check
- Admin portal at `pages/AdminPortal.tsx` accessible only to: ADMIN | MANAGER | SUPERVISOR | FULL_ADMIN
- Each admin page verifies role again via `useStore().user.role`

**Audit Logging** (`services/api.ts:createAuditLog()`):
- Every admin action: user_id, user_name, user_role, action_type, component, JSON payload
- Viewable in `pages/AuditLogs.tsx` (admin-only)
- Used for fraud detection (e.g., suspicious location discrepancies)

**Toast Notifications:**
- Custom Toast context defined in `AdminPortal.tsx` (not Sonner toast, to allow role-based rendering)
- Usage: `const { addToast } = useContext(ToastContext)` → `addToast('message', 'success'|'error'|'warning'|'info')`

## API Layer & Supabase Integration

**All Supabase calls go through** `services/api.ts` which exports:
- `fetchCustomers()`: Loads from `customers_import` table
- `submitVisit()`: Inserts to `visits` table with geofence metadata
- `fetchCalls()`: Loads from `calls` table
- `createAuditLog()`: Inserts to `audit_logs` table
- Profile auto-creation handled in `api.getOrCreateProfile()` on first login

**Supabase client** at `lib/supabase.ts` reads env vars:
- `VITE_SUPABASE_URL` (required)
- `VITE_SUPABASE_ANON_KEY` or `VITE_SUPABASE_KEY` (required)

**RLS Policies:** Enforced server-side. Ensure user's `auth.uid()` matches `user_id` in tables for non-admin reads. Admins have broader read access.

## Localization (i18n)

- Source: `i18n/useTranslation.ts` returns `{ t, currentLanguage, setLanguage }`
- Translations: `translations/en.json` (English) and `translations/ar.json` (Arabic)
- **Critical:** All new UI strings must be added to BOTH JSON files with professional human translation for Arabic (do not auto-translate)
- Usage: `const { t } = useTranslation()` → `t('visits.title')`
- Language toggle via `components/LanguageSwitcher.tsx`

## Styling & Design System

- **Tailwind CSS**: All utilities in `tailwind.config.js` with custom color palette
- **Custom colors**: glass-100/200/300 (backgrounds), glass-muted (text), border-glass, brand-400/500, etc.
- **Common patterns:**
  - Glass effect: `bg-glass-100 border border-border-glass rounded-2xl backdrop-blur-xl`
  - Gradients: `bg-gradient-to-br from-[color]/10 to-[color]/10`
  - Animations: `animate-in fade-in`, `hover:scale-105`, `transition-all duration-300`
- Refer to `CSS_DOCUMENTATION.md` for full palette

## AI & Gemini Integration

**Voice Assistant** (`components/VoiceAssistant.tsx`):
- Uses Gemini Live API (real-time streaming audio)
- Modality: AUDIO_AND_TEXT
- Audio context: 16kHz input, 24kHz output
- Connects via `getLiveClient()` from `services/gemini.ts`

**Other Gemini features**:
- `generateDailyBriefingAudio()`: Text-to-speech summary for dashboard briefing
- `draftFollowUpEmail()`: Generate personalized follow-up email based on visit outcome

**API Key:** `GEMINI_API_KEY` from `.env.local` (use `@google/genai` v1.38.0+)

## Testing & Debugging

**Session Persistence:** Apps should survive page refresh. Check `store:initializeAuth()` runs on mount and restores user via Supabase session.

**Geofence Issues:** 
- Restart active visit if location changes > 50m (debounced 500ms per location update)
- Test with mock coords or desktop Chrome DevTools geolocation override
- Check localStorage keys: `salespro_active_visit` and `salespro_active_call`

**Common Errors:**
- "PGRST205" → missing Supabase tables (run `FIX_MISSING_SUPABASE_TABLES.sql`)
- Auth fails on login → check `AUTH_DEBUGGING.md`, verify `.env.local` vars set
- Visits won't save → verify RLS policies allow user to insert to `visits` table

## Coding Conventions

- Use `async/await` for all Supabase calls (error handling via try/catch)
- Component state: React hooks + Zustand for truly global state only
- Type safety: **Never use `any`** unless unavoidable (Gemini session currently uses it due to SDK limitations)
- Error messages: Call `logSupabaseError()` helper in `api.ts` for structured logging
- Comments: Document complex enums, geofence logic, and RLS dependencies

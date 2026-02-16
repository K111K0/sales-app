# DhyafaTech Management Monorepo Structure & Ultra-Detailed Guide for AI Agent

## Project Overview
DhyafaTech Management is a sophisticated monorepo containing two tightly integrated applications:
- **App** (`pages/` routes, components prioritized for mobile/field): Field sales management platform for sales reps with real-time GPS tracking, visit workflows, and call logging
- **Admin** (`pages/AdminPortal.tsx`, admin-specific pages): Admin portal for managers, supervisors, and full admins with auditing, telemetry, and role-based oversight

Both apps share core logic, types, and utilities via a single repository for streamlined development, deployment, and maintenance. The architecture is designed for:
- **Data consistency**: Single Supabase instance for both apps
- **Code reuse**: Shared API layer (`services/api.ts`), types (`types.ts`, `types.admin.ts`), and utilities
- **Secure access**: RLS policies ensure role-based data isolation
- **Scalability**: Vite + React 19 enable fast hot-reload development and optimized production builds

---

## Directory Structure (Detailed)
```
Root/
├── App.tsx                         # Entry point, routing setup, PrivateRoute wrapper
├── index.tsx                       # React 19 root mount, hydration
├── index.html                      # HTML template, Vite entry
├── index.css                       # Global styles, Tailwind directives
├── vite.config.ts                 # Vite configuration, build optimizations
├── tsconfig.json                  # TypeScript compiler options, strict mode
├── package.json                   # Dependencies, scripts, Vite metadata
├── tailwind.config.js             # Design system (colors, spacing, animations)
├── postcss.config.js              # PostCSS plugins (Tailwind, Autoprefixer)
│
├── components/                    # Shared components used by both app & admin
│   ├── AdminGuard.tsx            # Access control wrapper (verifies admin role)
│   ├── AdminLayout.tsx           # Admin-specific layout (sidebar, top bar)
│   ├── ProtectedRoute.tsx        # Route protection with role checks, fallback to login
│   ├── CustomerCard.tsx          # Card component for customer display
│   ├── RouteCard.tsx             # Route/territory display component
│   ├── StatCard.tsx              # Statistics card (visits, calls, etc.)
│   ├── LocationStatus.tsx        # GPS/location permission indicator
│   ├── MapViz.tsx                # Map visualization (customer pins, routes)
│   ├── VoiceAssistant.tsx        # Gemini Live API voice interface
│   ├── ErrorBoundary.tsx         # Error fallback rendering
│   ├── Layout.tsx                # Common layout wrapper (header, footer)
│   ├── LanguageSwitcher.tsx      # i18n language picker (en/ar)
│   ├── ThemeToggle.tsx           # Dark/light theme toggle
│   └── PWAInstallModal.tsx       # Progressive Web App install prompt
│
├── constants/
│   └── roles.ts                  # Enum: ADMIN, MANAGER, SUPERVISOR, FULL_ADMIN (case-sensitive!)
│
├── hooks/                         # Custom React hooks
│   └── ... (useAuth, useLocation, useVisit, useCall, custom logic)
│
├── i18n/
│   └── useTranslation.ts         # Hook returns { t, currentLanguage, setLanguage }
│
├── lib/
│   └── supabase.ts               # Supabase client init (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
│
├── pages/                         # Routes (both app & admin)
│   ├── CheckIn.tsx               # Visit 3-step wizard (timer → details → geofence)
│   ├── Calls.tsx                 # Call logging with minimal state
│   ├── AdminPortal.tsx           # Admin dashboard hub (ToastContext provider)
│   ├── AuditLogs.tsx             # View all audit logs (admin-only)
│   ├── Dashboard.tsx             # Admin telemetry & KPIs
│   ├── UserManagement.tsx        # Admin user CRUD
│   └── ... (other pages)
│
├── public/                        # Static assets
│   ├── index.html
│   ├── icon-192.png
│   └── manifest.json             # PWA manifest
│
├── scripts/                       # Automation & utilities
│   ├── upsert-real-orders.mjs     # Sync CS-Cart orders to Supabase
│   ├── setup-email-mapping.mjs    # Email field mapping automation
│   └── ... (other automation)
│
├── services/
│   ├── api.ts                    # ALL Supabase calls (fetchCustomers, submitVisit, createAuditLog, etc.)
│   └── gemini.ts                 # Gemini API (voice, text-to-speech, email drafting)
│
├── store.ts                       # Zustand global state (auth, activeVisit, activeCall, overrides)
│
├── supabase/
│   ├── public-tables.sql         # Schema: customers, visits, calls, users
│   ├── admin-tables.sql          # Schema: audit_logs, admin settings
│   └── ... (migrations, seed data)
│
├── translations/
│   ├── en.json                   # English strings (key: "visits.title" → "Visit Check-In")
│   └── ar.json                   # Arabic strings (MUST be professional human translation)
│
├── types.ts                       # Core types: Customer, Visit, Call, User, enums
├── types.admin.ts                # Admin-specific types: AuditLog, AdminSettings
│
├── utils/
│   ├── location.ts               # getCurrentPosition(), distance calculations, geofence logic
│   ├── validation.ts             # Field validators, enums checks
│   └── ... (helpers, formatters)
│
├── docs/                          # Master documentation
│   ├── copilot-instructions.md   # AI AGENT MASTER GUIDE (validation framework, untouchable rules)
│   ├── CSS_DOCUMENTATION.md      # Design system reference
│   ├── AUTH_DEBUGGING.md         # Session, auth, and login troubleshooting
│   ├── BNPL_INTEGRATION_GUIDE.md # Buy-now-pay-later feature docs
│   ├── COMPREHENSIVE_SUPABASE_AND_RLS_REVIEW.md # DB architecture
│   └── ... (50+ detailed guides)
│
├── MONOREPO_STRUCTURE_GUIDE.md   # THIS FILE: Master reference for monorepo structure
├── DATA_REFERENCE_AUTHORITY.json # Authority: all valid data shapes
├── USER_REFERENCES_AUTHORITY.json # Authority: user roles, permissions
├── supabase.yaml                 # Supabase CLI config
└── ... (other files)
```

---

## Monorepo Approach (Deep Dive)

### Architecture Pattern
This is a **shared codebase monorepo** (not multi-package), where:
- Single `package.json`, single build output, single deployment
- App and Admin coexist in same codebase, separated by **routes & role checks**
- Shared layers: types, utils, API, i18n, styles
- Separated layers: pages, admin-specific components, access control

### Why This Pattern?
1. **Data Consistency**: Single Supabase ensures no sync issues between app and admin
2. **Code Reuse**: No duplication of types, API calls, validation logic
3. **Unified Deployment**: Feature lands everywhere at once, no version mismatch
4. **Faster Development**: Developers edit core once, affects both apps
5. **Simplified Maintenance**: One build process, one testing suite

### Tech Stack Rationale

#### Vite + React 19
- **Why Vite**: Lightning-fast HMR (hot module reload), tree-shaking, optimized builds
- **Why React 19**: Functional components + hooks, automatic batching, Suspense support
- **Import paths**: Absolute paths via `tsconfig.json` for clean imports
- **Bundle size**: Lazy-load admin pages to keep app bundle lean

#### Zustand for State Management
- **Why Zustand over Redux**: Minimal boilerplate, TypeScript-friendly, smaller bundle
- **Store structure** (`store.ts`):
  ```
  {
    user: { id, name, role },
    activeVisit: { customerId, startTime, startLocation, ... },
    activeCall: { customerId, callStatus, ... },
    overrides: { [userId]: number }, // 3/day limit tracked in localStorage
    visits: Visit[],
    calls: Call[],
    customers: Customer[],
    auditLogs: AuditLog[],
    // methods: startVisit, checkIn, logCall, logActivity, setUser, ...
  }
  ```
- **Persistence**: `localStorage` for active visit/call, Supabase session for auth
- **When to use store**: Global state only (auth, active workflow). Component state: React hooks

#### Supabase for Backend
- **Database**: PostgreSQL with RLS policies (row-level security)
- **Auth**: Session management, auto session recovery on page refresh
- **Storage**: Photo/proof uploads to Supabase Storage (bucket name: typically `proofs`)
- **Realtime**: Optional subscriptions for live updates (not heavily used yet)
- **Why Supabase**: Open-source, PostgreSQL standard, easy RLS, fast to prototype

#### Tailwind CSS for Styling
- **Why Tailwind**: Utility-first, tiny bundle, consistent design system
- **Custom Palette** in `tailwind.config.js`:
  ```
  colors: {
    glass: { 100, 200, 300 },  // Light backgrounds
    glass-muted,               // Text color
    border-glass,              // Borders
    brand: { 400, 500 },       // Primary brand colors
    ...
  }
  ```
- **Design Tokens**: All reusable via Tailwind classes, no magic numbers
- **Responsive**: Breakpoints: `sm:`, `md:`, `lg:`, `xl:`

#### i18n for Localization
- **Languages**: English (en) and Arabic (ar) only
- **Not auto-translated**: Arabic MUST be professional human translation
- **Hook-based**: `const { t, currentLanguage, setLanguage } = useTranslation()`
- **Usage**: `t('visits.title')` → looks up key in `translations/[lang].json`
- **When adding strings**: Update BOTH `en.json` AND `ar.json` at same time, or tests will fail

#### Gemini API for AI Features
- **Voice Assistant** (`components/VoiceAssistant.tsx`): Real-time audio streaming
- **Daily Briefing**: Text-to-speech summary of visits/calls
- **Email Drafting**: Generate personalized follow-up emails from visit context
- **API Version**: `@google/genai` v1.38.0+
- **Auth**: `GEMINI_API_KEY` from `.env.local`

---

## Core Functions & Detailed Workflows

### APP WORKFLOWS

#### 1. Visit Check-In (3-Step Wizard)
**File**: `pages/CheckIn.tsx` (787 lines)  
**Purpose**: Record sales rep's field visit with time, location, decision maker info, and outcome

**Step 1: Timer (Start Visit)**
- User taps "Start Visit" button
- Calls `store.startVisit()` which:
  - Records `startTime = Date.now()`
  - Records `startLocation = { latitude, longitude }` via GPS
  - Sets `activeVisit` in store
  - Persists to `localStorage: salespro_active_visit`
- Large timer displays elapsed minutes:seconds
- User works on-site (meeting decision makers, presenting products)
- When done, tap "Check Out" → move to Step 2

**Step 2: Details (Questionnaire)**
Three mandatory multi-choice fields:
1. **"Who did you meet?"** → `DecisionMakerStatus` enum:
   - `MET_DECISION_MAKER`: Spoke to owner/decision authority
   - `MET_EMPLOYEE_ONLY`: Spoke to staff/employees only
   - `NO_CONTACT`: Site visited but no one available
   
2. **"What was the outcome?"** → `InterestLevel` enum:
   - `HIGH_IMMEDIATE`: Decision maker showed strong interest, ready to purchase
   - `MEDIUM_CONSIDERING`: Interested but wants to review/think
   - `LOW_INTEREST`: Shows interest but unlikely to buy
   - `EMPLOYEE_COOPERATIVE`: Employee supportive, refer to manager
   - `CLOSED_TEMPORARY`: Not interested now, try later
   - `CLOSED_PERMANENTLY`: Not interested, remove from list
   - etc.

3. **"Next action?"** → `NextAction` enum:
   - `CREATE_ORDER_NOW`: Immediate sale, process now
   - `SEND_QUOTATION_NOW`: Send proposal, waiting for response
   - `FOLLOW_UP_24H`: Call or visit within 24 hours
   - `FOLLOW_UP_WEEK`: Schedule follow-up within 7 days
   - `SCHEDULE_DEMO`: Arrange product demo
   - etc.

Plus optional:
- Notes text field (free form)
- Photo upload (proof of visit, optional but encouraged)

**Step 3: Geofence Verification & Submit**
- Fetch current GPS location via `utils/location.ts:getCurrentPosition()`
- Calculate distance from `startLocation` to `endLocation` using Haversine formula
- **Geofence logic**:
  - If distance **≤ 100 meters**: Proceed to submit
  - If distance **> 100 meters**: Show modal: "You've moved too far from visit start location. This could indicate spoofing. Use override? (X overrides remaining)"
    - If user confirms override: Consume 1 override from store (max 3/day), proceed
    - If no overrides left: Block submission, show "Contact admin for override"
  - Geofence distance measured from **START** location, not customer pin (prevents mid-visit location hopping)

**Submit Action**:
- Call `store.checkIn()` which:
  - Calls `api.submitVisit()` with payload:
    ```
    {
      userId, customerId, startTime, endTime, elapsed,
      startLocation, endLocation, distance,
      decisionMaker: DecisionMakerStatus,
      interest: InterestLevel,
      nextAction: NextAction,
      notes, photoUrl (if uploaded)
    }
    ```
  - Inserts to Supabase `visits` table
  - Clears `localStorage: salespro_active_visit`
  - Clears `store.activeVisit`
  - Refreshes `store.visits` list
  - Shows toast: "Visit saved successfully"

**Geofence Override Tracking**:
- Stored in `store.overrides: { [userId]: number }`
- Persisted to localStorage key: `salespro_override_[userId]_[date]`
- Reset daily at midnight
- Limit: 3 per day per user

---

#### 2. Call Logging
**File**: `pages/Calls.tsx`  
**Purpose**: Quick log of phone/virtual calls to customers

**Features**:
- Minimal state: `activeCall` in store (just customerId, callStatus, startTime)
- Quick entry: tap customer, select callStatus (initiated/completed/no-answer/etc), save
- No geofence: Location not required for calls
- Auto-clear: On submit, clears `activeCall`, refreshes calls list

**Data Model**:
```
Call {
  id: UUID,
  userId: UUID,
  customerId: UUID,
  callStatus: Enum, // initiated | completed | no_answer | voicemail | rescheduled
  duration: number, // seconds
  notes: string,
  timestamp: DateTime,
}
```

---

#### 3. Session Persistence & Auth
**File**: `store.ts:initializeAuth()`  
**Purpose**: Restore user session on app load

**Flow**:
1. App mounts (`App.tsx` useEffect)
2. Calls `store.initializeAuth()` (guarded by `authInitialized` flag to prevent doubles)
3. Checks Supabase session via `supabase.auth.getSession()`
4. If session exists:
   - Fetch user's profile from `users` table
   - Restore `user: { id, name, role }` to store
   - Mark `isAuthenticated = true`
5. If no session: Stay on login page
6. If user profile missing: Call `api.getOrCreateProfile()` to auto-create

**Why**: Users should stay logged in after page refresh (normal app behavior)

---

### ADMIN WORKFLOWS

#### 1. Admin Portal Dashboard
**File**: `pages/AdminPortal.tsx`  
**Purpose**: Central hub for admin oversight, telemetry, and controls

**Features**:
- ToastContext provider (custom toast notifications)
- Role check: redirects non-admins to app
- Navigation to sub-pages: Audit Logs, User Management, Telemetry, etc.
- Real-time stats: Total visits today, calls, pending orders, etc.

**Toast System** (Not Sonner, custom implementation):
```
const { addToast } = useContext(ToastContext);
addToast('Action completed', 'success'); // or 'error', 'warning', 'info'
```

---

#### 2. Audit Logging & Telemetry
**File**: `pages/AuditLogs.tsx`  
**Purpose**: View all sensitive actions performed by sales reps and admins

**What gets logged**:
- Visit submission (user_id, customerId, location, decision info)
- Call logged
- Override used (geofence bypass)
- Admin actions: user created/edited/disabled, data exported, etc.
- Suspicious patterns: Location jumps > 50km, too many visits in impossible time

**Data Model**:
```
AuditLog {
  id: UUID,
  timestamp: DateTime,
  user_id: UUID,
  user_name: string,
  user_role: Enum, // role at time of action
  action_type: string, // 'visit_submitted', 'override_used', 'user_created', etc.
  component: string, // page/component path
  payload: JSON, // full context (ids, values, old/new if applicable)
  ipAddress?: string,
}
```

**Audit API** (`services/api.ts:createAuditLog()`):
```typescript
await api.createAuditLog({
  action_type: 'visit_submitted',
  component: 'CheckIn.tsx',
  payload: { customerId, interest, nextAction, distance }
});
```

---

#### 3. Role-Based Access Control
**File**: `components/ProtectedRoute.tsx`, `constants/roles.ts`  
**Purpose**: Restrict pages/features by user role

**Roles** (case-sensitive enum):
```
ADMIN        // Full system access, can manage users
MANAGER      // Oversee teams, view all audit logs, approve actions
SUPERVISOR   // Oversee subset of teams
FULL_ADMIN   // Alternative admin designation
```

**Route Protection**:
- All admin routes wrapped in `ProtectedRoute` → checks `user.role` against allowed roles
- Fallback: redirect to login if unauthorized
- Double-check in page components via `const user = useStore().user; if (!user.isAdmin) return <Unauthorized />`

---

### SHARED FUNCTIONS

#### 1. API Layer (`services/api.ts`)
**Purpose**: Single source of truth for all Supabase calls

**Key Functions**:
- `fetchCustomers()`: Get all customers from `customers_import` table (paginated)
- `submitVisit(payload)`: Insert to `visits` table with geofence metadata
- `fetchVisits(userId, dateRange)`: Get user's visits with filtering
- `fetchCalls(userId)`: Get user's calls
- `createAuditLog(action, payload)`: Log sensitive action to `audit_logs` table
- `getOrCreateProfile()`: Ensure user profile exists in `users` table
- `uploadProof(file, visitId)`: Upload photo to Supabase Storage, get signed URL
- `fetchAuditLogs(filters)`: Admin-only fetch all audit logs
- `updateUserRole(userId, newRole)`: Admin function to change user role

**Error Handling Pattern**:
```typescript
try {
  const { data, error } = await supabase.from('visits').insert([...]);
  if (error) throw error;
  return data;
} catch (err) {
  logSupabaseError(err, 'submitVisit');
  throw new UserFriendlyError('Failed to save visit. Try again.');
}
```

---

#### 2. Location Utilities (`utils/location.ts`)
**Purpose**: GPS, geofence, and distance calculations

**Functions**:
- `getCurrentPosition()`: Fetch device GPS, returns `{ latitude, longitude }`
- `haversineDistance(loc1, loc2)`: Calculate distance in km
- `isWithinGeofence(start, end, radius = 0.1)`: Check if end is within radius km of start
- `formatCoords(lat, lon)`: Format for display

---

#### 3. Types (Type Safety)
**Files**: `types.ts`, `types.admin.ts`  
**Purpose**: Single source of truth for all data shapes

**Core Types** (`types.ts`):
```typescript
interface Customer {
  id: UUID;
  name: string;
  location: { latitude: number; longitude: number };
  classType: 'A' | 'B' | 'C' | 'D' | 'E';
  district: string;
  phone: string;
  email?: string;
}

enum DecisionMakerStatus {
  MET_DECISION_MAKER = 'met_decision_maker',
  MET_EMPLOYEE_ONLY = 'met_employee_only',
  NO_CONTACT = 'no_contact',
}

enum InterestLevel {
  HIGH_IMMEDIATE = 'high_immediate',
  MEDIUM_CONSIDERING = 'medium_considering',
  LOW_INTEREST = 'low_interest',
  // ... more
}

interface Visit {
  id: UUID;
  userId: UUID;
  customerId: UUID;
  startTime: DateTime;
  endTime: DateTime;
  startLocation: { latitude: number; longitude: number };
  endLocation: { latitude: number; longitude: number };
  decisionMaker: DecisionMakerStatus;
  interest: InterestLevel;
  nextAction: NextAction;
  notes: string;
  photoUrl?: string;
  distance: number; // km
  overrideUsed: boolean;
}

interface User {
  id: UUID;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'SUPERVISOR' | 'FULL_ADMIN';
  phone?: string;
  territory?: string;
  isActive: boolean;
  createdAt: DateTime;
}
```

**Admin Types** (`types.admin.ts`):
```typescript
interface AuditLog {
  id: UUID;
  timestamp: DateTime;
  user_id: UUID;
  user_name: string;
  user_role: string;
  action_type: string;
  component: string;
  payload: Record<string, any>;
}
```

---

#### 4. Localization (i18n)
**File**: `i18n/useTranslation.ts`  
**Purpose**: Provide translation hook and language switching

**Hook**:
```typescript
const { t, currentLanguage, setLanguage } = useTranslation();
// t('visits.title') → looks up translations/[en|ar].json
// currentLanguage → 'en' or 'ar'
// setLanguage('ar') → switch language, persist to localStorage
```

**Translation Structure** (`translations/en.json`):
```json
{
  "visits": {
    "title": "Visit Check-In",
    "startButton": "Start Visit",
    "endButton": "Check Out",
    "step1": "Timer",
    "step2": "Details",
    "step3": "Verification"
  },
  "calls": {
    "title": "Call Log"
  },
  "admin": {
    "dashboard": "Admin Dashboard",
    "auditLogs": "Audit Logs"
  }
}
```

**Critical Rule**: When adding new strings:
1. Add to `translations/en.json`
2. Add professional human translation to `translations/ar.json`
3. Never auto-translate (poor quality results)
4. Test both languages before committing

---

## Styling & Design System (Detailed)

### Tailwind CSS + Custom Palette
**File**: `tailwind.config.js`, `index.css`

**Design Philosophy**:
- Glass-morphism effect for modern, translucent UI
- Gradient backgrounds for visual depth
- Custom brand colors for consistency
- Responsive: Mobile-first, scale up to desktop

**Color Palette**:
```javascript
{
  colors: {
    // Glass effect backgrounds
  'glass-100': 'rgba(255, 255, 255, 0.1)',
  'glass-200': 'rgba(255, 255, 255, 0.15)',
  'glass-300': 'rgba(255, 255, 255, 0.2)',
    
    // Glass text colors
  'glass-muted': 'rgba(255, 255, 255, 0.6)',
  'glass-text': 'rgba(255, 255, 255, 0.9)',
    
    // Borders
  'border-glass': 'rgba(255, 255, 255, 0.2)',
    
    // Brand colors (primary)
  'brand-400': '#FF6B35',
  'brand-500': '#FF5722',
    
    // States
  'success-500': '#4CAF50',
  'error-500': '#F44336',
  'warning-500': '#FFC107',
  'info-500': '#2196F3',
    
    // Neutrals
  'neutral-900': '#1a1a1a',
  'neutral-800': '#2d2d2d',
  'neutral-700': '#404040',
  }
}
```

**Animations**:
```javascript
{
  animation: {
  'fade-in': 'fadeIn 300ms ease-in',
  'slide-up': 'slideUp 300ms ease-out',
  'pulse-brand': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
  },
  keyframes: {
    fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
    slideUp: { from: { transform: 'translateY(20px)', opacity: 0 }, to: { opacity: 1 } },
  }
}
```

### Common CSS Patterns

**Glass Background (Cards, Modals)**:
```jsx
<div className="bg-glass-100 border border-border-glass rounded-2xl backdrop-blur-xl p-4">
  {/* content */}
</div>
```

**Gradient Background (Headers, CTAs)**:
```jsx
<div className="bg-gradient-to-br from-brand-400/10 to-brand-500/10 rounded-2xl p-6">
  {/* content */}
</div>
```

**Button Styling**:
```jsx
<button className="px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 transition-colors duration-200 font-semibold">
  Action
</button>
```

**Responsive Layout**:
```jsx
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  {/* items */}
</div>
```

**Dark Mode** (via Tailwind's `dark:` prefix):
```jsx
<div className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white">
  {/* automatically inverts on dark theme */}
</div>
```

### Design Principles
1. **Consistency**: All colors, spacing, fonts come from Tailwind config
2. **Accessibility**: Color contrast ratio >= 4.5:1, focus states on interactive elements
3. **Performance**: Use Tailwind utilities, avoid custom CSS when possible
4. **Mobile First**: Start with mobile layout, add breakpoints for larger screens
5. **Feedback**: Hover states, transitions, toast notifications for all actions

---

## Root Cause Analysis Framework for AI Agent

### Problem-Solving Methodology
When investigating issues in SalesPro, follow this framework:

#### 1. **Data Issues (90% of bugs)**
**Claim**: "Data is not showing up in the UI"

**Investigation Path**:
1. Check Supabase directly: Is the row in the table?
   - Use Supabase Studio dashboard to verify data exists
2. Check RLS policies: Do they allow this user to read this table?
   - Verify `auth.uid()` matches `user_id` or user has admin role
   - Apply `FIX_RLS_POLICIES.sql` if policies are broken
3. Check query in code: Is the SELECT correct?
   - Trace `services/api.ts` function (e.g., `fetchVisits()`)
   - Run query in Supabase SQL editor to verify result shape
4. Check type mapping: Are returned values mapped to TypeScript types correctly?
   - Ensure no field name mismatches (e.g., `user_id` vs `userId`)
5. Check filtering/processing: Is frontend code filtering incorrectly?
   - Step through component state, store selectors, computed values
   - Use `console.log()` at each stage

**Root Causes (in order of likelihood)**:
- RLS policies too restrictive → Fix policies
- Query uses wrong table or column name → Fix API function
- User role doesn't match allowed roles → Check role in `users` table
- Field type mismatch (DateTime as string, etc.) → Check database schema
- Component fetches but doesn't display → Check component render logic
- Network error (Supabase down) → Very rare, check status page

---

#### 2. **Session/Auth Issues (5% of bugs)**
**Claim**: "User is logged out unexpectedly"

**Investigation Path**:
1. Check `store.ts:initializeAuth()`:
   - Does `authInitialized` flag prevent duplicate calls?
   - Is `supabase.auth.getSession()` returning a session?
   - Is user profile being fetched from `users` table?
2. Check Supabase session storage:
   - Is session stored in browser localStorage (Supabase SDK manages this)?
   - Check browser DevTools > Application > Local Storage > `sb-[project-id]-auth-token`
3. Check `.env.local`:
   - Is `VITE_SUPABASE_URL` correct and accessible?
   - Is `VITE_SUPABASE_ANON_KEY` or `VITE_SUPABASE_KEY` correct?
   - Verify no typos, missing keys
4. Check auth recovery:
   - On page refresh, does `initializeAuth()` restore user?
   - If session is valid but user profile missing, is `getOrCreateProfile()` called?

**Root Causes**:
- Auth session expired (Supabase default 1 hour) → Refresh session or re-login
- User profile missing from `users` table → Call `getOrCreateProfile()`
- Env vars incorrect → Verify `.env.local` and restart dev server
- localStorage cleared → User needs to log in again
- Browser in private/incognito mode → May not persist localStorage

---

#### 3. **Geofence/Location Issues (3% of bugs)**
**Claim**: "Geofence check always fails or always passes"

**Investigation Path**:
1. Check GPS permission:
   - Does browser ask for location permission?
   - Is permission granted? (Check DevTools or system settings)
2. Check `getCurrentPosition()` in `utils/location.ts`:
   - Does it return valid latitude/longitude?
   - Test with mock coordinates via DevTools Sensors tab
3. Check distance calculation:
   - Is `haversineDistance(start, end)` formula correct?
   - Test with known coordinates (e.g., 100m apart should return ~0.1 km)
4. Check store persistence:
   - Is `startLocation` saved correctly in `store.startVisit()`?
   - Is it persisted to localStorage `salespro_active_visit`?
   - If user refreshes during visit, is `startLocation` restored?
5. Check override logic:
   - Is `store.overrides` tracking correctly?
   - Does localStorage key `salespro_override_[userId]_[date]` exist?
   - Does limit decrement (max 3/day)?

**Root Causes**:
- GPS permission denied → Prompt user to enable in browser settings
- Mock location in DevTools → Use real device or authorize DevTools location
- Distance calculation wrong → Verify Haversine formula (check units: km vs m)
- Override count not reset after midnight → Check date logic in store
- Wrong `startLocation` (not set on first tap) → Ensure `startVisit()` called soonest

---

#### 4. **Localization/Translation Issues (2% of bugs)**
**Claim**: "Text shows as 'undefined' or in wrong language"

**Investigation Path**:
1. Check translation key exists:
   - Does `translations/en.json` have the key being requested?
   - Is key spelled exactly right (case-sensitive, dot notation)?
2. Check both languages:
   - Does `translations/ar.json` have the same key?
   - If missing, `t()` may return the key name instead of translated text
3. Check `useTranslation()` hook:
   - Is it imported and called in component?
   - Does it return correct `currentLanguage` value?
   - Is `t()` function valid?
4. Check i18n initialization:
   - Is `i18n/useTranslation.ts` setting `localStorage: salespro_language`?
   - Does language switch work via `LanguageSwitcher.tsx`?

**Root Causes**:
- Key missing from JSON → Add to BOTH `en.json` AND `ar.json`, with professional translation
- Typo in key string → Use IDE autocomplete or export constants from translation files
- Language not initialized → Check browser DevTools localStorage for correct key
- Missing import → Ensure `import { useTranslation } from 'i18n'`
- Arabic font not loaded → Verify Tailwind includes `lang="ar"` on `<html>` tag

---

### Common Error Patterns

**"PGRST205" (PostgreSQL error)**:
- Cause: Table doesn't exist in Supabase
- Fix: Run migration SQL or `FIX_MISSING_SUPABASE_TABLES.sql`

**"401 Unauthorized"**:
- Cause: Supabase anon key invalid or session expired
- Fix: Verify `VITE_SUPABASE_ANON_KEY`, restart dev server, check `.env.local`

**"Row-level security policy violation"**:
- Cause: RLS policy doesn't allow user to read/write
- Fix: Verify user role matches policy conditions, apply `FIX_RLS_POLICIES.sql`

**"Network error in Fetch"**:
- Cause: CORS issue, Supabase down, or network disconnected
- Fix: Check DevTools Network tab, verify VITE_SUPABASE_URL is accessible

**Type mismatch: `Cannot read property 'id' of undefined`**:
- Cause: API returns different shape than expected
- Fix: Check return value in `services/api.ts`, compare with `types.ts`, adjust mapping

---

### Investigation Checklist (Copy/Paste)
When debugging ANY issue:
```
☐ Is the data in Supabase? (check SQL)
☐ Do RLS policies allow the user? (check policy logic)
☐ Is the API query correct? (step through services/api.ts)
☐ Are field names mapped correctly? (check types.ts)
☐ Is the component reading store/props correctly? (console.log)
☐ Is the user authenticated? (check store.user)
☐ Are env vars set? (check .env.local and DevTools Console)
☐ Did I clear browser cache? (hard refresh, clear localStorage)
```

---

## End Result & Success Criteria

### What This Monorepo Achieves

#### 1. **Robust, Maintainable Codebase**
- Single source of truth for types, API, utilities → no duplication or version mismatch
- Clear separation: Shared layers (services, types, utils) vs Role-separated layers (pages, components)
- TypeScript strict mode → catch errors at compile time
- Comprehensive error handling → user-friendly messages, structured logging

#### 2. **Secure & Auditable**
- Every sensitive action logged to `audit_logs` table with full context
- Role-based access control (4 roles: ADMIN, MANAGER, SUPERVISOR, FULL_ADMIN)
- RLS policies enforce data isolation at database level
- Geofence verification prevents location spoofing
- Override mechanism with daily limits (3/user/day)

#### 3. **Fast, Beautiful UI/UX**
- Vite + React 19 → instant HMR, optimized builds, sub-1s page loads
- Tailwind CSS + custom glass design system → modern, consistent, accessible
- Mobile-first responsive design → works on phones, tablets, desktops
- Smooth animations, clear feedback (toasts, modals, loading states)
- Fully localized in English & Arabic with professional translations

#### 4. **Scalable Architecture**
- Monorepo pattern scales to 50+ pages, 100+ components without code duplication
- Lazy-load admin pages → keep app bundle lean (~60KB gzip)
- Supabase handles infinite users and realtime sync
- Zustand store remains performant even with large datasets (1000s of visits/calls)

#### 5. **AI-Powered Features**
- Voice Assistant: Natural language interaction via Gemini Live API
- Daily Briefing: Text-to-speech summary of visits, calls, pending actions
- Email Drafting: Auto-generate personalized follow-up emails from visit context
- Future: Predictive analytics, anomaly detection, recommendation engine

#### 6. **Developer Experience**
- `npm run dev` → instant development server, HMR on every save
- `npm run build` → production-optimized bundle in `dist/`
- TypeScript IntelliSense → autocomplete, error detection, refactoring tools
- Clear component patterns: functional components + hooks + Zustand
- Comprehensive docs in `docs/` folder for onboarding

---

## AI Agent Detailed Guidance (CRITICAL)

### Before You Start Any Task
1. **Read this file end-to-end** → understand architecture
2. **Reference `.github/copilot-instructions.md`** → validation framework, untouchable rules
3. **Check relevant `docs/` file** → detailed guide for your domain
4. **Validate your claim with 2+ sources** → don't assume, verify

### When Investigating a Bug
1. **Trace the data**: Is it in Supabase? Check SQL directly.
2. **Trace the API**: Is the query correct? Step through `services/api.ts`.
3. **Trace the types**: Do returned values match `types.ts`? Type mismatch = crash.
4. **Trace the component**: Does it read store/props correctly? Add console.logs.
5. **Trace the store**: Is state updated correctly? Check Zustand hooks.
6. **Report transparently**: Show your investigation steps, not just the answer.

### When Adding a Feature
1. **Add TypeScript types first** → Update `types.ts` or `types.admin.ts`
2. **Add API function** → Update `services/api.ts` with try/catch
3. **Add store logic** → Update `store.ts` if global state needed
4. **Add UI component** → Functional component + hooks + Tailwind styling
5. **Add tests** → Unit tests for logic, visual test in browser
6. **Add translations** → Both `en.json` AND `ar.json` (professional!)
7. **Add audit logging** → If action is sensitive, call `api.createAuditLog()`
8. **Add docs** → Update relevant file in `docs/`

### When Fixing a Bug
1. **Reproduce exactly** → What steps produce the bug? Is it consistent?
2. **Isolate the cause** → Which function/component is responsible?
3. **Check for related issues** → Search codebase for similar patterns
4. **Fix properly** → Address root cause, not symptoms
5. **Add comments** → Explain why, not what (code shows what)
6. **Test thoroughly** → Does fix resolve issue? Any side effects?
7. **Document the fix** → Add to relevant `docs/` file

### Validation Framework (Mandatory)
Before answering ANY question:
```
1. CLAIM? → What am I asserting?
2. VALIDATE? → Can I verify with minimum 2 sources?
3. COMPARE? → Does evidence align or conflict?
4. GAP? → What am I not seeing?
5. REPORT? → Communicate findings transparently
```

### Untouchable Rules (NEVER OVERRIDE)
1. ✅ **DATA EXISTS in Supabase** (`orders`, `calls`, `visits`, `users`, etc.) - DO NOT QUESTION
2. ✅ **URL, API keys, ANON keys are 100% CORRECT** - NO TOUCHING `.env.local`
3. ✅ **Tables schema is defined** in SQL files and TypeScript types - USE THEM
4. ✅ **When data doesn't appear = CODE ISSUE ONLY** - Trace line by line from start to end

---

## Project Standards & Conventions

### Code Patterns
- **Async/await**: All Supabase calls use async/await + try/catch
- **No `any` type**: Always use proper TypeScript types (except Gemini session, currently unavoidable)
- **Functional components**: Modern React, hooks instead of class components
- **Event handlers**: Named functions (`const handleClick = () => {}`) not inline arrows
- **Comments**: Document WHY not WHAT. Code shows what it does.

### File Naming
- Components: PascalCase (`CheckIn.tsx`, `CustomerCard.tsx`)
- Utilities: camelCase (`location.ts`, `validation.ts`)
- Types: UPPERCASE enums (`enum DecisionMakerStatus { ... }`)
- Pages: PascalCase (`AdminPortal.tsx`, `AuditLogs.tsx`)

### Import Paths
- Absolute paths via `tsconfig.json` baseUrl:
  ```typescript
  import { useStore } from '@/store'; // not '../../../store'
  import { fetchCustomers } from '@/services/api';
  import type { Customer } from '@/types';
  ```

### Error Messages
- User-friendly: "Failed to save visit. Please check your internet connection."
- Not technical: "PGRST205: relation 'visits' does not exist" (log this, don't show)
- Always suggest action: "Try again" or "Contact admin"

### Comments Example
```typescript
// ❌ BAD: Explains what code does
const distance = Math.sqrt(Math.pow(lat2 - lat1, 2) + Math.pow(lon2 - lon1, 2));

// ✅ GOOD: Explains why
// Haversine formula: Calculate great-circle distance between two GPS coordinates
// to verify user stayed within 100m of visit start (prevents location spoofing)
const distance = haversineDistance(startLocation, endLocation);
```

---

## Testing Strategy

### Unit Tests
- Types exist and are correct shape
- API functions return expected data shape
- Geofence logic calculates distance correctly
- Enum values are used consistently
- Store actions update state correctly

### Integration Tests
- Full visit flow: start → details → geofence → submit
- Login → restore session on refresh
- Admin audit log → action logged correctly
- Override limit → user can't exceed 3/day

### Manual Testing (Before Commit)
1. Test on real mobile device (geolocation is different on mobile)
2. Test in DevTools with location override
3. Test both languages (en and ar)
4. Test with slow network (simulate in DevTools)
5. Test permission denied scenarios
6. Test with RLS policies enforced

---

## Deployment & Maintenance

### Build & Deploy
```bash
npm run build              # Production bundle
npm run preview          # Test production build locally
# Deploy to Vercel/Netlify (auto-deploy on push to main)
```

### Environment Variables (`.env.local`)
```
VITE_SUPABASE_URL=https://project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_SUPABASE_KEY=service_role_key...
GEMINI_API_KEY=AIzaSy...
```

### Database Maintenance
- Run migrations via Supabase CLI: `supabase db push`
- Seed data for testing: `supabase db seed`
- Monitor RLS policies: Check `supabase/` folder for policy definitions
- Backup: Supabase auto-backup, manual export in dashboard

### Monitoring
- Check Supabase dashboard for slow queries
- Monitor audit logs for suspicious patterns (e.g., many overrides)
- Check error logs in browser console (use `logSupabaseError()`)
- Set up alerts for failed API calls

---

## Quick Reference: Key Files & Where to Edit

### Adding a New Feature
| Task | File | Details |
|------|------|---------|
| Define data shape | `types.ts` | Add interface or enum |
| Add Supabase call | `services/api.ts` | Add async function with try/catch |
| Add global state | `store.ts` | Add property & setter to Zustand store |
| Add route/page | `pages/NewPage.tsx` | Create component, add route in `App.tsx` |
| Add component | `components/NewComponent.tsx` | Functional component + Tailwind |
| Add strings (EN) | `translations/en.json` | Add key: value |
| Add strings (AR) | `translations/ar.json` | Add same key with professional Arabic translation |
| Add audit logging | `services/api.ts` | Call `createAuditLog()` after sensitive action |
| Add styling | `tailwind.config.js` | Extend colors/animation, or use Tailwind utilities |
| Admin-only feature | `pages/AdminPortal.tsx` or subpage | Wrap in `AdminGuard`, verify role |

### Debugging a Feature
| Issue | Investigation | File |
|-------|----------------|------|
| Data not showing | Is it in Supabase? Check RLS policy | `services/api.ts`, Supabase dashboard |
| Auth not working | Session expired or user profile missing | `store.ts`, `services/api.ts` |
| Geofence always fails | GPS permission, distance calculation | `utils/location.ts`, DevTools Sensors |
| UI not translating | Key missing from JSON file | `translations/en.json`, `translations/ar.json` |
| Button not responding | Event handler not bound, state not updating | Component file, `store.ts` |
| Style looking wrong | Tailwind class wrong or conflicting | `tailwind.config.js`, DevTools Inspector |

### Checking Database
| Query | File | Details |
|-------|------|---------|
| Users | Supabase → `users` table | Check role, email, isActive |
| Visits | Supabase → `visits` table | Check customerId, timestamps, distance |
| Calls | Supabase → `calls` table | Check status, userId, customerId |
| Audit logs | Supabase → `audit_logs` table | Check action_type, timestamp, payload |
| RLS policies | `supabase/` folder | Check `CREATE POLICY` statements |

---

## References & Documentation

### Core Documentation
- **[copilot-instructions.md](.github/copilot-instructions.md)** ← AI AGENT MASTER GUIDE
- **[CSS_DOCUMENTATION.md](docs/CSS_DOCUMENTATION.md)** ← Design system, colors, animations
- **[AUTH_DEBUGGING.md](docs/AUTH_DEBUGGING.md)** ← Session issues, login troubleshooting
- **[COMPREHENSIVE_SUPABASE_AND_RLS_REVIEW.md](docs/COMPREHENSIVE_SUPABASE_AND_RLS_REVIEW.md)** ← Database architecture, RLS policies

### Feature Documentation
- **[BNPL_INTEGRATION_GUIDE.md](docs/BNPL_INTEGRATION_GUIDE.md)** ← Buy-now-pay-later feature
- **[CALLS_IMPLEMENTATION.md](docs/CALLS_IMPLEMENTATION.md)** ← Call logging workflow
- **[AUTOMATE_ORDER_SYNC.md](docs/AUTOMATE_ORDER_SYNC.md)** ← CS-Cart order sync automation

### Setup & Debugging
- **[COMPLETE_SETUP_GUIDE.md](docs/COMPLETE_SETUP_GUIDE.md)** ← Initial project setup
- **[CRITICAL_FIXES_SUMMARY.md](docs/CRITICAL_FIXES_SUMMARY.md)** ← Known issues and solutions
- **[AUTH_FIXES_SUMMARY.md](docs/AUTH_FIXES_SUMMARY.md)** ← Auth-related fixes

### Database
- **[supabase/public-tables.sql](supabase/public-tables.sql)** ← Core table schemas
- **[supabase/admin-tables.sql](supabase/admin-tables.sql)** ← Admin table schemas
- **[DATA_REFERENCE_AUTHORITY.json](DATA_REFERENCE_AUTHORITY.json)** ← Authoritative data shapes
- **[USER_REFERENCES_AUTHORITY.json](USER_REFERENCES_AUTHORITY.json)** ← User roles, permissions

### Authority Files (Single Source of Truth)
- **[DATA_REFERENCE_AUTHORITY.json](DATA_REFERENCE_AUTHORITY.json)** → All valid Customer, Visit, Call shapes
- **[USER_REFERENCES_AUTHORITY.md](USER_REFERENCES_AUTHORITY.md)** → All user roles and permissions
- **[the_only_correct_references.md](the_only_correct_references.md)** → Final authority on all type definitions

---

## Appendix: Enum Quick Reference

### DecisionMakerStatus
```typescript
MET_DECISION_MAKER  // Spoke to owner/manager/decision authority
MET_EMPLOYEE_ONLY   // Spoke to staff only
NO_CONTACT          // Site visited, no one available
```

### InterestLevel
```typescript
HIGH_IMMEDIATE              // Ready to purchase immediately
MEDIUM_CONSIDERING          // Interested, wants to review/think
LOW_INTEREST                // Shows some interest but unlikely
EMPLOYEE_COOPERATIVE        // Employee supportive, refer to manager
CLOSED_TEMPORARY            // Not interested now, try later
CLOSED_PERMANENTLY          // Not interested, remove from list
NO_DECISION_MAKER_AVAILABLE // Decision maker unavailable today
```

### NextAction
```typescript
CREATE_ORDER_NOW    // Process sale immediately
SEND_QUOTATION_NOW  // Send proposal/quote
FOLLOW_UP_24H       // Call or visit within 24 hours
FOLLOW_UP_WEEK      // Call or visit within 7 days
SCHEDULE_DEMO       // Arrange product demonstration
COLLECT_INFO        // Need more information from customer
WAIT_FOR_RESPONSE   // Waiting for customer decision
```

### User Roles
```typescript
ADMIN       // Full system access, user management
MANAGER     // Oversee teams, approve actions, view all audit logs
SUPERVISOR  // Oversee subset of team
FULL_ADMIN  // Alternative admin designation (same as ADMIN)
```

---

## Final Checklist for AI Agent

Before submitting ANY pull request or making ANY claim:

```
✅ VALIDATION (must have 2+ sources for every claim)
☐ Claim: [What am I asserting?]
☐ Source 1: [URL/file/location where I verified]
☐ Source 2: [Another place confirming same fact]
☐ Conflicts: [Any mismatches? If yes, investigate further]

✅ CODE QUALITY
☐ TypeScript: No `any` types (except where documented)
☐ Error handling: All Supabase calls have try/catch
☐ Comments: Explain WHY not WHAT
☐ Tests: Unit + integration tests pass
☐ Types: All parameters have types, returns have types

✅ LOCALIZATION
☐ New UI strings added to en.json
☐ New UI strings added to ar.json (professional translation)
☐ Tested both languages in browser

✅ SECURITY
☐ RLS policies checked if accessing Supabase
☐ User role verified if admin feature
☐ Audit log created if sensitive action
☐ No hardcoded secrets or API keys

✅ DOCUMENTATION
☐ Code comments added for complex logic
☐ Relevant docs/ file updated with changes
☐ README updated if deployment changed
☐ Types/enums documented in types.ts

✅ TESTING
☐ Manual test on mobile device
☐ Manual test in DevTools with location override
☐ Test with slow network (DevTools throttle)
☐ Test permission denied scenarios
☐ Test admin role enforcement
```

---

> **This file is your master guide**. AI agent: follow every section, validate all claims with 2+ sources, document thoroughly, and always reference the docs for deeper context. If in doubt, trace the code from entry point to data source and report transparently. Never assume—verify first.

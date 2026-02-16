# Admin Dashboard RBAC Integration Complete

## Overview
The admin dashboard is now fully integrated with the new **admin schema** (RBAC system). All authentication, permissions, and audit logging flow through the new database structure.

---

## 🏗️ Architecture

### Single Source of Truth: Admin Schema

```
┌─────────────────────────────────────┐
│    Supabase Auth (auth.users)       │
│  Session Management & User Identity  │
└──────────────┬──────────────────────┘
               │
               ↓
┌─────────────────────────────────────┐
│   User Profile (public.profiles)     │
│   Email, Full Name, Role             │
└──────────────┬──────────────────────┘
               │
               ↓
┌─────────────────────────────────────┐
│   RBAC System (admin.*)              │
│   ├─ admin.user_roles               │
│   ├─ admin.roles                    │
│   ├─ admin.modules                  │
│   ├─ admin.role_modules             │
│   ├─ admin.user_modules             │
│   └─ admin.permission_audit         │
└──────────────┬──────────────────────┘
               │
               ├──→ Admin Dashboard (React)
               └──→ App Components
```

---

## 📦 Core Services

### 1. **adminPermissions.ts** - Permission Checking
Loaded at app startup, handles:
- Loading user roles from `admin.user_roles`
- Loading role-based permissions from `admin.role_modules`
- Loading direct user permissions from `admin.user_modules` (overrides roles)
- Permission expiration checking
- Helper methods for permission checks

**Usage:**
```typescript
import { adminPermissions } from './services/adminPermissions';

// Load permissions once (done in store during auth init)
const userPerms = await adminPermissions.loadUserPermissions(userId);

// Check individual permissions
if (adminPermissions.canViewModule(userPerms, 'orders')) {
  // User can view orders
}

if (adminPermissions.canPerformAction(userPerms, 'orders', 'can_create')) {
  // User can create orders
}

// Get all accessible modules
const modules = adminPermissions.getAccessibleModules(userPerms);
```

### 2. **adminAudit.ts** - Audit Logging
Logs all permission changes to `admin.permission_audit` table.

**Supports:**
- `grant` - New permission granted
- `revoke` - Permission revoked
- `modify` - Permission details changed
- `expire` - Permission expiration set

**Usage:**
```typescript
import { adminAudit } from './services/adminAudit';

// Log a permission grant
await adminAudit.logGrant(
  adminUserId,
'user',
  targetUserId,
  moduleId,
'Added for new role'
);

// Fetch audit history
const logs = await adminAudit.fetchAuditLogs(50, {
  actionType: 'grant',
  moduleId: someModuleId
});
```

### 3. **useAdminStore** (Zustand) - Central State
Manages user state and provides permission helpers.

**State:**
```typescript
{
  user: UserState,          // Current user + auth status
  permissions: UserPermissions | null,  // RBAC data
  auditLogs: AuditLogEntry[],           // Audit history
  isLoading: boolean,
  authLoading: boolean
}
```

**Methods:**
```typescript
const { user, permissions, canPerform, initializeAuth } = useAdminStore();

// Check permission
if (canPerform('orders', 'can_create')) {
  // User can create orders
}

// Check module access
if (canViewModule('sales_team')) {
  // User can view sales team module
}

// Get accessible modules
const modules = getAccessibleModules();

// Initialize (called on App mount)
await initializeAuth();
```

---

## 🔐 How It Works: User Login Flow

```
1. User logs in via Supabase Auth
   ↓
2. Store fetches user profile from public.profiles
   ↓
3. Store calls adminPermissions.loadUserPermissions(userId)
   ↓
4. Permission service fetches:
   ├─ User roles from admin.user_roles
   ├─ Role permissions from admin.role_modules
   └─ Direct permissions from admin.user_modules
   ↓
5. Permissions merged into UserPermissions object
   ↓
6. Dashboard loads with permissions available
   ↓
7. Components request permission checks from store
```

---

## 🛡️ Protecting Components

### Using ProtectedModule Wrapper
```tsx
import { ProtectedModule } from './components/ProtectedModule';

<ProtectedModule moduleCode="orders" requiredAction="can_view">
  <OrdersSection />
</ProtectedModule>
```

### Using Permission Hooks
```tsx
import { useModuleAccess, useAccessibleModules } from './components/ProtectedModule';

function OrdersButton() {
  const canCreate = useModuleAccess('orders', 'can_create');
  
  if (!canCreate) return null;
  
  return <button>Create Order</button>;
}
```

### Direct Store Access
```tsx
const { canPerform } = useAdminStore();

if (canPerform('orders', 'can_view')) {
  return <OrdersPanel />;
}
```

---

## 📋 Permission Actions

All permissions check one of these actions:

| Action | Description |
|--------|-------------|
| `can_view` | User can see the module/section |
| `can_create` | User can create new records |
| `can_edit` | User can modify existing records |
| `can_delete` | User can remove records |
| `can_approve` | User can approve/verify records |

---

## 🔍 Module Categories

Modules are organized by category in `admin.modules`:

- **sales** - Sales-related modules (orders, quotations, etc.)
- **admin** - Admin functions (users, roles, settings)
- **monitoring** - Analytics and reporting
- **settings** - System configuration

---

## 📝 Audit Trail

Every permission change is logged to `admin.permission_audit`:

```typescript
{
  id: uuid,
  created_at: timestamp,
  action_type: 'grant' | 'revoke' | 'modify' | 'expire',
  target_type: 'user' | 'role',
  target_id: uuid,
  user_id: uuid | null,
  role_id: uuid | null,
  module_id: uuid,
  old_value: jsonb,
  new_value: jsonb,
  modified_by: uuid,
  reason: text
}
```

---

## ✅ Type System

### Key Types (from types.ts)

**UserPermissions** - Full permission record
```typescript
{
  userId: string;
  modules: Map<string, PermissionSet>;  // moduleCode → permissions
  roles: AdminRole[];                    // User's roles
  hierarchyLevel: number;                // Authority level (10-100)
}
```

**PermissionSet** - A single module's permissions
```typescript
{
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  expiresAt?: Date;
  isExpired: boolean;
}
```

**AdminRole** - Role definition
```typescript
{
  id: string;
  code: string;        // 'admin', 'manager', etc.
  name: string;
  hierarchy_level: number;  // 10 = highest, 100 = lowest
  is_active: boolean;
}
```

**AdminModule** - Dashboard section/feature
```typescript
{
  id: string;
  code: string;        // 'orders', 'customers', etc.
  name: string;
  category: 'sales' | 'admin' | 'monitoring' | 'settings';
  route?: string;      // Navigation path
  requires_approval: boolean;
  is_active: boolean;
}
```

---

## 🚀 Next Steps

### To Add a New Module:

1. **Create in Supabase:**
   ```sql
   INSERT INTO admin.modules (code, name, category, requires_approval)
   VALUES ('new_feature', 'New Feature', 'sales', false);
   ```

2. **Grant to Role:**
   ```sql
   INSERT INTO admin.role_modules (role_id, module_id, can_view, can_create, can_edit)
   SELECT r.id, m.id, true, true, true
   FROM admin.roles r, admin.modules m
   WHERE r.code = 'manager' AND m.code = 'new_feature';
   ```

3. **Use in Component:**
   ```tsx
   <ProtectedModule moduleCode="new_feature">
     <NewFeatureSection />
   </ProtectedModule>
   ```

### To Grant Temporary Access:

```typescript
const { adminPermissions } = require('./services/adminPermissions');

await adminPermissions.grantPermission(
  adminUserId,
  targetUserId,
'orders',
  { canView: true, canCreate: true },
'Temporary access for onboarding',
  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
);
```

### To Revoke Access:

```typescript
await adminPermissions.revokePermission(
  adminUserId,
  targetUserId,
'orders',
'Employee terminated'
);
```

---

## 🧪 Testing Permissions

Check browser console after login:

```
[RBAC] User permissions loaded: {
  userId: "...",
  email: "user@example.com",
  modules: ["orders", "customers", "analytics"],
  hierarchyLevel: 20,
  roles: ["Manager"]
}
```

Test individual permissions:

```typescript
const { canPerform } = useAdminStore();
console.log(canPerform('orders', 'can_create')); // true/false
```

---

## ⚠️ Important Notes

1. **Admin Schema is Master**
   - User roles come from `admin.user_roles`
   - Module permissions from `admin.role_modules` + `admin.user_modules`
   - Ignore old role checks or Google Sheets integration

2. **User Override System**
   - Permissions in `admin.user_modules` override role permissions
   - Direct grants take precedence

3. **Expiration Checking**
   - Permissions can have `expires_at` timestamps
   - Expired permissions are skipped in access checks
   - Check `isExpired` before trusting permission

4. **Audit Trail**
   - All permission changes logged to `admin.permission_audit`
   - Use for compliance and troubleshooting
   - Never delete audit logs

---

## 📞 Debugging

### No permissions loading?
Check browser console:
```
Failed to load RBAC permissions (admin schema may be incomplete)
```

Ensure:
- `admin.user_roles` exists in database
- User has at least one role record
- Roles have module permissions in `admin.role_modules`

### Permission check always false?
```typescript
const store = useAdminStore();
console.log('Permissions:', store.permissions);
console.log('Modules:', store.permissions?.modules.keys());
```

### Audit not logging?
Check:
- `admin.permission_audit` table exists
- User running action has write permission
- No RLS policies blocking writes

---

## 📚 Files Overview

| File | Purpose |
|------|---------|
| `types.ts` | RBAC types, enums, interfaces |
| `store.ts` | Zustand store with permission loading |
| `services/adminPermissions.ts` | Core permission checking logic |
| `services/adminAudit.ts` | Audit logging utilities |
| `components/ProtectedModule.tsx` | Permission-gated components |
| `App.tsx` | Main dashboard (includes RBAC init) |

---

**Architecture Date:** February 11, 2026  
**Schema Version:** New Admin RBAC v1  
**Status:** ✅ Fully Integrated

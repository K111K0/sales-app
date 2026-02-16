# Permissions & Access Control System - Implementation Guide

## Overview

This document explains the comprehensive permissions system built for Dhyafatech Management. It implements a **Hybrid Permission Model** where users have:

1. **Role-based access** - Default modules for their role
2. **User-specific module overrides** - Additional or restricted access to individual modules without changing role

## Architecture

### Database Schema (admin schema)

All tables exist in a separate `admin` schema with Row-Level Security (RLS) enforcement.

#### Core Tables

| Table | Purpose | Key Fields |
|-------|---------|-----------|
| `admin.modules` | All features in system | code, name, category, route, is_active |
| `admin.roles` | Role definitions | code, name, hierarchy_level (10-100) |
| `admin.role_modules` | Default role permissions | role_id, module_id, can_view/create/edit/delete/approve |
| `admin.user_modules` | Per-user module overrides | user_id, module_id, permissions, expires_at |
| `admin.user_roles` | User role assignments | user_id, role_id |
| `admin.full_admin_users` | Full system admins | email, is_active |
| `admin.permission_audit` | Audit trail | action_type, modified_by, old_value, new_value |

### Role Hierarchy

```
100  │  Full Admin          (System-managed, complete access)
     │
 80  │  Admin               (All system management features)
     │
 60  │  Manager             (Team & analytics management)
     │
 40  │  Supervisor          (Team monitoring & approval)
     │
 20  │  Sales Team          (Core sales features only)
```

### Module Categories

```
SALES
├── dashboard          (View sales activities)
├── customers          (Customer management)
├── checkin           (Location check-in)
├── visits            (Visit records)
├── calls             (Call tracking)
└── chat              (Team messaging)

ADMIN
├── admin_dashboard    (Global overview)
├── analytics          (Reports & performance)
├── team_management    (User management)
├── customer_management (Database management)
├── permissions        (Access control)
└── audit_logs         (Activity logs)

MONITORING
├── realtime_monitoring (Live tracking)
└── geofence_management (Location rules)

SETTINGS
├── account_settings   (User profile)
└── admin_settings     (System configuration)
```

## Permission Model

### Permission Flags

Each role-module and user-module relationship has:

- **can_view** - Can see/access the module
- **can_create** - Can create new items
- **can_edit** - Can modify existing items
- **can_delete** - Can remove items
- **can_approve** - Can approve actions/workflows

### Permission Resolution

When checking if user can perform action:

```
1. Check if user is Full Admin → Grant all
2. Check user_modules overrides (higher priority)
3. Fall back to role_modules (default)
4. Deny if not found
```

## Setup Instructions

### Step 1: Run the Schema SQL

Execute `ADMIN_SCHEMA.sql` in Supabase SQL Editor:

```sql
-- 1. Copy entire ADMIN_SCHEMA.sql content
-- 2. Paste in Supabase > SQL Editor
-- 3. Run the query
```

This creates:
- Admin schema and all tables
- RLS policies
- Helper functions
- Indexes

### Step 2: Grant Full Admin Access

To make your email a full admin (Supabase-only, not frontend):

```sql
INSERT INTO admin.full_admin_users (id, email, created_by, reason)
SELECT 
  id, 
  email, 
'system',
'Initial setup - full admin access'
FROM auth.users
WHERE email = 'your-email@example.com';

-- Or if you know the UUID:
INSERT INTO admin.full_admin_users (id, email, created_by, reason)
VALUES 
  ('your-uuid-here', 'your-email@example.com', 'system', 'Initial setup');
```

**Key Point**: This access is controlled purely by Supabase RLS - the frontend cannot override it.

### Step 3: Assign Roles to Users

```sql
-- Assign admin role to user
INSERT INTO admin.user_roles (user_id, role_id, assigned_by, reason)
SELECT 
  u.id,
  r.id,
  (SELECT id FROM admin.full_admin_users LIMIT 1).id,
'Promoted to admin'
FROM auth.users u
CROSS JOIN admin.roles r
WHERE u.email = 'admin@example.com'
AND r.code = 'admin';
```

### Step 4: Grant Module Overrides

To give a sales user access to analytics (normally admin-only):

```sql
INSERT INTO admin.user_modules (
  user_id, 
  module_id, 
  can_view, 
  can_create, 
  can_edit, 
  can_delete, 
  reason,
  granted_by
)
SELECT 
  u.id,
  m.id,
  TRUE, FALSE, FALSE, FALSE,
'Special access for reporting',
  (SELECT id FROM admin.full_admin_users LIMIT 1).id
FROM auth.users u
CROSS JOIN admin.modules m
WHERE u.email = 'sales-user@example.com'
AND m.code = 'analytics';
```

## Using the Permissions Page

### Access

- **Full Admins** → Can access `/admin/permissions`
- **Admins** → Can access and modify (except full_admin_users table)
- **Others** → Cannot access

### Manage Roles

1. Click "Role Management" tab
2. Select a role from sidebar
3. View/modify default permissions for that role
4. Changes apply to all users with that role

### Manage User Access

1. Click "User Access" tab
2. Select team member
3. Configure module overrides
4. Set expiration dates for temporary access
5. Save changes

### View Modules

1. Click "Module Matrix" tab
2. See all available modules organized by category
3. View routes and descriptions

### Audit Trail

1. Click "Audit Trail" tab
2. See all permission changes
3. Track who modified what and when

## Frontend Integration

### Check Permissions in Components

```typescript
// In store.ts or custom hook
const hasPermission = async (moduleCode: string, action: 'view' | 'create' | 'edit' | 'delete') => {
  const modules = await api.getUserModules(user.id);
  const module = modules.find(m => m.code === moduleCode);
  
  if (!module) return false;
  
  const actionField = `can_${action}`;
  return module[actionField] === true;
};

// Usage in component
const canEditCustomers = await hasPermission('customers', 'edit');
if (canEditCustomers) {
  // Show edit button
}
```

### Protect Routes

```typescript
// In ProtectedRoute component
const ProtectedRoute: React.FC<{ children, requiredModule?: string }> = ({ 
  children, 
  requiredModule 
}) => {
  const { user } = useStore();
  const [hasAccess, setHasAccess] = useState(false);
  
  useEffect(() => {
    if (requiredModule) {
      const check = await api.getUserModules(user.id);
      const can = check.find(m => m.code === requiredModule)?.can_view;
      setHasAccess(can || false);
    } else {
      setHasAccess(true);
    }
  }, [requiredModule, user.id]);
  
  if (!user.isAuthenticated) return <Navigate to="/login" />;
  if (requiredModule && !hasAccess) return <Navigate to="/" />;
  
  return <>{children}</>;
};

// Usage
<Route 
  path="/admin/customers" 
  element={
    <ProtectedRoute requiredModule="customer_management">
      <CustomerManagement />
    </ProtectedRoute>
  }
/>
```

## API Methods

### Get Modules
```typescript
const modules = await api.getModules();
```

### Get Roles
```typescript
const roles = await api.getRoles();
```

### Get User Modules
```typescript
const userModules = await api.getUserModules(userId);
```

### Update Role Permissions
```typescript
await api.updateRoleModulePermission(
  roleId,
  moduleId,
  {
    can_view: true,
    can_create: true,
    can_edit: false,
    can_delete: false,
    can_approve: false
  }
);
```

### Update User Module Override
```typescript
await api.updateUserModulePermission(
  userId,
  moduleId,
  {
    can_view: true,
    can_edit: true,
    can_create: false,
    expires_at: '2026-02-26T12:00:00Z'
  }
);
```

## Security Considerations

### RLS Policies

**All tables have RLS enabled**. Access is checked at the database level:

- **Full Admin Users**: Controlled by Supabase-only INSERT operations
- **Role/Module Management**: Only full_admin can modify
- **User Module Overrides**: Only full_admin can grant
- **Audit Trail**: Only full_admin and admins can read

### Frontend Cannot Override

Even if someone tries to modify the Permissions UI:
- All changes go through Supabase
- RLS policies enforce Supabase-level checks
- Frontend validation is just UX sugar

### Email-based Full Admin

Full admin is identified by **email address** at Supabase level:
```sql
-- Supabase checks this, frontend cannot see or modify
SELECT * FROM admin.full_admin_users 
WHERE email = current_user_email() 
AND is_active = TRUE;
```

## Maintenance

### Adding New Modules

1. Insert into `admin.modules`:
```sql
INSERT INTO admin.modules (code, name, description, category, route)
VALUES ('my_feature', 'My Feature', 'Description', 'admin', '/admin/my-feature');
```

2. Grant to roles as needed:
```sql
INSERT INTO admin.role_modules (role_id, module_id, can_view, can_create, can_edit, can_delete)
SELECT r.id, m.id, TRUE, FALSE, FALSE, FALSE
FROM admin.roles r
CROSS JOIN admin.modules m
WHERE r.code = 'manager'
AND m.code = 'my_feature';
```

### Revoking Access

To temporarily block a user:
```sql
-- Deactivate their role
DELETE FROM admin.user_roles WHERE user_id = 'user-uuid';

-- Or restrict specific modules
DELETE FROM admin.user_modules WHERE user_id = 'user-uuid';
```

### Auditing Changes

View all permission changes:
```sql
SELECT * FROM admin.permission_audit
ORDER BY created_at DESC
LIMIT 100;
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Can't access permissions page | User must be full_admin or admin role |
| User can't see module they need | Add user_modules override or check role assignment |
| Permissions not updating | Verify RLS policies allow the operation |
| Audit logs missing | Permission_audit table requires insert permission |

## Example Workflows

### Promote Sales Rep to Supervisor

```sql
-- 1. Assign role
INSERT INTO admin.user_roles (user_id, role_id, assigned_by)
SELECT u.id, r.id, fau.id
FROM auth.users u
CROSS JOIN admin.roles r
CROSS JOIN admin.full_admin_users fau
WHERE u.email = 'rep@example.com'
AND r.code = 'supervisor'
AND fau.is_active = TRUE;

-- 2. Log the change
INSERT INTO admin.permission_audit 
(action_type, target_type, user_id, role_id, new_value, modified_by)
SELECT 'grant', 'user_role', u.id, r.id, 
  jsonb_build_object('role', 'supervisor'),
  fau.id
FROM auth.users u
CROSS JOIN admin.roles r
CROSS JOIN admin.full_admin_users fau
WHERE u.email = 'rep@example.com'
AND r.code = 'supervisor'
AND fau.is_active = TRUE;
```

### Grant Temporary Analytics Access

```sql
INSERT INTO admin.user_modules (
  user_id, module_id, can_view, can_create, can_edit, can_delete,
  reason, granted_by, expires_at
)
SELECT u.id, m.id, TRUE, FALSE, FALSE, FALSE,
'Q1 reporting review', fau.id,
  NOW() + INTERVAL '30 days'
FROM auth.users u
CROSS JOIN admin.modules m
CROSS JOIN admin.full_admin_users fau
WHERE u.email = 'manager@example.com'
AND m.code = 'analytics'
AND fau.is_active = TRUE;
```

## Next Steps

1. ✅ Run `ADMIN_SCHEMA.sql` in Supabase
2. ✅ Set your email as full admin using SQL
3. ✅ Access `/admin/permissions` in the app
4. ✅ Assign roles and permissions to team members
5. ✅ Protect routes with `ProtectedRoute` using `requiredModule`
6. ✅ Monitor changes in audit logs

# Admin Dashboard RBAC - Quick Reference

## 🎯 One-Liner Integration

**The admin dashboard is now fully connected to the new schema. Permissions are loaded from `admin.*` tables during login.**

---

## ⚡ Quick Examples

### Check Permission in Component
```typescript
const { canPerform } = useAdminStore();

if (canPerform('orders', 'can_create')) {
  // Show create button
}
```

### Protect Entire Module
```tsx
<ProtectedModule moduleCode="orders">
  <OrdersPanel />
</ProtectedModule>
```

### Protect Single Action
```tsx
<ProtectedAction moduleCode="orders" action="can_delete">
  <button>Delete Order</button>
</ProtectedAction>
```

### Get All Accessible Modules
```typescript
const { getAccessibleModules } = useAdminStore();
const modules = getAccessibleModules(); // ['orders', 'customers', ...]
```

---

## 📊 Data Flow

```
Login → Load Profile → Load Roles (admin.user_roles)
                    → Load Permissions (admin.role_modules + admin.user_modules)
                    → Store in useAdminStore
                    ↓
             Component checks canPerform()
                    ↓
             Renders if authorized
```

---

## 🔑 Key Files

| File | What to Know |
|------|--------------|
| `store.ts` | Contains `useAdminStore()` - access here for permission checks |
| `services/adminPermissions.ts` | The logic - called by store during init |
| `services/adminAudit.ts` | Every permission change logged here |
| `components/ProtectedModule.tsx` | Use to wrap components with permission walls |
| `types.ts` | All TS interfaces for RBAC |

---

## 🧠 Remember

1. **Permissions are loaded at login** - in `initializeAuth()`
2. **Stored as `UserPermissions`** - Map of module codes to permission sets
3. **Check with `canPerform()`** - Ask store before rendering sensitive content
4. **All changes logged** - To `admin.permission_audit` table
5. **User permissions override roles** - If both exist, user-level wins

---

## 🔒 New Schema Tables (Admin)

| Table | Purpose |
|-------|---------|
| `admin.roles` | Role definitions with hierarchy levels |
| `admin.modules` | Dashboard features/sections to protect |
| `admin.user_roles` | User → Role assignments |
| `admin.role_modules` | Role → Module permissions |
| `admin.user_modules` | Direct user → Module permissions (override) |
| `admin.permission_audit` | Complete log of all changes |

---

## ✅ Integration Checklist

- ✅ RBAC types added to `types.ts`
- ✅ Permission service created (`adminPermissions.ts`)
- ✅ Audit service created (`adminAudit.ts`)
- ✅ Store extended with permission loading
- ✅ Protected components created
- ✅ App.tsx updated with RBAC init
- ✅ Documentation complete

---

## 🚨 Important

- **DO** use the new admin schema as single source of truth
- **DO** check permissions with `canPerform()` before rendering sensitive content
- **DO NOT** check permissions against `public.profiles.role` - use `canPerform()` instead
- **DO** log all admin actions with `logActivity()` for audit trail
- **DO NOT** delete `admin.permission_audit` records

---

**Last Updated:** February 11, 2026  
**Status:** Production Ready

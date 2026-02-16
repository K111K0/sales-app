# USER REFERENCES AUTHORITY
**Single Source of Truth for User Identification**

**Version:** 1.0.0  
**Last Updated:** 2026-02-14  
**Purpose:** Eliminate header name conflicts and normalize user references across all tables and services

---

## 📋 Table of Contents
1. [Canonical Identifiers](#canonical-identifiers)
2. [Table-by-Table Headers](#table-by-table-headers)
3. [Normalization Rules](#normalization-rules)
4. [Resolution Priority](#resolution-priority)
5. [Common Queries](#common-queries)
6. [Known Conflicts](#known-conflicts)

---

## Canonical Identifiers

### ✅ Primary (Use These First)

| Identifier | Type | Priority | Tables | Notes |
|-----------|------|----------|--------|-------|
| **id** | uuid | 1 | profiles, audit_logs, auth.users | Immutable, globally unique |
| **email** | text | 2 | profiles, cs_cart_admin_users | Unique, human-readable |

### 🔄 Secondary

| Identifier | Type | Priority | Tables | Notes |
|-----------|------|----------|--------|-------|
| **cs_cart_user_id** | text | 3 | profiles, cs_cart_admin_users, users | External system reference |
| **full_name** | text | 4 | profiles | Display only, can change |
| **role** | text | 5 | profiles | user_role enum |

---

## Table-by-Table Headers

### `profiles` (PRIMARY USER STORE)
```
Headers: [id, email, full_name, cs_cart_user_id, role, updated_at]
Primary Key: id (uuid)
✓ CANONICAL - Use as source of truth
```

**Identity Fields:**
- `id` → `profiles.id` (primary)
- `email` → `profiles.email`
- `full_name` → `profiles.full_name`
- `cs_cart_user_id` → `profiles.user_id`

---

### `cs_cart_admin_users` (EXTERNAL SYNC)
```
Headers: [id, cs_cart_user_id, email, first_name, last_name, phone, status, created_at, updated_at]
Primary Key: id (uuid)
⚠️  Foreign reference to profiles (via cs_cart_user_id)
```

**Identity Fields:**
- `id` → `cs_cart_admin_users.id`
- `cs_cart_user_id` → `cs_cart_admin_users.cs_cart_user_id` (link to profiles)
- `email` → `cs_cart_admin_users.email`
- `full_name` → `CONCAT(first_name, ' ', last_name)`

**Normalization:**
- `cs_cart_admin_users.cs_cart_user_id` → JOIN to `profiles.user_id`

---

### `users` (LEGACY/REFERENCE)
```
Headers: [User, Name, Role, cs_cart_user_id, user_id]
Primary Key: User
⚠️  INCONSISTENT NAMING - Requires normalization
```

**Identity Fields (Normalized):**
- `User` → **email** (not user type)
- `Name` → **full_name** (not just a name field)
- `Role` → **role** (user role)
- `cs_cart_user_id` → **cs_cart_user_id**
- `user_id` → **id** (UUID reference to cs_cart_admin_users)

**Normalization Rules:**
- `users.User` = email format, map to `profiles.email`
- `users.Name` = full name, map to `profiles.full_name`
- `users.Role` = user role enum, map to `profiles.role`

---

### `audit_logs` (AUDIT TRAIL)
```
Headers: [id, user_id, user_name, user_role, action_type, component, payload, created_at]
Primary Key: id (uuid)
ℹ️  Stores snapshots of user state at action time
```

**Identity Fields:**
- `user_id` → Foreign key to `profiles.id`
- `user_name` → Display name (snapshot)
- `user_role` → Role enum (snapshot)

**Note:** These are denormalized snapshots. For current user state, always look in `profiles`.

---

### `cscart_orders` (ORDER DATA WITH USER INFO)
```
Headers: [order_id, cs_cart_user_id, issuer_id, issuer_name, issuer_email, firstname, lastname, email, ...]
⚠️  MIXED NAMING CONVENTIONS - See conflicts below
```

**Identity Field Mapping:**
- `cs_cart_user_id` → Link to `cs_cart_admin_users.cs_cart_user_id`
- `issuer_id` → User ID (order creator)
- `issuer_name` → Full name (snapshot)
- `issuer_email` → Email (snapshot)
- `email` → Customer email (confusing - not order creator!)
- `firstname`, `lastname` → Customer name fields

**Critical:** `email` in this table = **customer email**, not user email!

---

### Other Tables (SECONDARY)

| Table | User Headers | Maps To | Notes |
|-------|--------------|---------|-------|
| `cs_carts` | cs_cart_user_id, user_id | cs_cart_admin_users | |
| `calls_submit` | user_id | profiles.id | |
| `visits` | user_id | profiles.id | |
| `targets` | email, Name | profiles | |

---

## Normalization Rules

### Header Pattern Matching

```
Pattern                          → Normalize To     → Type   → Lookup
^id$|^user_id$|^issuer_id$      → user_id          → uuid   → profiles.id
^email$|^user_email$            → email            → text   → profiles.email
^cs_cart_user_id$               → cs_cart_user_id  → text   → cs_cart_admin_users
^name$|^Name$|^full_name$       → full_name        → text   → profiles.full_name
^role$|^user_role$|^Role$       → role             → text   → profiles.role
```

### Case-Sensitivity Notes
- PostgreSQL table names: **case-insensitive** in queries
- JSON keys (like cscart_orders.User, Name): **case-sensitive**
- When fetching and normalizing: Always use lowercase for consistency

---

## Resolution Priority

### User Lookup Order (Select First Match)

**Step 1:** UUID ID
```sql
SELECT * FROM profiles WHERE id = $1
```
**Use when:** You have `user_id`, `id`, or confirmed UUID

---

**Step 2:** Email Address
```sql
SELECT * FROM profiles WHERE email = $1
```
**Use when:** You have `email` or `user_email`

---

**Step 3:** CS-Cart User ID
```sql
SELECT * FROM cs_cart_admin_users WHERE cs_cart_user_id = $1
```
**Use when:** You have `cs_cart_user_id` and need to lookup profile

---

**Step 4:** CS-Cart Admin Users ID
```sql
SELECT * FROM cs_cart_admin_users WHERE id = $1
```
**Use when:** You have internal cs_cart_admin_users.id

---

## Common Queries

### Get User by Email
```sql
SELECT id, email, full_name, cs_cart_user_id, role 
FROM profiles 
WHERE email = $1;
```

### Get User by UUID
```sql
SELECT id, email, full_name, cs_cart_user_id, role 
FROM profiles 
WHERE id = $1;
```

### Get User by CS-Cart ID
```sql
SELECT p.id, p.email, p.full_name, p.cs_cart_user_id, p.role
FROM profiles p
JOIN cs_cart_admin_users c ON p.cs_cart_user_id = c.cs_cart_user_id
WHERE p.cs_cart_user_id = $1;
```

### Get All Identifiers (Try Any Format)
```sql
SELECT id, email, full_name, cs_cart_user_id, role 
FROM profiles 
WHERE id = $1 
   OR email = $2 
   OR cs_cart_user_id = $3;
```
*Pass any identifier; use NULL for others*

### Normalize User from `users` Table
```sql
SELECT 
  u."User" as email,
  u."Name" as full_name,
  u."Role" as role,
  u.cs_cart_user_id,
  p.id as user_id
FROM users u
LEFT JOIN profiles p ON p.cs_cart_user_id = u.cs_cart_user_id
WHERE u."User" = $1; -- email lookup
```

---

## Known Conflicts & Aliases

### ⚠️ Critical Conflicts

| Field | Table | Actual Meaning | Correct Usage |
|-------|-------|----------------|---------------|
| `User` | users | **email** (not user type!) | Map to `profiles.email` |
| `Name` | users, targets | **full_name** | Map to `profiles.full_name` |
| `Role` | users | **user role** | Map to `profiles.role` |
| `email` | cscart_orders | **CUSTOMER email** (not creator!) | Use `issuer_email` for order creator |

### Aliases (Same Meaning, Different Names)

**User ID:**
- `id` (profiles, audit_logs)
- `user_id` (calls_submit, visits, users)
- `issuer_id` (cscart_orders)

**Email:**
- `email` (profiles, cs_cart_admin_users, targets)
- `user_email` (audit context)
- `issuer_email` (cscart_orders)
- `User` (users table - CONFUSING!)

**Full Name:**
- `full_name` (profiles)
- `Name` (users, targets)
- `issuer_name` (cscart_orders)
- `CONCAT(first_name, ' ', last_name)` (cs_cart_admin_users)

---

## Implementation Guide

### TypeScript: `normalizeUserReference()`

```typescript
type UserIdentifier = {
  id: string;           // uuid
  email: string;
  full_name: string;
  cs_cart_user_id: string | null;
  role: string | null;
};

async function normalizeUserReference(
  input: any
): Promise<UserIdentifier> {
  // Detect input type
  const { key, value } = detectInputType(input);
  
  // Use resolution priority
  switch(key) {
    case 'uuid':
      return await lookupByUUID(value);
    case 'email':
      return await lookupByEmail(value);
    case 'cs_cart_user_id':
      return await lookupByCSCartID(value);
    default:
      throw new Error(`Cannot normalize: ${key}`);
  }
}
```

### TypeScript: `validateAndNormalizeHeader()`

```typescript
function validateAndNormalizeHeader(
  header: string
): string {
  const patterns = {
  'user_id': /^(id|user_id|issuer_id)$/i,
  'email': /^(email|user_email|issuer_email)$/i,
  'cs_cart_user_id': /^cs_cart.*user.*id$/i,
  'full_name': /^(name|full_name|user_name|issuer_name)$/i,
  'role': /^(role|user_role)$/i,
  };
  
  for (const [canonical, pattern] of Object.entries(patterns)) {
    if (pattern.test(header)) {
      return canonical;
    }
  }
  
  return header; // return as-is if no match
}
```

---

## Recommendations

✅ **DO:**
- Always reference users via `profiles` table
- Use `profiles.id` as primary identifier in your code
- Store `email` as backup identifier
- Normalize headers on import using the patterns above

❌ **DON'T:**
- Use `users.User` directly (it's an email, not a user type)
- Assume `email` in cscart_orders is order creator (it's customer email)
- Mix UUID and string IDs without type checking
- Store multiple user identifiers without normalizing

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-02-14 | Initial canonical reference |


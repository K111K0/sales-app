# BNPL Database Schema - Quick Reference

## Tables Structure

### 1. bnpl_branches
```
id (UUID, PK)
├── name (VARCHAR 255, UNIQUE)
├── description (TEXT)
├── location (VARCHAR 255)
├── manager_name (VARCHAR 255)
├── manager_phone (VARCHAR 20)
├── manager_email (VARCHAR 255)
├── is_active (BOOLEAN, DEFAULT true)
└── timestamps (created_at, updated_at)
```

**Purpose**: Track different branches/locations
**Relationships**: Referenced by `bnpl_orders`

---

### 2. bnpl_customers (Core Customer Profile)
```
id (UUID, PK)
├── name (VARCHAR 255, UNIQUE)  // Customer name
├── phone (VARCHAR 20)
├── email (VARCHAR 255)
├── sales_rep_id (UUID)
├── sales_rep_name (VARCHAR 255)
├── credit_limit (DECIMAL 10.2, DEFAULT 50000)  // Max credit
├── current_balance (DECIMAL 10.2)  // Calculated: total_credit - total_debt
├── total_debt (DECIMAL 10.2)  // Sum of unpaid orders
├── total_credit (DECIMAL 10.2)  // Sum of paid amounts/overages
├── risk_score (INTEGER 0-100)
├── status (VARCHAR 50: ACTIVE, SUSPENDED, BLACKLISTED)
├── next_payment_due (VARCHAR: 'من 15 الشهر' or 'من 30 الشهر')
├── notes (TEXT)
└── timestamps (created_at, updated_at)
```

**Purpose**: Customer profiles with credit tracking
**Relationships**: ← Referenced by `bnpl_orders`, `bnpl_transactions`, `bnpl_documents`, `bnpl_customer_actions`, `bnpl_system_events`

---

### 3. bnpl_orders (Installment Orders)
```
id (UUID, PK)
├── order_number (VARCHAR 50, UNIQUE)  // BNPL-{timestamp}
├── customer_id (UUID, FK → bnpl_customers)
├── customer_name (VARCHAR 255)  // Denormalized for speed
├── branch_id (UUID, FK → bnpl_branches, NULLABLE)
├── sales_rep_id (UUID)
├── sales_rep_name (VARCHAR 255)
├── total_amount (DECIMAL 10.2)  // Total order value
├── paid_amount (DECIMAL 10.2, DEFAULT 0)  // Sum from bnpl_transactions
├── remaining_amount (DECIMAL 10.2)  // total - paid
├── status (VARCHAR 50: ACTIVE, COMPLETED, DEFAULTED, PENDING_DOCS, UNDER_REVIEW)
├── risk_score (INTEGER)
├── start_date (DATE)
├── due_date (DATE)
├── notes (TEXT)
└── timestamps (created_at, updated_at)

INDEXES:
├── idx_bnpl_orders_customer_id
├── idx_bnpl_orders_branch_id
└── idx_bnpl_orders_status
```

**Purpose**: Track installment orders linked to customers and branches
**Relationships**: 
- → References `bnpl_customers`
- → References `bnpl_branches`
- ← Referenced by `bnpl_transactions`, `bnpl_documents`, `bnpl_system_events`

---

### 4. bnpl_transactions (Payment Tracking)
```
id (UUID, PK)
├── order_id (UUID, FK → bnpl_orders)
├── customer_id (UUID, FK → bnpl_customers)
├── amount (DECIMAL 10.2)  // Payment amount
├── reference_number (VARCHAR 100)  // Check #, transfer ref, etc
├── transaction_date (DATE)  // When payment was made
├── status (VARCHAR 50: PAID, PENDING, OVERDUE, PARTIAL, CANCELLED)
├── notes (TEXT)
├── created_by (UUID)  // User who recorded payment
├── created_by_name (VARCHAR 255)
└── timestamps (created_at, updated_at)

INDEXES:
├── idx_bnpl_transactions_order_id
├── idx_bnpl_transactions_customer_id
├── idx_bnpl_transactions_status
└── idx_bnpl_transactions_date
```

**Purpose**: Track all payments/transactions
**Relationships**:
- → References `bnpl_orders`
- → References `bnpl_customers`
- Updates: `bnpl_orders.paid_amount` (automatic in API)
- Updates: `bnpl_customers.current_balance`, `total_credit` (automatic in API)

---

### 5. bnpl_documents (Document Management)
```
id (UUID, PK)
├── order_id (UUID, FK → bnpl_orders)
├── customer_id (UUID, FK → bnpl_customers)
├── document_type (VARCHAR 50: CONTRACT, PACKING_SLIP, INVOICE, ID_COPY, CHECKS)
├── name (VARCHAR 255)  // Document name/title
├── status (VARCHAR 50: SIGNED, PENDING, VERIFIED, MISSING, REJECTED)
├── url (TEXT)  // Supabase storage path
├── file_size (VARCHAR 50)  // e.g., "2.5 MB"
├── pages (INTEGER)
├── required (BOOLEAN, DEFAULT true)
├── signed_by (VARCHAR 255)  // Who signed
├── signed_date (TIMESTAMP)  // When signed
├── upload_date (TIMESTAMP)  // When uploaded
└── timestamps (created_at, updated_at)

INDEXES:
├── idx_bnpl_documents_order_id
├── idx_bnpl_documents_customer_id
└── idx_bnpl_documents_status
```

**Purpose**: Track and store documents (contracts, invoices, IDs, checks)
**Relationships**:
- → References `bnpl_orders`
- → References `bnpl_customers`

---

### 6. bnpl_customer_actions (Action Tracking)
```
id (UUID, PK)
├── customer_id (UUID, FK → bnpl_customers)
├── action_type (VARCHAR 100: PAYMENT_DUE, REMINDER_SENT, DOCUMENT_REQUEST, FOLLOW_UP, NOTE_ADDED, SUSPENSION, BLACKLIST)
├── description (TEXT)  // Details of the action
├── due_date (DATE)  // When action is due
├── completed_date (TIMESTAMP)  // When completed
├── status (VARCHAR 50: PENDING, COMPLETED, CANCELLED)
├── assigned_to (UUID)  // User assigned to
├── assigned_to_name (VARCHAR 255)
├── created_by (UUID)  // Who created action
├── created_by_name (VARCHAR 255)
└── timestamps (created_at, updated_at)

INDEXES:
├── idx_bnpl_customer_actions_customer_id
└── idx_bnpl_customer_actions_status
```

**Purpose**: Track customer dues, reminders, and follow-up actions
**Relationships**: → References `bnpl_customers`

---

### 7. bnpl_system_events (Audit Log)
```
id (UUID, PK)
├── action (VARCHAR 100)  // What action was performed
├── module (VARCHAR 100)  // Which module (BNPL_VAULT, etc)
├── severity (VARCHAR 20: INFO, WARNING, ERROR, CRITICAL, DEFAULT INFO)
├── user_id (UUID)  // Who performed action
├── user_name (VARCHAR 255)
├── details (TEXT)  // Description
├── customer_id (UUID, FK → bnpl_customers, NULLABLE)
├── order_id (UUID, FK → bnpl_orders, NULLABLE)
├── metadata (JSONB)  // Additional data
└── created_at (TIMESTAMP)

INDEXES:
├── idx_bnpl_system_events_created_at
├── idx_bnpl_system_events_action
├── idx_bnpl_system_events_customer_id
└── idx_bnpl_system_events_order_id
```

**Purpose**: Complete audit log for all system operations
**Relationships**: 
- → References `bnpl_customers` (NULLABLE)
- → References `bnpl_orders` (NULLABLE)

---

## Data Flow & Relationships

```
┌─────────────────────────────────────────────────────────────────┐
│                    BNPL SYSTEM ARCHITECTURE                      │
└─────────────────────────────────────────────────────────────────┘

                           bnpl_branches
                                ▲
                                │ (optional)
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
        ▼                       ▼                       ▼
   bnpl_customers ◄──── bnpl_orders ────► bnpl_documents
        ▲                   │   ▲              ▲
        │                   │   └──────┬───────┘
        │                   │          │
        │                   ▼          │
        │            bnpl_transactions │
        │                   │          │
        └───────────┬───────┘          │
                    │                  │
                    ▼                  ▼
        ┌───────────────────────────────────────┐
        │    bnpl_customer_actions              │
        │    bnpl_system_events (audit log)     │
        └───────────────────────────────────────┘
```

---

## Common Operations & Which Tables They Touch

### Adding a Customer
1. INSERT into `bnpl_customers`
2. Log in `bnpl_system_events`

### Creating an Order
1. INSERT into `bnpl_orders` (linked to `bnpl_customers`)
2. Optionally set `branch_id`
3. Log in `bnpl_system_events`

### Recording a Payment
1. INSERT into `bnpl_transactions`
2. UPDATE `bnpl_orders` (paid_amount, remaining_amount)
3. UPDATE `bnpl_customers` (current_balance, total_credit)
4. Log in `bnpl_system_events`
5. CREATE action in `bnpl_customer_actions`

### Uploading a Document
1. INSERT into `bnpl_documents`
2. UPDATE `bnpl_orders` status to PENDING_DOCS if needed
3. Log in `bnpl_system_events`

### Signing a Document
1. UPDATE `bnpl_documents` (status, signed_by, signed_date)
2. Log in `bnpl_system_events`
3. Check if all required documents signed → UPDATE `bnpl_orders.status` to ACTIVE

### Following Up on Customer
1. CREATE in `bnpl_customer_actions` (FOLLOW_UP)
2. Log in `bnpl_system_events`
3. Later: UPDATE action status to COMPLETED

---

## API Functions Summary

### Customer Operations
- `fetchBNPLCustomers()` - Get all active customers
- `fetchCustomerById(id)` - Get single customer
- `createBNPLCustomer(data)` - Create new customer
- `updateBNPLCustomer(id, updates)` - Update customer
- `searchBNPLCustomers(term)` - Search customers

### Order Operations
- `fetchSupabaseBNPLOrders(customerId?)` - Get orders with joined data
- `createBNPLOrderInDB(data)` - Create order
- `updateBNPLOrderInDB(id, updates)` - Update order

### Payment Operations
- `fetchTransactionsByOrder(orderId)` - Get order payments
- `fetchTransactionsByCustomer(customerId)` - Get customer payments
- `addPaymentToDatabase(data)` - Record payment (updates orders & customers)

### Document Operations
- `fetchDocumentsByOrder(orderId)` - Get order documents
- `fetchDocumentsByCustomer(customerId)` - Get customer documents
- `uploadDocument(data)` - Add document
- `updateDocumentStatus(id, updates)` - Sign/verify document

### Action Operations
- `fetchCustomerActions(customerId)` - Get pending actions
- `createCustomerAction(data)` - Create action
- `updateCustomerAction(id, updates)` - Complete action

### System Operations
- `logSystemEventInDB(event)` - Log any action
- `getFullCustomerProfile(id)` - Get all customer data

---

## RLS Policies

**Current**: All tables allow admin full access
**Future**: Customize per role (e.g., sales reps can only see their customers)

```sql
-- Example: Sales reps can only see their own customers
CREATE POLICY "Sales rep access" 
  ON bnpl_customers 
  FOR ALL 
  USING (auth.jwt() ->> 'role' = 'admin' OR sales_rep_id = auth.user_id());
```

---

## Notes

1. **All calculated fields** (current_balance, paid_amount, remaining_amount) are updated automatically in API functions
2. **Denormalized fields** (customer_name, sales_rep_name) stored for query speed
3. **Timestamps** in ALL tables for audit trail
4. **Foreign keys** with CASCADE delete for data integrity
5. **Indexes** on frequently filtered columns for performance

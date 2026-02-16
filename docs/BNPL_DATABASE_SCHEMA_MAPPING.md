# BNPL Vault - Database Schema & API Mapping

## Overview
This document maps every data operation in the BNPLVault component to its corresponding Supabase table and API function.

---

## Database Tables Created

### 1. **bnpl_branches**
- **Purpose**: Track different branches/locations for installment orders
- **Fields**: id, name, description, location, manager_name, manager_phone, manager_email, is_active, created_at, updated_at
- **Use in Component**: Filter orders by branch, assign orders to branches

### 2. **bnpl_customers**
- **Purpose**: Customer profile with credit limit and balance tracking
- **Fields**: id, name, phone, email, sales_rep_id, sales_rep_name, credit_limit, current_balance, total_debt, total_credit, risk_score, status, next_payment_due, notes, created_at, updated_at
- **Replaces**: CustomerProfile interface data
- **Key Operations**: 
  - Load all customers: `fetchBNPLCustomers()`
  - Get by ID: `fetchCustomerById(customerId)`
  - Create: `createBNPLCustomer()`
  - Update: `updateBNPLCustomer()`

### 3. **bnpl_orders**
- **Purpose**: Installment orders linked to customers and branches
- **Fields**: id, order_number, customer_id, customer_name, branch_id, sales_rep_id, sales_rep_name, total_amount, paid_amount, remaining_amount, status, risk_score, start_date, due_date, notes, created_at, updated_at
- **Replaces**: BNPLOrder interface data
- **Key Operations**:
  - Fetch orders: `fetchSupabaseBNPLOrders(customerId?)`
  - Create order: `createBNPLOrderInDB()`
  - Update order: `updateBNPLOrderInDB()`

### 4. **bnpl_transactions**
- **Purpose**: Payment tracking for all transactions
- **Fields**: id, order_id, customer_id, amount, reference_number, transaction_date, status, notes, created_by, created_by_name, created_at, updated_at
- **Replaces**: BNPLPayment interface data
- **Key Operations**:
  - Fetch by order: `fetchTransactionsByOrder(orderId)`
  - Fetch by customer: `fetchTransactionsByCustomer(customerId)`
  - Add payment: `addPaymentToDatabase()`

### 5. **bnpl_documents**
- **Purpose**: Document metadata and storage tracking
- **Fields**: id, order_id, customer_id, document_type, name, status, url, file_size, pages, required, signed_by, signed_date, upload_date, created_at, updated_at
- **Replaces**: BNPLDocument interface data
- **Key Operations**:
  - Fetch by order: `fetchDocumentsByOrder(orderId)`
  - Fetch by customer: `fetchDocumentsByCustomer(customerId)`
  - Upload: `uploadDocument()`
  - Update status: `updateDocumentStatus()`

### 6. **bnpl_customer_actions**
- **Purpose**: Track customer dues, reminders, and action items
- **Fields**: id, customer_id, action_type, description, due_date, completed_date, status, assigned_to, assigned_to_name, created_by, created_by_name, created_at, updated_at
- **Use in Component**: Track payment reminders, document requests, follow-ups
- **Key Operations**:
  - Fetch actions: `fetchCustomerActions(customerId)`
  - Create action: `createCustomerAction()`
  - Update action: `updateCustomerAction()`

### 7. **bnpl_system_events**
- **Purpose**: Audit log for all system actions
- **Fields**: id, action, module, severity, user_id, user_name, details, customer_id, order_id, metadata, created_at
- **Replaces**: logSystemEvent() Google Sheets logging
- **Key Operations**:
  - Log event: `logSystemEventInDB()`

---

## Component Line-by-Line Mapping

### 1. Initial Load & Customer Grouping
**Location**: `loadOrdersData()` function (lines ~75-110)

**Current**: 
- Calls `fetchBNPLOrdersFromSheet()` (Google Sheets)
- Groups manually in component

**Update to**:
```typescript
const loadOrdersData = async () => {
  try {
    setIsLoading(true);
    
    // Option A: Load from DB + use full profile
    const customers = await fetchBNPLCustomers();
    const ordersData = await fetchSupabaseBNPLOrders(); // Auto-includes payments & docs
    
    setCustomers(customers);
    setBnplOrders(ordersData);
    
    // Log action
    await logSystemEventInDB({
      action: 'BNPL_DATA_LOADED',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      details: `Loaded ${customers.length} customers with orders`
    });
  } catch (error) {
    console.error('Error loading BNPL data:', error);
    toast.error('خطأ في تحميل بيانات BNPL');
  } finally {
    setIsLoading(false);
  }
};
```

**Tables Used**:
- `bnpl_customers` - Get all active customers
- `bnpl_orders` - Get orders with related transactions & documents

---

### 2. Customer Selection
**Location**: `handleCustomerSelect()` function (lines ~111-125)

**Current**: 
- Selects from memory
- Logs to Google Sheets

**Update to**:
```typescript
const handleCustomerSelect = async (customer: CustomerProfile) => {
  setSelectedCustomer(customer);
  
  // Fetch full profile from DB
  const profile = await getFullCustomerProfile(customer.id);
  
  // Log event to bnpl_system_events
  await logSystemEventInDB({
    action: 'BNPL_CUSTOMER_VIEW',
    module: 'BNPL_VAULT',
    severity: 'INFO',
    customer_id: customer.id,
    details: `Viewed customer: ${customer.name}`
  });
};
```

**Tables Used**:
- `bnpl_customers` - Get customer data
- `bnpl_orders` - Get related orders
- `bnpl_transactions` - Get payment history
- `bnpl_documents` - Get attached documents
- `bnpl_customer_actions` - Get pending actions
- `bnpl_system_events` - Log the view

---

### 3. Document Viewing
**Location**: `handleDocView()` function (lines ~126-133)

**Current**:
- Just logs to Google Sheets
- No database persistence

**Update to**:
```typescript
const handleDocView = async (doc: BNPLDocument) => {
  toast.info(`جاري فتح المستند: ${doc.name}`);
  
  // Log document view
  await logSystemEventInDB({
    action: 'DOCUMENT_VIEW',
    module: 'BNPL_VAULT',
    severity: 'INFO',
    details: `Document viewed: ${doc.name} (${doc.type})`,
    metadata: { document_id: doc.id }
  });
};
```

**Tables Used**:
- `bnpl_documents` - Document metadata
- `bnpl_system_events` - Audit log

---

### 4. Add Payment
**Location**: `handleAddPayment()` function (lines ~134-169)

**Current**:
- Creates payment object in memory
- Calls `addPaymentToSheet()` to Google Sheets

**Update to**:
```typescript
const handleAddPayment = async () => {
  if (!selectedCustomer || !paymentForm.amount || !paymentForm.date) {
    toast.info('برجاء ملء جميع الحقول المطلوبة');
    return;
  }

  try {
    // Find the order to update
    const order = selectedCustomer.orders[0]; // or select specific order
    
    // Add payment to database
    const payment = await addPaymentToDatabase({
      order_id: order.id,
      customer_id: selectedCustomer.id,
      amount: parseFloat(paymentForm.amount),
      transaction_date: paymentForm.date,
      reference_number: paymentForm.reference,
      status: 'PAID',
      notes: `دفعة من ${selectedCustomer.name}`
    });

    // Log the action
    await logSystemEventInDB({
      action: 'PAYMENT_ADDED',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      customer_id: selectedCustomer.id,
      order_id: order.id,
      details: `Payment added: ${paymentForm.amount} ر.س`,
      metadata: { payment_id: payment.id }
    });

    // Create action item for tracking
    await createCustomerAction({
      customer_id: selectedCustomer.id,
      action_type: 'PAYMENT_RECORDED',
      description: `تم استلام دفعة: ${paymentForm.amount} ر.س`,
      created_by_name: 'Current User'
    });

    setPaymentForm({ amount: '', date: '', reference: '' });
    setShowAddPayment(false);
    toast.success(`✅ تم تسجيل الدفعة بنجاح: ${paymentForm.amount.toLocaleString()} ر.س`);
    
    // Reload data
    loadOrdersData();
  } catch (error) {
    console.error('Error adding payment:', error);
    toast.error('خطأ في تسجيل الدفعة');
  }
};
```

**Tables Used**:
- `bnpl_transactions` - Store payment
- `bnpl_orders` - Update paid_amount & remaining_amount
- `bnpl_customers` - Update current_balance & total_credit
- `bnpl_system_events` - Audit log
- `bnpl_customer_actions` - Track action

---

### 5. Edit Customer
**Location**: `handleEditCustomer()` function (lines ~170-203)

**Current**:
- Updates in-memory object
- Calls `updateCustomerDataInSheet()` to Google Sheets

**Update to**:
```typescript
const handleEditCustomer = async () => {
  if (!selectedCustomer || !editForm.name) {
    toast.info('برجاء ملء البيانات المطلوبة');
    return;
  }

  try {
    // Update customer in database
    const updatedCustomer = await updateBNPLCustomer(selectedCustomer.id, {
      name: editForm.name,
      credit_limit: editForm.creditLimit,
      current_balance: editForm.currentBalance
    });

    // Log the change
    await logSystemEventInDB({
      action: 'CUSTOMER_UPDATED',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      customer_id: selectedCustomer.id,
      details: `Customer updated: ${editForm.name}`,
      metadata: {
        old_name: selectedCustomer.name,
        new_credit_limit: editForm.creditLimit,
        new_balance: editForm.currentBalance
      }
    });

    // Create action item
    await createCustomerAction({
      customer_id: selectedCustomer.id,
      action_type: 'CUSTOMER_PROFILE_UPDATED',
      description: `تحديث البيانات: الحد الائتماني ${editForm.creditLimit} ر.س`,
      created_by_name: 'Current User'
    });

    setSelectedCustomer(updatedCustomer);
    setShowEditCustomer(false);
    toast.success('✅ تم تحديث بيانات العميل بنجاح');
    loadOrdersData();
  } catch (error) {
    console.error('Error updating customer:', error);
    toast.error('خطأ في تحديث البيانات');
  }
};
```

**Tables Used**:
- `bnpl_customers` - Update customer data
- `bnpl_system_events` - Audit log
- `bnpl_customer_actions` - Track update action

---

## Component State Structure (To Replace with DB)

### Current:
```typescript
const [bnplOrders, setBnplOrders] = useState<BNPLOrder[]>([]);
const [customers, setCustomers] = useState<CustomerProfile[]>([]);
const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
```

### Better (with DB):
```typescript
// Fetch from DB on mount
const [customers, setCustomers] = useState<any[]>([]);
const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
const [orders, setOrders] = useState<BNPLOrder[]>([]);
const [transactions, setTransactions] = useState<any[]>([]);
const [documents, setDocuments] = useState<BNPLDocument[]>([]);
const [actions, setActions] = useState<any[]>([]);

// Use getFullCustomerProfile() to load all related data together
```

---

## Search & Filter Operations

### Current Search (Lines ~343-346):
```typescript
const filteredCustomers = customers.filter((c: CustomerProfile) => 
  c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
  c.salesRep.toLowerCase().includes(searchTerm.toLowerCase())
);
```

### Update to Use DB Query:
```typescript
export async function searchBNPLCustomers(searchTerm: string) {
  const { data, error } = await supabase
    .from('bnpl_customers')
    .select('*')
    .or(`name.ilike.%${searchTerm}%,sales_rep_name.ilike.%${searchTerm}%`)
    .eq('status', 'ACTIVE');
  
  if (error) throw error;
  return data || [];
}
```

---

## Summary of Required DB Operations

| Operation | Table | Function | Component Location |
|-----------|-------|----------|-------------------|
| Load all customers | bnpl_customers | fetchBNPLCustomers() | loadOrdersData() |
| Load orders with payments & docs | bnpl_orders + bnpl_transactions + bnpl_documents | fetchSupabaseBNPLOrders() | loadOrdersData() |
| Get customer by ID | bnpl_customers | fetchCustomerById() | handleCustomerSelect() |
| Create customer | bnpl_customers | createBNPLCustomer() | (Add button needed) |
| Update customer | bnpl_customers | updateBNPLCustomer() | handleEditCustomer() |
| Add payment | bnpl_transactions | addPaymentToDatabase() | handleAddPayment() |
| Update order balance | bnpl_orders | updateBNPLOrderInDB() | addPaymentToDatabase() (auto) |
| Fetch documents | bnpl_documents | fetchDocumentsByCustomer() | loadOrdersData() |
| Upload document | bnpl_documents | uploadDocument() | (Doc upload handler) |
| Update document status | bnpl_documents | updateDocumentStatus() | (Sign handler) |
| Create action item | bnpl_customer_actions | createCustomerAction() | handleAddPayment(), handleEditCustomer() |
| Get action items | bnpl_customer_actions | fetchCustomerActions() | (Actions tab) |
| Log event | bnpl_system_events | logSystemEventInDB() | All operations |

---

## Next Steps

1. **Deploy Migration**: Run `create_bnpl_schema.sql` in Supabase
2. **Update BNPLVault.tsx**: Replace Google Sheets calls with new API functions
3. **Update bnplService.ts**: Ensure all functions are exported and used
4. **Test Integration**: Verify data flows correctly from DB to component
5. **Add Missing Features**:
   - Document upload handler
   - Branch selection dropdown
   - Customer action tracking UI
   - Search optimization with DB queries

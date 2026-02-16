# BNPL Integration Guide - Move from Google Sheets to Supabase

## Quick Start

### Step 1: Deploy Database Schema
```bash
# Run this SQL in Supabase SQL Editor
# File: supabase/migrations/create_bnpl_schema.sql
```

### Step 2: Update BNPLVault Component

Replace Google Sheets imports with new Supabase imports:

```typescript
// Remove:
// import { fetchBNPLOrdersFromSheet } from '../services/googleSheetsService';
// import { addPaymentToSheet, updateCustomerDataInSheet } from '../services/googleSheetsService';

// Add:
import {
  fetchBNPLCustomers,
  fetchSupabaseBNPLOrders,
  fetchCustomerById,
  updateBNPLCustomer,
  addPaymentToDatabase,
  fetchDocumentsByCustomer,
  fetchTransactionsByCustomer,
  fetchCustomerActions,
  uploadDocument,
  updateDocumentStatus,
  createCustomerAction,
  logSystemEventInDB,
  getFullCustomerProfile
} from '../services/bnplService';
```

---

## Component Updates

### Update 1: Load Orders (Line ~75-110)

**Before:**
```typescript
const loadOrdersData = async () => {
  try {
    setIsLoading(true);
    const bnplData = await fetchBNPLOrdersFromSheet();
    setBnplOrders(bnplData);
    // Manual grouping...
  }
}
```

**After:**
```typescript
const loadOrdersData = async () => {
  try {
    setIsLoading(true);
    
    // Load customers and orders from database
    const [customers, orders] = await Promise.all([
      fetchBNPLCustomers(),
      fetchSupabaseBNPLOrders()
    ]);
    
    setCustomers(customers);
    setBnplOrders(orders);
    
    // Log system event
    await logSystemEventInDB({
      action: 'BNPL_DATA_LOADED',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      details: `Loaded ${customers.length} customers with ${orders.length} orders`
    });
    
    if (customers.length > 0) {
      toast.success(`تم تحميل ${customers.length} عميل مع ${orders.length} طلب BNPL`);
    }
  } catch (error) {
    console.error('Error loading BNPL orders:', error);
    toast.error('خطأ في تحميل بيانات BNPL');
  } finally {
    setIsLoading(false);
  }
};
```

---

### Update 2: Customer Selection (Line ~111-125)

**Before:**
```typescript
const handleCustomerSelect = (customer: CustomerProfile) => {
  setSelectedCustomer(customer);
  setEditForm({ ... });
  setActiveTab('details');
  logSystemEvent({ ... }); // Google Sheets
};
```

**After:**
```typescript
const handleCustomerSelect = async (customer: CustomerProfile) => {
  try {
    // Fetch full customer profile from database
    const fullProfile = await getFullCustomerProfile(customer.id);
    
    setSelectedCustomer(customer);
    setEditForm({
      name: customer.name,
      creditLimit: customer.creditLimit || 50000,
      currentBalance: customer.currentBalance
    });
    setActiveTab('details');
    
    // Log to database
    await logSystemEventInDB({
      action: 'BNPL_CUSTOMER_VIEW',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      customer_id: customer.id,
      details: `Viewed customer profile: ${customer.name}`
    });
  } catch (error) {
    console.error('Error loading customer profile:', error);
    toast.error('خطأ في تحميل بيانات العميل');
  }
};
```

---

### Update 3: Document View (Line ~126-133)

**Before:**
```typescript
const handleDocView = (doc: BNPLDocument) => {
  toast.info(`جاري فتح المستند: ${doc.name}`);
  logSystemEvent({ ... }); // Google Sheets
};
```

**After:**
```typescript
const handleDocView = async (doc: BNPLDocument) => {
  try {
    toast.info(`جاري فتح المستند: ${doc.name}`);
    
    // Log document view to database
    await logSystemEventInDB({
      action: 'DOCUMENT_VIEW',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      details: `Viewed document: ${doc.name} (${doc.type})`,
      metadata: { document_id: doc.id }
    });
    
    // If doc has URL, open it
    if (doc.url) {
      window.open(doc.url, '_blank');
    }
  } catch (error) {
    console.error('Error viewing document:', error);
  }
};
```

---

### Update 4: Add Payment (Line ~134-169)

**Before:**
```typescript
const handleAddPayment = async () => {
  // Validation...
  const newPayment: BNPLPayment = { ... };
  
  // Call Google Sheets API
  await addPaymentToSheet({ ... });
  
  // Update local state
  setSelectedCustomer(updatedCustomer);
  loadOrdersData();
};
```

**After:**
```typescript
const handleAddPayment = async () => {
  if (!selectedCustomer || !paymentForm.amount || !paymentForm.date) {
    toast.info('برجاء ملء جميع الحقول المطلوبة');
    return;
  }

  try {
    // Find the order (you may need to modify this based on UI)
    const order = selectedCustomer.orders?.[0];
    if (!order) {
      toast.error('لم يتم العثور على الطلب');
      return;
    }

    // Record payment in database
    const payment = await addPaymentToDatabase({
      order_id: order.id,
      customer_id: selectedCustomer.id,
      amount: parseFloat(paymentForm.amount),
      transaction_date: paymentForm.date,
      reference_number: paymentForm.reference || '',
      status: 'PAID',
      notes: `دفعة من ${selectedCustomer.name}`,
      created_by_name: 'Current User' // Get from auth context
    });

    // Create action item for tracking
    await createCustomerAction({
      customer_id: selectedCustomer.id,
      action_type: 'PAYMENT_RECORDED',
      description: `تم تسجيل دفعة: ${paymentForm.amount} ر.س`,
      created_by_name: 'Current User'
    });

    // Log system event
    await logSystemEventInDB({
      action: 'PAYMENT_ADDED',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      customer_id: selectedCustomer.id,
      order_id: order.id,
      details: `Payment recorded: ${paymentForm.amount} ر.س for ${selectedCustomer.name}`,
      metadata: { payment_id: payment.id }
    });

    // Clear form and reload
    setPaymentForm({ amount: '', date: '', reference: '' });
    setShowAddPayment(false);
    toast.success(`✅ تم تسجيل الدفعة بنجاح: ${paymentForm.amount.toLocaleString()} ر.س`);
    
    // Reload data from database
    await loadOrdersData();
  } catch (error) {
    console.error('Error adding payment:', error);
    toast.error('خطأ في تسجيل الدفعة');
  }
};
```

---

### Update 5: Edit Customer (Line ~170-203)

**Before:**
```typescript
const handleEditCustomer = async () => {
  // Validation...
  const updatedCustomer = { ... };
  
  // Call Google Sheets API
  await updateCustomerDataInSheet({ ... });
  
  setSelectedCustomer(updatedCustomer);
  loadOrdersData();
};
```

**After:**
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

    // Create action item for audit trail
    await createCustomerAction({
      customer_id: selectedCustomer.id,
      action_type: 'CUSTOMER_PROFILE_UPDATED',
      description: `تحديث: الحد الائتماني ${editForm.creditLimit} ر.س, الرصيد ${editForm.currentBalance} ر.س`,
      created_by_name: 'Current User'
    });

    // Log system event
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

    setSelectedCustomer({ ...selectedCustomer, ...updatedCustomer });
    setShowEditCustomer(false);
    toast.success('✅ تم تحديث بيانات العميل بنجاح');
    
    // Reload data
    await loadOrdersData();
  } catch (error) {
    console.error('Error updating customer:', error);
    toast.error('خطأ في تحديث البيانات');
  }
};
```

---

### Update 6: Search (Line ~343-346)

**Before:**
```typescript
const filteredCustomers = customers.filter((c: CustomerProfile) => 
  c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
  c.salesRep.toLowerCase().includes(searchTerm.toLowerCase())
);
```

**After:**
```typescript
// Add a debounced search function
const [filteredCustomers, setFilteredCustomers] = useState<CustomerProfile[]>([]);

const handleSearch = async (term: string) => {
  setSearchTerm(term);
  
  if (!term.trim()) {
    setFilteredCustomers(customers);
    return;
  }

  try {
    // Query database for search
    const { data, error } = await supabase
      .from('bnpl_customers')
      .select('*')
      .or(`name.ilike.%${term}%,sales_rep_name.ilike.%${term}%`)
      .eq('status', 'ACTIVE');
    
    if (error) throw error;
    setFilteredCustomers(data || []);
  } catch (error) {
    console.error('Error searching customers:', error);
    // Fall back to client-side filter
    setFilteredCustomers(customers.filter(c => 
      c.name.toLowerCase().includes(term.toLowerCase()) ||
      c.salesRep.toLowerCase().includes(term.toLowerCase())
    ));
  }
};

// In JSX:
<input 
  type="text" 
  placeholder="بحث عن العميل أو البريد..." 
  value={searchTerm}
  onChange={(e) => handleSearch(e.target.value)}
  // ...
/>
```

---

### Update 7: Document Upload (Optional - New Feature)

**Add new handler:**
```typescript
const handleDocumentUpload = async (file: File, docType: 'CONTRACT' | 'PACKING_SLIP' | 'INVOICE' | 'ID_COPY' | 'CHECKS') => {
  if (!selectedCustomer || !selectedCustomer.orders?.[0]) {
    toast.error('برجاء اختيار طلب أولاً');
    return;
  }

  try {
    setIsLoading(true);

    // Upload file to Supabase Storage
    const fileName = `${Date.now()}_${file.name}`;
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('bnpl-documents')
      .upload(`${selectedCustomer.id}/${fileName}`, file);

    if (uploadError) throw uploadError;

    // Get public URL
    const { data: urlData } = supabase
      .storage
      .from('bnpl-documents')
      .getPublicUrl(`${selectedCustomer.id}/${fileName}`);

    // Record in database
    const document = await uploadDocument({
      order_id: selectedCustomer.orders[0].id,
      customer_id: selectedCustomer.id,
      document_type: docType,
      name: file.name,
      url: urlData?.publicUrl,
      file_size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      status: 'PENDING'
    });

    // Log event
    await logSystemEventInDB({
      action: 'DOCUMENT_UPLOADED',
      module: 'BNPL_VAULT',
      severity: 'INFO',
      customer_id: selectedCustomer.id,
      details: `Document uploaded: ${file.name} (${docType})`,
      metadata: { document_id: document.id }
    });

    toast.success(`تم رفع المستند: ${file.name}`);
    await loadOrdersData();
  } catch (error) {
    console.error('Error uploading document:', error);
    toast.error('خطأ في رفع المستند');
  } finally {
    setIsLoading(false);
  }
};
```

---

## Required Dependencies

Make sure these packages are available (usually pre-installed):

```typescript
import { supabase } from '../../../lib/supabase'; // Existing
import { useToast } from '../../../utils/useToast'; // Existing
```

---

## Testing Checklist

- [ ] Delete Google Sheets API calls
- [ ] Verify `loadOrdersData()` loads from DB
- [ ] Test customer selection
- [ ] Test adding payment
- [ ] Test editing customer
- [ ] Test document view
- [ ] Test search
- [ ] Verify system events are logged
- [ ] Check audit logs in `bnpl_system_events`
- [ ] Verify calculated fields (balance, remaining) are correct

---

## Data Migration (Optional)

If you have existing data in Google Sheets:

```typescript
// One-time migration function
export async function migrateFromGoogleSheets() {
  try {
    // 1. Fetch all data from Google Sheets
    const orders = await fetchBNPLOrdersFromSheet();
    
    // 2. Group by customer and create customer records
    const customerMap = new Map();
    orders.forEach(order => {
      if (!customerMap.has(order.customerName)) {
        customerMap.set(order.customerName, {
          name: order.customerName,
          sales_rep_name: order.salesRep,
          credit_limit: 50000,
          status: 'ACTIVE'
        });
      }
    });

    // 3. Insert customers
    const { data: customers } = await supabase
      .from('bnpl_customers')
      .insert(Array.from(customerMap.values()))
      .select();

    // 4. Insert orders with customer IDs
    // 5. Insert transactions
    // 6. Insert documents
    
    console.log('Migration complete!');
  } catch (error) {
    console.error('Migration error:', error);
  }
}
```

---

## Performance Notes

1. **Indexes**: All frequently filtered columns are indexed
2. **Joins**: Queries automatically join related tables
3. **Caching**: Consider React Query for automatic caching
4. **Real-time**: Enable Supabase subscriptions for live updates:

```typescript
useEffect(() => {
  const subscription = supabase
    .from('bnpl_customers')
    .on('*', payload => {
      console.log('Customer updated:', payload);
      loadOrdersData(); // Refresh
    })
    .subscribe();

  return () => subscription.unsubscribe();
}, []);
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Relation ... not found" | Run migration SQL in Supabase |
| "Function ... not exported" | Check bnplService.ts exports |
| "CORS error" | Check Supabase URL in config |
| "RLS policy violation" | Check user auth state and policies |
| "Data not updating" | Verify cascade updates in API functions |

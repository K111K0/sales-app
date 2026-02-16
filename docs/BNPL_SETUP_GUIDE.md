# BNPL Database Initialization & Setup Guide

## Pre-requisites

1. **Supabase Project** - Must be set up (assumed already done)
2. **Supabase Client** - Already configured in `lib/supabase.ts`
3. **Authentication** - Users must be authenticated to access tables

---

## Step 1: Verify Supabase Configuration

Check `lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)
```

Verify `.env.local` has:
```
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key
```

---

## Step 2: Deploy Database Schema

### Method 1: Using Supabase Dashboard (Recommended)

1. Go to Supabase Dashboard → SQL Editor
2. Click "New Query"
3. Copy the entire content of `supabase/migrations/create_bnpl_schema.sql`
4. Paste into SQL Editor
5. Click "Run"
6. Wait for success message

### Method 2: Using Supabase CLI

```bash
# Install CLI if not already installed
npm install -g supabase

# Link to your project
supabase link --project-ref your-project-ref

# Run migration
supabase db push

# Or manually:
supabase db execute --file supabase/migrations/create_bnpl_schema.sql
```

---

## Step 3: Verify Tables Created

In Supabase Dashboard → Table Editor, you should see:

- [ ] `bnpl_branches`
- [ ] `bnpl_customers`
- [ ] `bnpl_orders`
- [ ] `bnpl_transactions`
- [ ] `bnpl_documents`
- [ ] `bnpl_customer_actions`
- [ ] `bnpl_system_events`

Click each table and verify columns match the schema.

---

## Step 4: Enable RLS (Row Level Security)

All tables have RLS enabled and default policy:

```sql
-- Already in schema, but verify:
CREATE POLICY "Admin full access" 
  ON bnpl_customers FOR ALL USING (true);
```

### Check RLS Status:
1. Go to Supabase Dashboard → Authentication → Policies
2. For each BNPL table, verify policies are set
3. All should show "✅ RLS Enabled"

---

## Step 5: Create Storage Bucket (For Documents)

Optional - only if storing actual document files:

```bash
# Via Supabase Dashboard:
# 1. Go to Storage
# 2. Click "New Bucket"
# 3. Name: "bnpl-documents"
# 4. Make Public: No (or Yes if documents are public)
# 5. Create
```

Or via API:

```typescript
const { data, error } = await supabase
  .storage
  .createBucket('bnpl-documents', {
    public: false,
    allowedMimeTypes: ['application/pdf', 'image/*'],
    fileSizeLimit: 52428800 // 50MB
  })
```

---

## Step 6: Test Connection

Create a test file `test-bnpl.ts`:

```typescript
import { supabase } from './lib/supabase'

async function testConnection() {
  try {
    // Test 1: Read customers
    const { data: customers, error: err1 } = await supabase
      .from('bnpl_customers')
      .select('*')
      .limit(1)
    
    if (err1) throw err1
    console.log('✅ Can read bnpl_customers')

    // Test 2: Insert test customer
    const { data: newCustomer, error: err2 } = await supabase
      .from('bnpl_customers')
      .insert([{
        name: 'Test Customer ' + Date.now(),
        phone: '0501234567',
        credit_limit: 50000
      }])
      .select()
      .single()

    if (err2) throw err2
    console.log('✅ Can insert into bnpl_customers')

    // Test 3: Update
    const { error: err3 } = await supabase
      .from('bnpl_customers')
      .update({ notes: 'Test update' })
      .eq('id', newCustomer.id)

    if (err3) throw err3
    console.log('✅ Can update bnpl_customers')

    // Test 4: Delete
    const { error: err4 } = await supabase
      .from('bnpl_customers')
      .delete()
      .eq('id', newCustomer.id)

    if (err4) throw err4
    console.log('✅ Can delete from bnpl_customers')

    console.log('\n✅ All tests passed!')
  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

testConnection()
```

Run:
```bash
npx ts-node test-bnpl.ts
```

---

## Step 7: Update Component Imports

In `pages/admin/components/BNPLVault.tsx`:

```typescript
// Add these imports
import {
  fetchBNPLCustomers,
  fetchSupabaseBNPLOrders,
  fetchCustomerById,
  updateBNPLCustomer,
  addPaymentToDatabase,
  fetchDocumentsByCustomer,
  fetchTransactionsByCustomer,
  fetchCustomerActions,
  createCustomerAction,
  logSystemEventInDB,
  uploadDocument,
  updateDocumentStatus,
  getFullCustomerProfile
} from '../services/bnplService'

// Remove (optional - can keep for fallback):
// import { fetchBNPLOrdersFromSheet } from '../services/googleSheetsService'
// import { addPaymentToSheet, updateCustomerDataInSheet } from '../services/googleSheetsService'
```

---

## Step 8: Verify Indexes (Performance)

Check that all indexes were created:

```sql
-- Run in Supabase SQL Editor to verify
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename LIKE 'bnpl_%'
ORDER BY tablename, indexname;
```

Should return 16 indexes:
- bnpl_orders: 3 indexes
- bnpl_transactions: 4 indexes
- bnpl_documents: 3 indexes
- bnpl_customer_actions: 2 indexes
- bnpl_system_events: 4 indexes

---

## Step 9: Configure RLS Policies (Optional Auth)

If you want role-based access:

```sql
-- Example: Sales reps can only see their own customers

ALTER TABLE bnpl_customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can see their own customers"
  ON bnpl_customers
  FOR SELECT
  USING (
    auth.jwt() ->> 'role' = 'admin' OR 
    sales_rep_id = auth.uid()
  );

CREATE POLICY "Admins can update any customer"
  ON bnpl_customers
  FOR UPDATE
  USING (auth.jwt() ->> 'role' = 'admin');

-- Similar policies for other tables...
```

---

## Step 10: Sample Data (Optional)

To test with sample data:

```typescript
import {
  createBNPLCustomer,
  createBNPLOrderInDB,
  addPaymentToDatabase
} from './pages/admin/services/bnplService'

async function createSampleData() {
  try {
    // Create sample customer
    const customer = await createBNPLCustomer({
      name: 'أحمد محمد',
      phone: '0501234567',
      email: 'ahmed@example.com',
      sales_rep_name: 'علي',
      credit_limit: 50000
    })
    console.log('Created customer:', customer.id)

    // Create sample order
    const order = await createBNPLOrderInDB({
      customer_id: customer.id,
      customer_name: customer.name,
      sales_rep_name: 'علي',
      total_amount: 10000,
      start_date: new Date().toISOString().split('T')[0],
      due_date: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
      notes: 'طلب اختبار'
    })
    console.log('Created order:', order.id)

    // Record sample payment
    const payment = await addPaymentToDatabase({
      order_id: order.id,
      customer_id: customer.id,
      amount: 2000,
      transaction_date: new Date().toISOString().split('T')[0],
      reference_number: 'CHK-001',
      status: 'PAID'
    })
    console.log('Recorded payment:', payment.id)

    console.log('✅ Sample data created!')
  } catch (error) {
    console.error('Error:', error)
  }
}

createSampleData()
```

---

## Verification Checklist

- [ ] Supabase project linked in `.env.local`
- [ ] Schema migration executed successfully
- [ ] All 7 tables created and visible in dashboard
- [ ] RLS policies enabled on all tables
- [ ] 16 indexes created for performance
- [ ] Test queries pass (read, insert, update, delete)
- [ ] BNPLVault component imports updated
- [ ] bnplService.ts functions accessible
- [ ] (Optional) Document storage bucket created
- [ ] (Optional) Sample data inserted for testing

---

## Common Issues & Solutions

### Issue: "FATAL: password authentication failed"
**Cause**: Wrong credentials in `.env.local`
**Solution**: Copy correct URL and key from Supabase Dashboard → API Settings

### Issue: "Relation 'bnpl_orders' does not exist"
**Cause**: Migration not executed
**Solution**: Run SQL migration again in Supabase SQL Editor

### Issue: "User does not have permission"
**Cause**: RLS policy blocking access
**Solution**: Check user is authenticated, adjust RLS policies

### Issue: "Indexes don't exist"
**Cause**: Migration executed but indexes not created
**Solution**: Run this to create missing indexes:
```sql
CREATE INDEX idx_bnpl_orders_customer_id ON bnpl_orders(customer_id);
CREATE INDEX idx_bnpl_orders_branch_id ON bnpl_orders(branch_id);
-- ... run all missing index creation statements
```

### Issue: Functions not found (TypeScript error)
**Cause**: bnplService functions not exported
**Solution**: Check each function has `export` keyword at start

---

## Environment Variables Required

```
# .env.local or .env

# Supabase
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=eyJ...

# Optional: For document uploads
REACT_APP_SUPABASE_STORAGE_BUCKET=bnpl-documents

# Optional: Service role for server operations
SUPABASE_SERVICE_ROLE_KEY=eyJ... (Backend only)
```

---

## Next Steps

Once setup is complete:

1. Update `BNPLVault.tsx` to use new API functions (see BNPL_INTEGRATION_GUIDE.md)
2. Test all functionality locally
3. Deploy to staging environment
4. Run full integration tests
5. Deploy to production

---

## Monitoring & Maintenance

### Monitor Performance
```sql
-- Check query performance
SELECT query, mean_exec_time, max_exec_time 
FROM pg_stat_statements 
WHERE query LIKE '%bnpl%'
ORDER BY mean_exec_time DESC;
```

### Monitor Storage
```sql
-- Check table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE tablename LIKE 'bnpl_%'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Monitor Logs
- Supabase Dashboard → Logs → Database
- Filter by table name `bnpl_*`
- Monitor for errors and slow queries

---

## Backup & Recovery

### Manual Backup
```bash
# Export data
supabase db pull --local

# Creates: supabase/migrations/ folder with schema
```

### Automated Backups
- Supabase automatically backs up daily
- Enterprise plan: hourly backups
- Access in Supabase Dashboard → Database → Backups

### Recovery
If needed:
1. Supabase Dashboard → Database → Backups
2. Click "Restore"
3. Select backup point
4. Confirm restoration

---

## Support & Resources

- **Supabase Docs**: https://supabase.com/docs
- **PostSQL Docs**: https://www.postgresql.org/docs/
- **Project Docs**: See docs/ folder
- **Contact**: Refer to project README

#!/usr/bin/env node

/**
 * ⚠️ ADMIN-ONLY SCRIPT - SERVICE ROLE KEY REQUIRED ⚠️
 * Imports BNPL transaction data and relates it to customers
 * Usage: node scripts/import-bnpl-transactions.mjs
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env.local manually
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) {
    process.env[key.trim()] = value.trim();
  }
});

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing required environment variables:');
  console.error('  - VITE_SUPABASE_URL');
  console.error('  - SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false }
});

// Transaction data from the provided tables
const transactionData = [
  // First table set
  {
    date: '2026-10-02',
    number: 'استلام مبلغ نقدي',
    label: 'Cash Receipt',
    debit: null,
    credit: 10000.00,
    dueDate: '2026-10-02',
    balance: 27870
  },
  {
    date: '2026-09-02',
    number: 'فاتورة لم تثبت بعد',
    label: 'Invoice Not Posted',
    debit: 4830,
    credit: null,
    dueDate: '2026-09-03',
    balance: 37870
  },
  {
    date: '2026-09-02',
    number: 'فاتورة لم تثبت بعد',
    label: 'Invoice Not Posted',
    debit: 6440,
    credit: null,
    dueDate: '2026-09-03',
    balance: 33040
  },
  {
    date: '2026-01-23',
    number: 'PBNK1/2026/00045',
    label: 'Customer Payment 5,000.00 SR',
    debit: null,
    credit: 5000.00,
    dueDate: '2026-01-23',
    balance: 26600
  },
  {
    date: '2026-01-26',
    number: 'INV-2026-0039',
    label: 'S00648 - NV-2026-0035',
    debit: 20678.15,
    credit: 0.00,
    dueDate: '2026-02-26',
    balance: 20678.15
  },
  {
    date: '2026-01-19',
    number: 'PBNK1/2026/00044',
    label: 'Arab National Bank: INV/2025/00212',
    debit: null,
    credit: 9000.00,
    dueDate: '2026-02-19',
    balance: -9000.00
  },
  {
    date: '2026-01-15',
    number: 'NV-2026-0017',
    label: 'S00646 - INV/2026/00033',
    debit: 6488.65,
    credit: 0.00,
    dueDate: '2026-02-15',
    balance: 6488.65
  },
  {
    date: '2025-12-30',
    number: 'PBNK1/2025/00336',
    label: 'Customer Payment 5,000.00 SR',
    debit: null,
    credit: 5000.00,
    dueDate: '2025-12-30',
    balance: -5000.00
  },
  {
    date: '2025-12-08',
    number: 'PBNK1/2025/00288',
    label: 'Customer Payment 2,600.00 SR',
    debit: null,
    credit: 2600.00,
    dueDate: '2026-01-08',
    balance: -2600.00
  },
  {
    date: '2025-11-09',
    number: 'PBNK1/2025/00268',
    label: 'Customer Payment 5,000.00 SR',
    debit: null,
    credit: 5000.00,
    dueDate: '2025-11-09',
    balance: -5000.00
  },
  {
    date: '2025-10-26',
    number: 'INV/2025/00212',
    label: 'INV/2025/00212',
    debit: 2949.75,
    credit: 0.00,
    dueDate: '2025-11-25',
    balance: 2949.75
  },
  {
    date: '2025-10-25',
    number: 'INV/2025/00213',
    label: 'INV/2025/00213',
    debit: 18114.28,
    credit: 0.00,
    dueDate: '2025-11-24',
    balance: 18114.28
  },
  // Second table set (duplicate entries to merge, starting from later date)
  {
    date: '2025-12-25',
    number: 'INV/2025/00280',
    label: 'INV/2025/00280',
    debit: 5698.83,
    credit: 0.00,
    dueDate: '2026-01-25',
    balance: 5699
  },
  {
    date: '2025-12-25',
    number: 'INV/2025/00279',
    label: 'INV/2025/00279',
    debit: 9420.20,
    credit: 0.00,
    dueDate: '2026-01-25',
    balance: 9420
  },
  {
    date: '2025-11-06',
    number: 'PBNK1/2025/00260',
    label: 'Customer Payment 10,171.00 SR',
    debit: null,
    credit: 10171.00,
    dueDate: '2025-11-06',
    balance: -10171
  },
  {
    date: '2025-10-04',
    number: 'INV/2025/00195',
    label: 'INV/2025/00195',
    debit: 4943.85,
    credit: 0.00,
    dueDate: '2025-10-03',
    balance: 4943.85
  },
  {
    date: '2025-10-02',
    number: 'INV/2025/00193',
    label: 'INV/2025/00193',
    debit: 36372.20,
    credit: 0.00,
    dueDate: '2025-11-01',
    balance: 36372.20
  },
  {
    date: '2025-10-01',
    number: 'INV/2025/00192',
    label: 'INV/2025/00192',
    debit: 5638.45,
    credit: 0.00,
    dueDate: '2025-10-31',
    balance: 5638.45
  },
  {
    date: '2025-09-24',
    number: 'INV/2025/00185',
    label: 'INV/2025/00185',
    debit: 10134.40,
    credit: 0.00,
    dueDate: '2025-10-24',
    balance: 10134.40
  },
  {
    date: '2025-09-24',
    number: 'INV/2025/00182',
    label: 'INV/2025/00182',
    debit: 3604.10,
    credit: 0.00,
    dueDate: '2025-10-24',
    balance: 3604.10
  },
  // Third table set
  {
    date: '2025-12-25',
    number: 'INV/2025/00283',
    label: 'INV/2025/00283',
    debit: 6375.03,
    credit: 0.00,
    dueDate: '2026-01-25',
    balance: 6375
  }
];

// Customer to relate transactions to
const CUSTOMER_DATA = {
  id: '5dac3e91-d8fa-4c26-9cc6-3563a7d97eef',
  name: 'مؤسسة مشروب صولا للتجارة',
  phone: '0551256543',
  email: 'sola.restaurant@dhyafatech.com',
  creditLimit: 50000.00,
  nextPaymentDue: 'من 15 الشهر'
};

/**
 * Process and insert transaction data
 */
async function importTransactions() {
  console.log('\n📊 BNPL Transaction Import Tool');
  console.log('================================\n');

  try {
    // Step 1: Verify customer exists
    console.log(`1️⃣  Verifying customer: "${CUSTOMER_DATA.name}"`);
    const { data: existingCustomer, error: customerError } = await supabase
      .from('bnpl_customers')
      .select('id, name, current_balance, total_debt, total_credit')
      .eq('id', CUSTOMER_DATA.id)
      .single();

    if (customerError && customerError.code !== 'PGRST116') {
      throw new Error(`Customer fetch error: ${customerError.message}`);
    }

    if (!existingCustomer) {
      console.log('   ⚠️  Customer not found. Creating...');
      const { data: newCustomer, error: createError } = await supabase
        .from('bnpl_customers')
        .insert([{
          id: CUSTOMER_DATA.id,
          name: CUSTOMER_DATA.name,
          phone: CUSTOMER_DATA.phone,
          email: CUSTOMER_DATA.email,
          credit_limit: CUSTOMER_DATA.creditLimit,
          next_payment_due: CUSTOMER_DATA.nextPaymentDue,
          status: 'ACTIVE'
        }])
        .select()
        .single();

      if (createError) throw createError;
      console.log('   ✅ Customer created successfully');
    } else {
      console.log(`   ✅ Customer exists (Balance: ${existingCustomer.current_balance})`);
    }

    // Step 2: Create or find an order for these transactions
    console.log('\n2️⃣  Setting up BNPL Order...');
    
    // Calculate totals from transaction data
    const totalDebit = transactionData.reduce((sum, t) => sum + (t.debit || 0), 0);
    const totalCredit = transactionData.reduce((sum, t) => sum + (t.credit || 0), 0);
    
    console.log(`   Total Debit: ${totalDebit.toFixed(2)} SR`);
    console.log(`   Total Credit: ${totalCredit.toFixed(2)} SR`);
    console.log(`   Net Debt: ${(totalDebit - totalCredit).toFixed(2)} SR`);

    // Check if order exists
    const { data: existingOrders } = await supabase
      .from('bnpl_orders')
      .select('id, order_number, total_amount, paid_amount')
      .eq('customer_id', CUSTOMER_DATA.id)
      .order('created_at', { ascending: false })
      .limit(5);

    let orderId = null;
    if (existingOrders && existingOrders.length > 0) {
      const latestOrder = existingOrders[0];
      orderId = latestOrder.id;
      console.log(`   ✅ Using existing order: ${latestOrder.order_number}`);
      console.log(`      Amount: ${latestOrder.total_amount} | Paid: ${latestOrder.paid_amount}`);
    } else {
      console.log('   ⚠️  No existing order found. Creating new order...');
      const orderNumber = `BNPL-${CUSTOMER_DATA.name.substring(0, 5)}-${Date.now()}`;
      
      const { data: newOrder, error: orderError } = await supabase
        .from('bnpl_orders')
        .insert([{
          customer_id: CUSTOMER_DATA.id,
          customer_name: CUSTOMER_DATA.name,
          order_number: orderNumber,
          total_amount: totalDebit,
          paid_amount: totalCredit,
          remaining_amount: totalDebit - totalCredit,
          status: 'ACTIVE',
          start_date: new Date(transactionData[transactionData.length - 1].date).toISOString().split('T')[0],
          due_date: new Date(transactionData[0].dueDate).toISOString().split('T')[0],
          notes: `Imported transactions: ${transactionData.length} entries`
        }])
        .select()
        .single();

      if (orderError) throw orderError;
      orderId = newOrder.id;
      console.log(`   ✅ Order created: ${orderNumber}`);
    }

    // Step 3: Insert transactions
    console.log('\n3️⃣  Inserting transactions...');
    
    const transactionsToInsert = transactionData.map((t, idx) => ({
      order_id: orderId,
      customer_id: CUSTOMER_DATA.id,
      amount: Math.abs(t.debit || t.credit || 0),
      transaction_date: t.date,
      reference_number: t.number,
      status: t.credit ? 'PAID' : 'PENDING',
      notes: `${t.label} | Balance: ${t.balance}`
    }));

    // Insert in batches to avoid rate limiting
    const batchSize = 20;
    let insertedCount = 0;

    for (let i = 0; i < transactionsToInsert.length; i += batchSize) {
      const batch = transactionsToInsert.slice(i, i + batchSize);
      const { data: inserted, error: insertError } = await supabase
        .from('bnpl_transactions')
        .insert(batch)
        .select();

      if (insertError) {
        console.error(`   ❌ Batch insert error: ${insertError.message}`);
        continue;
      }
      insertedCount += inserted.length;
      console.log(`   ✅ Inserted batch ${Math.floor(i / batchSize) + 1}: ${inserted.length} transactions`);
    }

    console.log(`   📈 Total inserted: ${insertedCount}/${transactionsToInsert.length}`);

    // Step 4: Update customer balance
    console.log('\n4️⃣  Updating customer balance...');
    const netDebt = totalDebit - totalCredit;
    
    const { data: updatedCustomer, error: updateError } = await supabase
      .from('bnpl_customers')
      .update({
        total_debt: totalDebit,
        total_credit: totalCredit,
        current_balance: netDebt,
        updated_at: new Date().toISOString()
      })
      .eq('id', CUSTOMER_DATA.id)
      .select()
      .single();

    if (updateError) throw updateError;
    console.log(`   ✅ Customer balance updated:`);
    console.log(`      Current Balance: ${updatedCustomer.current_balance} SR`);
    console.log(`      Total Debt: ${updatedCustomer.total_debt} SR`);
    console.log(`      Total Credit: ${updatedCustomer.total_credit} SR`);

    // Step 5: Verify inserted data
    console.log('\n5️⃣  Verifying imported data...');
    const { data: verifyTx, error: verifyError } = await supabase
      .from('bnpl_transactions')
      .select('id, amount, transaction_date, status')
      .eq('customer_id', CUSTOMER_DATA.id)
      .order('transaction_date', { ascending: false })
      .limit(5);

    if (verifyError) throw verifyError;
    console.log(`   ✅ Latest 5 transactions:`);
    verifyTx.forEach((tx, idx) => {
      console.log(`      ${idx + 1}. ${tx.transaction_date}: ${tx.amount} SR (${tx.status})`);
    });

    console.log('\n✨ Import completed successfully!\n');
    console.log('Summary:');
    console.log(`  • Customer: ${CUSTOMER_DATA.name}`);
    console.log(`  • Transactions: ${insertedCount} inserted`);
    console.log(`  • Total Amount: ${totalDebit} SR`);
    console.log(`  • Total Paid: ${totalCredit} SR`);
    console.log(`  • Outstanding: ${netDebt} SR\n`);

  } catch (error) {
    console.error('\n❌ Error during import:');
    console.error(error.message);
    process.exit(1);
  }
}

// Run the import
importTransactions().then(() => {
  console.log('🎉 All done!');
  process.exit(0);
}).catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

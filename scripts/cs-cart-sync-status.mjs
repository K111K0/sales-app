#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { db: { schema: 'public' } }
);

console.log('📋 CS-Cart Sync Status Report\n');
console.log('═'.repeat(60));

// 1. Count orders in main table
const { data: mainOrders, error: mainError } = await supabase
  .from('cscart_orders')
  .select('order_id, status, created_at', { count: 'exact' })
  .order('created_at', { ascending: false })
  .limit(50);

console.log(`\n📊 Main Table: public.cscart_orders`);
console.log(`   Total Orders: ${mainOrders?.length || 0}`);
if (mainOrders && mainOrders.length > 0) {
  console.log(`   Latest Order: ${mainOrders[0].order_id} (${mainOrders[0].status}) - ${mainOrders[0].created_at}`);
  console.log(`   Oldest in View: ${mainOrders[mainOrders.length - 1].order_id}`);
}

// 2. Check audit table
const { data: auditRecords, error: auditError } = await supabase
  .from('cscart_orders_audit')
  .select('*', { count: 'exact' })
  .order('changed_at', { ascending: false })
  .limit(10);

console.log(`\n📝 Audit Table: public.cscart_orders_audit`);
console.log(`   Total Audit Records: ${auditRecords?.length || 0}`);
if (auditRecords && auditRecords.length > 0) {
  auditRecords.forEach((record, idx) => {
    console.log(`   ${idx + 1}. [${record.op}] Order ${record.order_id} @ ${record.changed_at}`);
  });
}

// 3. Search for staging/intermediate tables
console.log(`\n🔍 Searching for Staging Tables...`);

const { data: allTables, error: tablesError } = await supabase
  .query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND (table_name LIKE '%cscart%' OR table_name LIKE '%import%' OR table_name LIKE '%staging%')
    ORDER BY table_name
  `);

if (allTables && allTables.length > 0) {
  console.log(`   Found ${allTables.length} related table(s):`);
  allTables.forEach(table => {
    console.log(`   • ${table.table_name}`);
  });
} else {
  console.log(`   No staging/import tables found`);
}

// 4. Summary
console.log('\n' + '═'.repeat(60));
console.log('📌 Summary:');
console.log(`   ✓ Main orders table: ${mainOrders?.length || 0} records`);
console.log(`   ✓ Audit records: ${auditRecords?.length || 0} records`);
console.log(`   ✓ Status: ${auditRecords && auditRecords.length > 0 ? '🟢 Triggers Working' : '🔴 No triggers fired'}`);
console.log(`\n💡 To sync CS-Cart orders, run:`);
console.log(`   node scripts/invoke-cs-cart-sync.mjs\n`);

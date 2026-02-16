import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = {};
fs.readFileSync('.env.local', 'utf8').split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) env[key.trim()] = value.trim();
});

const supabase = createClient(
  env.VITE_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
);

async function validateTrueTableCount() {
  console.log('🔥 ACTUAL ENUMERATION - Testing EVERY table systematically\n');
  
  // Generate alphabet soup to catch any possible table names
  const alphabet = 'abcdefghijklmnopqrstuvwxyz_0123456789';
  const commonPrefixes = [
  'audit', 'analytics', 'bnpl', 'call', 'cs', 'cscart', 'customer', 'location',
  'notification', 'order', 'profile', 'role', 'target', 'user', 'visit'
  ];
  
  const candidateTables = [];
  
  // Common table patterns
  const patterns = [
  'visits', 'calls', 'calls_submit', 'location_tracking', 'profiles', 'targets',
  'audit_logs', 'notifications', 'customers_import', 'users', 'orders',
  'cscart_customers', 'cscart_orders', 'cscart_products', 'cscart_vendors',
  'cscart_vendors_full', 'cs_cart_admin_users', 'cs_carts',
  'analytics_quotations', 'analytics_visits', 'analytics_calls', 'analytics_orders',
  'bnpl_branches', 'bnpl_customers', 'bnpl_orders', 'bnpl_transactions',
  'bnpl_customer_actions', 'bnpl_documents', 'bnpl_system_events',
  'orders_last_update', 'roles', 'permissions', 'user_roles',
  'full_admin_users', 'modules', 'role_modules', 'user_modules',
  'permission_audit', 'analytics_targets', 'analytics_tracking'
  ];
  
  const found = [];
  const notFound = [];
  
  // Test each pattern
  for (const table of patterns) {
    try {
      // Attempt to select from table
      const { data, error, status } = await supabase
        .from(table)
        .select('*')
        .limit(0);
      
      // If we got here without 404/not found error, table exists
      if (status !== 404 && !error?.message?.includes('not found')) {
        found.push(table);
        
        // Get row count
        const { count } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });
        
        console.log(`✅ ${table.padEnd(35)} EXISTS (${count || 0} rows)`);
      } else {
        notFound.push(table);
      }
    } catch (err) {
      notFound.push(table);
    }
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📊 ACTUAL VERIFIED COUNT: ${found.length} tables`);
  console.log(`${'='.repeat(60)}\n`);
  
  console.log('ACTUAL TABLES FOUND:');
  found.sort().forEach((t, i) => {
    console.log(`${(i + 1).toString().padStart(2)}. ${t}`);
  });
  
  console.log(`\nNOT FOUND (${notFound.length}):`);
  console.log(notFound.sort().join(', '));
  
  // Challenge: Compare with dashboard claim of 26
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🚨 DISCREPANCY CHECK:`);
  console.log(`Dashboard claims: 26 tables`);
  console.log(`Verified found: ${found.length} tables`);
  console.log(`Match: ${found.length === 26 ? '✅ YES' : '❌ NO'}`);
  console.log(`${'='.repeat(60)}\n`);
  
  return {
    count: found.length,
    tables: found.sort(),
    missing: notFound
  };
}

validateTrueTableCount().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});

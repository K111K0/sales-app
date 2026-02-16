import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Load env from .env.local
const env = {};
fs.readFileSync('.env.local', 'utf8').split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) env[key.trim()] = value.trim();
});

// Use SERVICE ROLE key to access full database
const supabase = createClient(
  env.VITE_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
);

async function getLiveTablesCount() {
  console.log('🔍 Querying LIVE Supabase database...\n');
  
  // Comprehensive list of all possible tables
  const testTables = [
  'visits', 'calls_submit', 'location_tracking', 'profiles', 'targets',
  'audit_logs', 'notifications', 'customers_import', 'users',
  'cscart_customers', 'cscart_orders', 'cscart_products', 'cscart_vendors_full',
  'cs_cart_admin_users', 'analytics_quotations', 'cs_carts',
  'bnpl_customers', 'bnpl_orders', 'bnpl_branches', 'bnpl_transactions',
  'bnpl_customer_actions', 'bnpl_documents', 'bnpl_system_events',
  'orders_last_update', 'analytics_visits', 'analytics_calls', 'analytics_orders',
  'analytics_targets', 'analytics_tracking', 'full_admin_users',
  'roles', 'user_roles', 'modules', 'role_modules', 'user_modules', 'permission_audit'
  ];

  const existing = [];
  const missing = [];

  for (const table of testTables) {
    try {
      const { error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      if (!error) {
        existing.push({ table, rows: count || 0 });
        console.log(`✅ ${table.padEnd(35)} ${(count || 0).toString().padStart(8)} rows`);
      } else {
        missing.push(table);
      }
    } catch (err) {
      missing.push(table);
    }
  }

  console.log(`\n${'='.repeat(50)}`);
  console.log(`📊 TOTAL LIVE TABLES: ${existing.length}`);
  console.log(`${'='.repeat(50)}\n`);

  console.log('All active tables:');
  existing.forEach((t, i) => {
    console.log(`${i + 1}. ${t.table} (${t.rows} rows)`);
  });

  if (missing.length > 0) {
    console.log(`\n⚠️  Missing: ${missing.join(', ')}`);
  }

  return {
    totalCount: existing.length,
    tables: existing.map(t => t.table),
    withRows: existing.filter(t => t.rows > 0),
    empty: existing.filter(t => t.rows === 0)
  };
}

getLiveTablesCount().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});

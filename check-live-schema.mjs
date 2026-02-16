import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Load env
const env = {};
fs.readFileSync('.env.local', 'utf8').split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) env[key.trim()] = value.trim();
});

const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function getLiveSchema() {
  console.log('📡 FETCHING LIVE SUPABASE SCHEMA\n');
  
  // Get all tables
  const { data: tables, error } = await supabase
    .from('information_schema.tables')
    .select('table_schema, table_name')
    .eq('table_schema', 'public')
    .order('table_name');
  
  if (error) {
    console.log('⚠️  Cannot query information_schema directly');
    console.log('Using validation service instead...\n');
  }
  
  // Alternative: try to query each table to see if it exists
  const likelyTables = [
  'visits', 'calls_submit', 'location_tracking', 'profiles', 'targets', 'audit_logs',
  'notifications', 'customers_import', 'users', 'orders_last_update',
  'cscart_customers', 'cscart_orders', 'cscart_products', 'cscart_vendors_full',
  'cs_cart_admin_users', 'analytics_visits', 'analytics_calls', 'analytics_orders',
  'analytics_quotations', 'analytics_targets', 'analytics_tracking',
  'full_admin_users', 'roles', 'user_roles', 'modules', 'role_modules', 'user_modules',
  'permission_audit', 'cs_carts'
  ];
  
  console.log('Checking which tables exist in Supabase...\n');
  
  const existingTables = [];
  const missingTables = [];
  
  for (const table of likelyTables) {
    const { error } = await supabase
      .from(table)
      .select('*')
      .limit(0);
    
    if (!error) {
      // Get row count
      const { count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      
      existingTables.push({ name: table, rows: count || 0 });
      console.log(`✅ ${table.padEnd(30)} ${count || 0} rows`);
    } else {
      missingTables.push(table);
      console.log(`❌ ${table.padEnd(30)} MISSING`);
    }
  }
  
  console.log('\n=== SUMMARY ===\n');
  console.log(`Existing tables: ${existingTables.length}`);
  console.log(`Missing tables:  ${missingTables.length}\n`);
  
  if (missingTables.length > 0) {
    console.log('Missing tables that are defined in schema.sql:');
    missingTables.forEach(t => console.log(`  ❌ ${t}`));
  }
  
  // Show tables with data
  console.log('\n=== TABLES WITH DATA ===\n');
  existingTables
    .filter(t => t.rows > 0)
    .sort((a, b) => b.rows - a.rows)
    .forEach(t => {
      console.log(`${t.name.padEnd(30)} ${t.rows.toString().padStart(6)} records`);
    });
  
  // Show empty tables
  console.log('\n=== EMPTY TABLES (0 records) ===\n');
  existingTables
    .filter(t => t.rows === 0)
    .forEach(t => console.log(`  ${t.name}`));
}

getLiveSchema().catch(console.error);

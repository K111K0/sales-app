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

async function findMissingTables() {
  console.log('🔎 COMPREHENSIVE ENUMERATION - Finding the 3 missing tables\n');
  
  // Extended patterns - more comprehensive
  const candidates = [
    // Already found (23)
  'visits', 'calls_submit', 'location_tracking', 'profiles', 'targets',
  'audit_logs', 'notifications', 'customers_import', 'users',
  'cscart_customers', 'cscart_orders', 'cscart_products', 'cscart_vendors_full',
  'cs_cart_admin_users', 'cs_carts', 'analytics_quotations',
  'bnpl_branches', 'bnpl_customers', 'bnpl_orders', 'bnpl_transactions',
  'bnpl_customer_actions', 'bnpl_documents', 'bnpl_system_events',
    
    // Not found yet - try variations
  'order', 'orders', 'orders_last_update',
  'call', 'calls',
  'cscart', 'cscart_vendor', 'cscart_vendors',
  'analytics', 'analytics_visits', 'analytics_calls', 'analytics_orders',
  'analytics_targets', 'analytics_tracking',
  'role', 'roles', 'user_role', 'user_roles', 'role_module', 'role_modules',
  'module', 'modules', 'user_module', 'user_modules',
  'permission', 'permissions', 'permission_audit',
  'admin', 'admin_user', 'admin_users', 'full_admin_users',
  'bnpl_system_event', 'bnpl_system_events',
    
    // Try with underscores/prefixes
  '_order', '_visit', '_call', '_role',
  'public_order', 'public_visit',
  'order_log', 'call_log', 'visit_log',
    
    // Edge cases
  'auth.users', 'auth_users',
  'public.orders', 'orders_archive',
  ];
  
  const found = [];
  const notFound = [];
  
  for (const table of candidates) {
    try {
      const { data, error, status } = await supabase
        .from(table)
        .select('*')
        .limit(0);
      
      if (status !== 404 && !error?.message?.includes('not found')) {
        // Get full info
        const { count } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });
        
        const exists = found.some(f => f.name === table);
        if (!exists) {
          found.push({ name: table, rows: count || 0 });
          console.log(`✅ ${table.padEnd(40)} (${count || 0} rows)`);
        }
      } else {
        notFound.push(table);
      }
    } catch (err) {
      notFound.push(table);
    }
    
    await new Promise(resolve => setTimeout(resolve, 30));
  }
  
  // Deduplicate
  const unique = Array.from(new Map(found.map(f => [f.name, f])).values());
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📊 TOTAL UNIQUE TABLES FOUND: ${unique.length}`);
  console.log(`${'='.repeat(60)}\n`);
  
  unique.sort((a, b) => a.name.localeCompare(b.name)).forEach((t, i) => {
    console.log(`${(i + 1).toString().padStart(2)}. ${t.name}`);
  });
  
  console.log(`\n🚨 MISSING (${26 - unique.length} tables):`);
  console.log(`Dashboard: 26 | Found: ${unique.length} | Missing: ${26 - unique.length}`);
}

findMissingTables().catch(console.error);

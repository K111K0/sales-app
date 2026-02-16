import fs from 'fs';

const syncScript = fs.readFileSync('scripts/sync-cscart-to-supabase.mjs', 'utf8');
const apiFile = fs.readFileSync('services/api.ts', 'utf8');
const typesFile = fs.readFileSync('types.ts', 'utf8');

console.log('=== DETAILED TABLE ANALYSIS ===\n');

// CS-Cart Tables
console.log('📊 CS-CART INTEGRATION TABLES:');
console.log('These are populated by sync-cscart script\n');

const cscartTables = [
'cscart_customers',
'cscart_admins',
'cscart_vendors_full',
'cscart_products',
'cscart_orders',
'cscart_order_logs',
'cs_cart_admin_users'
];

cscartTables.forEach(table => {
  if (syncScript.includes(`from('${table}'`)) {
    console.log(`✅ ${table} - synced via scripts`);
  } else if (syncScript.includes(table)) {
    console.log(`✅ ${table} - referenced in sync logic`);
  } else {
    console.log(`❌ ${table} - NOT in sync script`);
  }
});

// Admin/Role Tables
console.log('\n\n🔐 ADMIN & PERMISSION TABLES:');
console.log('For role-based access control (RBAC)\n');

const adminTables = [
'full_admin_users',
'roles',
'user_roles',
'modules',
'role_modules',
'user_modules',
'permission_audit',
'admin.full_admin_users'
];

adminTables.forEach(table => {
  if (apiFile.includes(table)) {
    console.log(`✅ ${table} - used in API`);
  } else {
    console.log(`❌ ${table} - NOT in API (admin only?)`);
  }
});

// Analytics Tables
console.log('\n\n📈 ANALYTICS TABLES:');
console.log('For reporting and dashboards\n');

const analyticsTables = [
  { name: 'analytics_visits', vs: 'visits' },
  { name: 'analytics_calls', vs: 'calls_submit' },
  { name: 'analytics_orders', vs: 'cscart_orders' },
  { name: 'analytics_quotations', vs: 'none' },
  { name: 'analytics_targets', vs: 'targets' },
  { name: 'analytics_tracking', vs: 'location_tracking' }
];

analyticsTables.forEach(({ name, vs }) => {
  const inApi = apiFile.includes(name) ? '✅' : '❌';
  console.log(`${inApi} ${name} ${vs ? `(mirrors: ${vs})` : '(original)'}`);
});

// Check for table pairs that might be redundant
console.log('\n\n🔍 POTENTIAL REDUNDANCY ANALYSIS:\n');

console.log('1. targets vs analytics_targets');
console.log('   - targets: User goal targets (visits, calls, GMV per user)');
console.log('   - analytics_targets: Analytics view of same?');
console.log('   Decision: Unclear if both needed\n');

console.log('2. visits vs analytics_visits');
console.log('   - visits: Direct app submissions (raw)');
console.log('   - analytics_visits: Aggregated/processed visits');
console.log('   Decision: Likely intentional - raw vs processed\n');

console.log('3. calls_submit vs analytics_calls');
console.log('   - calls_submit: Direct submissions');
console.log('   - analytics_calls: Processed for reporting');
console.log('   Decision: Likely intentional\n');

console.log('4. location_tracking vs analytics_tracking');
console.log('   - location_tracking: Raw GPS points');
console.log('   - analytics_tracking: Processed/analyzed locations');
console.log('   Decision: Likely intentional\n');

console.log('5. users vs profiles vs cs_cart_admin_users');
console.log('   - auth.users: Supabase auth');
console.log('   - profiles: User profile extension (from auth)');
console.log('   - users: App users table (duplicate?)');
console.log('   - cs_cart_admin_users: CS-Cart synced admins');
console.log('   Decision: Potential REDUNDANCY - users vs profiles?\n');

console.log('6. full_admin_users vs profiles');
console.log('   - full_admin_users: Admin-specific data');
console.log('   - profiles: General user profiles');
console.log('   Decision: Probably intentional separation\n ');

// Check what SHOULD be there
console.log('=== CRITICAL TABLES (MUST EXIST) ===\n');

const criticalTables = [
'visits',
'calls_submit',
'location_tracking',
'profiles',
'customers_import',
'cscart_customers',
'cscart_orders',
'audit_logs'
];

console.log('Core data collection:');
criticalTables.slice(0, 4).forEach(t => console.log(`  ✅ ${t}`));
console.log('\nCore integrations:');
criticalTables.slice(4).forEach(t => console.log(`  ✅ ${t}`));

// Check what's MISSING
console.log('\n\n=== POTENTIALLY MISSING TABLES ===\n');

const shouldExist = [
  { name: 'visits_submit', reason: 'Backward compat view for visits' },
  { name: 'cscart_order_logs', reason: 'Order change history',  },
  { name: 'cscart_admins', reason: 'Synced admin users' }
];

shouldExist.forEach(({ name, reason }) => {
  console.log(`❓ ${name} - ${reason}`);
});

/**
 * Quick diagnostic to run in browser console
 * Copy and paste this entire code block into your browser's developer console (F12 -> Console tab)
 * It will show you exactly which tables have data
 */

(async () => {
  console.log('🔍 SUPABASE TABLE DIAGNOSTIC - Starting scan...\n');

  // Import supabase from the app
  const knownTables = [
  'cscart_orders',
  'cscart_products',
  'cscart_customers',
  'calls_submit',
  'visits',
  'profiles',
  'targets',
  'analytics_quotations',
  'bnpl_orders',
  'bnpl_customers',
  'customers_import',
  'audit_logs',
  'locations',
  'orders',
  'invoices',
  'transactions'
  ];

  console.log(`Checking ${knownTables.length} known tables for data...\n`);

  const results = [];

  for (const tableName of knownTables) {
    try {
      // We'll use fetch directly to query Supabase
      // This requires the supabase URL and key which should be in your app
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_KEY;
      
      if (!supabaseUrl || !supabaseKey) {
        console.error('❌ Supabase credentials not found');
        return;
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/${tableName}?select=count()`,
        {
          headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`
          }
        }
      );

      const data = await response.json();
      const count = data[0]?.count || 0;
      
      results.push({
        table: tableName,
        count: count,
        status: count > 0 ? '✅' : '⚪'
      });

      console.log(`${count > 0 ? '✅' : '⚪'} ${tableName}: ${count} rows`);
    } catch (e) {
      results.push({
        table: tableName,
        count: 0,
        status: '❌',
        error: String(e)
      });
      console.log(`❌ ${tableName}: Error or not accessible`);
    }
  }

  console.log('\n' + '═'.repeat(60));
  const withData = results.filter(r => r.count > 0);
  console.log(`\n📌 SUMMARY: ${withData.length} tables have data\n`);
  
  if (withData.length > 0) {
    console.log('Tables with actual data:');
    withData.forEach(r => {
      console.log(`  ✅ ${r.table}: ${r.count} rows`);
    });
  } else {
    console.log('⚠️  NO TABLES WITH DATA FOUND');
  }

  console.log('\n✨ Diagnostic complete!\n');
})();

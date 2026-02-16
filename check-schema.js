import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Load env
const env = {};
fs.readFileSync('.env.local', 'utf8').split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) env[key.trim()] = value.trim();
});

const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function checkSchema() {
  console.log('=== CHECKING LIVE SUPABASE SCHEMA ===\n');
  
  // Get all tables
  const { data: tables } = await supabase.rpc('get_tables');
  
  if (!tables) {
    // Fallback: Query directly
    const { data: cols } = await supabase.from('visits').select('*').limit(0);
    console.log('✓ Can connect to Supabase\n');
  }
  
  // Check RLS on tables
  console.log('=== RLS POLICIES ===\n');
  console.log('Checking policies for tables...');
  const checkTables = ['visits', 'calls_submit', 'location_tracking', 'profiles', 'audit_logs', 'notifications'];
  
  for (const table of checkTables) {
    // Try to query as anonymous to check RLS
    try {
      const anonClient = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_KEY);
      const { data, error } = await anonClient.from(table).select('*').limit(1);
      
      if (error && error.message.includes('policy')) {
        console.log(`✅ ${table} - HAS RLS (access denied as expected)`);
      } else if (error) {
        console.log(`⚠️  ${table} - ERROR: ${error.message}`);
      } else {
        console.log(`❌ ${table} - NO RLS (accessible without auth)`);
      }
    } catch (e) {
      console.log(`⚠️  ${table} - Exception: ${e.message}`);
    }
  }
  
  // Check Edge Functions
  console.log('\n=== EDGE FUNCTIONS ===\n');
  const res = await fetch(`${env.VITE_SUPABASE_URL}/functions/v1`, {
    headers: { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` }
  }).catch(() => null);
  
  if (res) {
    console.log(`✓ Can reach function endpoint`);
  } else {
    console.log(`⚠️  Cannot reach function endpoint`);
  }
}

checkSchema().catch(console.error);

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Load env from .env.local
const env = {};
fs.readFileSync('.env.local', 'utf8').split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) env[key.trim()] = value.trim();
});

// Use SERVICE ROLE key
const supabase = createClient(
  env.VITE_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
);

async function getLiveTableCount() {
  console.log('🔍 Querying actual table metadata from Supabase...\n');
  
  try {
    // Query using RPC or information_schema to get ACTUAL tables
    const { data, error } = await supabase
      .rpc('get_table_list', { schema: 'public' });
    
    if (!error && data) {
      console.log(`📊 Tables in public schema: ${data.length}\n`);
      data.forEach((t, i) => {
        console.log(`${i + 1}. ${t.table_name || t}`);
      });
      return data.length;
    }
  } catch (err) {
    console.log('RPC method not available');
  }

  // Fallback: use SQL query directly via Supabase
  try {
    const { data, error } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public');
    
    if (!error && data) {
      console.log(`📊 Tables found via information_schema: ${data.length}\n`);
      const sorted = data.map(t => t.table_name).sort();
      sorted.forEach((t, i) => {
        console.log(`${i + 1}. ${t}`);
      });
      return data.length;
    }
  } catch (err) {
    console.log('information_schema query failed');
  }

  console.log('❌ Could not query table metadata. Check SERVICE_ROLE_KEY permissions.');
}

getLiveTableCount().catch(console.error);

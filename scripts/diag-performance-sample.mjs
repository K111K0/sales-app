import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const envFile = '.env.local';
const env = {};
if (fs.existsSync(envFile)) {
  const content = fs.readFileSync(envFile, 'utf-8');
  content.split('\n').forEach(line => {
    if (!line || line.startsWith('#')) return;
    const idx = line.indexOf('=');
    if (idx === -1) return;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key) env[key] = value;
  });
}

const SUPABASE_URL = env.VITE_SUPABASE_URL;
const SUPABASE_KEY = env.VITE_SUPABASE_KEY || env.VITE_SUPABASE_ANON_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const samples = [
  { name: 'profiles', select: 'id,email,full_name' },
  { name: 'targets', select: 'email,Name,target_calls,target_visits,target_gmv,target_reachability,target_quotations' },
  { name: 'cs_cart_admin_users', select: 'cs_cart_user_id,email,first_name,last_name,id' },
  { name: 'users', select: 'user_id,User,Name,cs_cart_user_id' },
  { name: 'calls_submit', select: 'id,created_at,user_id,call_status,next_action,customer_id,customer_name,call_notes' },
  { name: 'visits', select: 'id,created_at,timestamp,user_id,customer_id,customer_name,decision_maker_status,interest_level,next_action,notes,lat,lng' },
  { name: 'cscart_orders', select: 'order_id,timestamp,created_at,status,status_name,total,email,firstname,lastname,issuer_email,issuer_id,issuer_name,cs_cart_user_id,user_id,company' },
  { name: 'analytics_quotations', select: 'id,timestamp,created_at,user_email,created_by,customer_name,amount,status,action' }
];

for (const sample of samples) {
  const { data, error } = await supabase
    .from(sample.name)
    .select(sample.select)
    .limit(3);

  console.log(`\n=== ${sample.name} ===`);
  if (error) {
    console.log('ERROR:', error.message);
    continue;
  }
  if (!data || data.length === 0) {
    console.log('No rows');
    continue;
  }
  console.log('columns:', Object.keys(data[0] || {}).join(', '));
  console.log('rowCount:', data.length);
  console.log('sampleRow:', data[0]);
}

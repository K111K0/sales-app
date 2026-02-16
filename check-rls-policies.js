#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = {};
if (fs.existsSync('.env.local')) {
    const content = fs.readFileSync('.env.local', 'utf-8');
    content.split('\n').forEach(line => {
        if (line && !line.startsWith('#')) {
            const parts = line.split('=');
            if (parts.length === 2) {
                env[parts[0].trim()] = parts[1].trim();
            }
        }
    });
}

const SUPABASE_URL = env.VITE_SUPABASE_URL;
const SUPABASE_KEY = env.VITE_SUPABASE_KEY;
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error('[ERROR] Missing Supabase credentials');
    process.exit(1);
}

console.log('CHECKING RLS AND TABLE ACCESS');
console.log('================================================\n');

const supabaseAnon = createClient(SUPABASE_URL, SUPABASE_KEY);
const supabaseService = SERVICE_ROLE_KEY ? createClient(SUPABASE_URL, SERVICE_ROLE_KEY) : null;

const TABLES = [
  'cscart_orders',
  'cscart_products',
  'calls_submit',
  'visits',
  'profiles',
  'customers_import',
  'targets',
  'analytics_quotations',
  'audit_logs',
  'notifications',
  'location_tracking',
  'idle_order_comments',
  'cscart_vendors_full',
  'cs_cart_admin_users'
];

async function checkTableAccess() {
    console.log('=== ANON KEY ACCESS (what app uses) ===\n');
    
    for (const table of TABLES) {
        try {
            const result = await supabaseAnon
                .from(table)
                .select('*', { count: 'exact', head: true });
            
            if (result.error) {
                console.log(`[${table}] ERROR: ${result.error.message}`);
            } else {
                const count = result.count || 0;
                console.log(`[${table}] OK - ${count} rows`);
            }
        } catch (err) {
            console.log(`[${table}] Exception: ${err.message}`);
        }
    }
    
    if (supabaseService) {
        console.log('\n=== SERVICE ROLE ACCESS (full permissions) ===\n');
        
        for (const table of TABLES) {
            try {
                const result = await supabaseService
                    .from(table)
                    .select('*', { count: 'exact', head: true });
                
                if (result.error) {
                    console.log(`[${table}] ERROR: ${result.error.message}`);
                } else {
                    const count = result.count || 0;
                    console.log(`[${table}] OK - ${count} rows`);
                }
            } catch (err) {
                console.log(`[${table}] Exception: ${err.message}`);
            }
        }
    }
    
    console.log('\nDone.');
}

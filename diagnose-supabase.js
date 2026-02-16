#!/usr/bin/env node

// Simple Node.js diagnostic for Supabase tables
import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

// Load .env.local
const envFile = '.env.local';
const env = {};

if (fs.existsSync(envFile)) {
    const content = fs.readFileSync(envFile, 'utf-8');
    content.split('\n').forEach(line => {
        if (line && !line.startsWith('#')) {
            const [key, ...valueParts] = line.split('=');
            if (key && valueParts.length > 0) {
                env[key.trim()] = valueParts.join('=').trim();
            }
        }
    });
    console.log('[OK] Loaded .env.local\n');
}

const SUPABASE_URL = env.VITE_SUPABASE_URL;
const SUPABASE_KEY = env.VITE_SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error('[ERROR] Supabase credentials not found');
    console.error('Please set VITE_SUPABASE_URL and VITE_SUPABASE_KEY in .env.local');
    process.exit(1);
}

console.log(`Using Supabase URL: ${SUPABASE_URL}\n`);

// Create Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Tables to check
const TABLES = [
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

console.log(`Checking ${TABLES.length} tables for data...\n`);

let totalRows = 0;
let tablesWithData = 0;
const results = [];

async function checkTables() {
    for (const table of TABLES) {
        try {
            const { count, error } = await supabase
                .from(table)
                .select('*', { count: 'exact', head: true });
            
            if (error) {
                console.log(`[SKIP] ${table} - ${error.message}`);
                results.push({ table, count: 0, status: 'ERROR' });
            } else {
                const rowCount = count || 0;
                if (rowCount === 0) {
                    console.log(`[EMPTY] ${table} - 0 rows`);
                } else {
                    console.log(`[DATA] ${table} - ${rowCount} rows`);
                    totalRows += rowCount;
                    tablesWithData++;
                }
                results.push({ table, count: rowCount, status: 'OK' });
            }
        } catch (err) {
            console.log(`[ERROR] ${table} - ${err.message}`);
            results.push({ table, count: 0, status: 'EXCEPTION' });
        }
    }
    
    console.log('\n================================================');
    console.log('SUMMARY:');
    console.log(`  Tables with data: ${tablesWithData}`);
    console.log(`  Total rows found: ${totalRows}`);
    console.log('');
    
    if (tablesWithData === 0) {
        console.log('[WARNING] No tables with data found!');
        console.log('You may need to run the CS-Cart sync or populate tables manually.');
    } else {
        console.log('[OK] Data found! Tables with data:');
        results
            .filter(r => r.count > 0)
            .forEach(r => {
                console.log(`  [OK] ${r.table}: ${r.count} rows`);
            });
    }
    console.log('');
}

checkTables().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});

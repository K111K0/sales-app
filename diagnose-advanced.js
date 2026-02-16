#!/usr/bin/env node

/**
 * Advanced diagnostic: Test data access with AUTHENTICATED vs ANON client
 * The app uses ANON key too, but needs proper RLS policies
 */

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
const ANON_KEY = env.VITE_SUPABASE_KEY;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY) {
    console.error('[ERROR] Missing Supabase credentials');
    process.exit(1);
}

console.log('SUPABASE ADVANCED DIAGNOSTIC');
console.log('====================================================\n');

const supabaseAnon = createClient(SUPABASE_URL, ANON_KEY);
const supabaseService = SERVICE_KEY ? createClient(SUPABASE_URL, SERVICE_KEY) : null;

const TABLES = ['cscart_orders', 'cscart_products', 'calls_submit', 'visits', 'profiles'];

async function testAccess() {
    console.log('1. Testing with ANON key (published key):');
    console.log('----------------------------------------\n');
    
    for (const table of TABLES) {
        console.log(`Querying: ${table}`);
        try {
            // Exact same query pattern as the app
            const { data, count, error } = await supabaseAnon
                .from(table)
                .select('*', { count: 'exact', head: true });
            
            if (error) {
                console.log(`  Error: ${error.message}`);
                console.log(`  Code: ${error.code}`);
            } else {
                console.log(`  Success: ${count} rows found`);
                if (data && data.length > 0) {
                    console.log(`  Sample: ${JSON.stringify(data[0]).substring(0, 100)}...`);
                }
            }
        } catch (e) {
            console.log(`  Exception: ${e.message}`);
        }
        console.log('');
    }
    
    if (supabaseService) {
        console.log('\n2. Testing with SERVICE key (full admin access):');
        console.log('----------------------------------------\n');
        
        for (const table of TABLES) {
            console.log(`Querying: ${table}`);
            try {
                const { data, count, error } = await supabaseService
                    .from(table)
                    .select('*', { count: 'exact', head: true });
                
                if (error) {
                    console.log(`  Error: ${error.message}`);
                } else {
                    console.log(`  Success: ${count} rows found`);
                    if (data && data.length > 0) {
                        console.log(`  Sample: ${JSON.stringify(data[0]).substring(0, 100)}...`);
                    }
                }
            } catch (e) {
                console.log(`  Exception: ${e.message}`);
            }
            console.log('');
        }
    }
    
    console.log('\n3. INTERPRETATION:');
    console.log('----------------------------------------');
    console.log('If ANON = 0 rows but SERVICE = many rows:');
    console.log('  => RLS policies are too restrictive');
    console.log('  => Policies should allow public reads OR');
    console.log('  => Auth context is not being passed to queries');
    console.log('');
    console.log('If BOTH = 0 rows:');
    console.log('  => Tables are truly empty OR');
    console.log('  => Connection is to wrong Supabase instance');
    console.log('');
    console.log('If both > 0:');
    console.log('  => Data exists and is accessible');
    console.log('  => Issue is in how the app filters/processes the data');
}

process.stdout.write('');
testAccess().catch(err => {
    console.error('FATAL:', err.message);
    process.exit(1);
}).finally(() => {
    process.exit(0);
});

#!/usr/bin/env node

/**
 * 🔍 DEBUG: Activity Data Structure Inspector
 * Shows the exact fields and values in the activities data
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env.local
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) {
    process.env[key.trim()] = value.trim();
  }
});

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false }
});

async function debugActivities() {
  console.log('\n🔍 ACTIVITY DATA STRUCTURE DEBUG\n');
  console.log('=' .repeat(80));

  try {
    // Fetch all activities
    const { data: activities, error } = await supabase
      .from('calls_submit')
      .select('*')
      .limit(10);

    if (error) throw error;
    if (!activities || activities.length === 0) {
      console.log('⚠️  No activities found in calls_submit table');
      process.exit(0);
    }

    console.log(`\n📊 Found ${activities.length} activities\n`);

    // Show first record
    console.log('📋 FIRST RECORD (Full Structure):');
    console.log(JSON.stringify(activities[0], null, 2));

    // Get all field names
    const allFields = new Set();
    activities.forEach(activity => {
      Object.keys(activity).forEach(field => allFields.add(field));
    });

    console.log('\n\n🏷️  ALL AVAILABLE FIELDS:');
    console.log('─'.repeat(80));
    Array.from(allFields).forEach((field, idx) => {
      console.log(`${idx + 1}. ${field}`);
    });

    // Analyze each field
    console.log('\n\n📈 FIELD ANALYSIS:');
    console.log('─'.repeat(80));

    allFields.forEach(field => {
      const values = new Set();
      const nonNullCount = activities.filter(a => a[field] != null).length;
      
      activities.forEach(activity => {
        if (activity[field] != null) {
          values.add(String(activity[field]).substring(0, 50));
        }
      });

      console.log(`\n${field}:`);
      console.log(`  Non-null count: ${nonNullCount}/${activities.length}`);
      console.log(`  Unique values: ${values.size}`);
      
      if (values.size <= 10) {
        console.log(`  Values:`);
        Array.from(values).forEach(v => {
          console.log(`    • ${v}`);
        });
      } else {
        console.log(`  Sample values:`);
        Array.from(values).slice(0, 5).forEach(v => {
          console.log(`    • ${v}`);
        });
        console.log(`    ... and ${values.size - 5} more`);
      }
    });

    // Analyze specific fields we care about
    console.log('\n\n🎯 KEY FIELDS FOR DASHBOARD METRICS:');
    console.log('─'.repeat(80));

    // Customer identifiers
    const customerEmails = new Set();
    const customerNames = new Set();
    const userIds = new Set();
    const userEmails = new Set();

    activities.forEach(a => {
      if (a.customer_email) customerEmails.add(a.customer_email);
      if (a.customer_name) customerNames.add(a.customer_name);
      if (a.user_id) userIds.add(a.user_id);
      if (a.email) userEmails.add(a.email);
    });

    console.log('\nCustomer/User Identifiers:');
    console.log(`  Unique customer_email: ${customerEmails.size}`);
    console.log(`  Unique customer_name: ${customerNames.size}`);
    console.log(`  Unique user_id: ${userIds.size}`);
    console.log(`  Unique email: ${userEmails.size}`);

    // Status values
    const statusValues = new Set();
    activities.forEach(a => {
      if (a.call_status) statusValues.add(a.call_status);
      if (a.status) statusValues.add(a.status);
    });

    console.log('\nStatus Values Found:');
    console.log(`  call_status values: ${Array.from(statusValues).join(', ')}`);

    // Amount/Revenue
    const amounts = activities
      .map(a => a.amount)
      .filter(a => a != null)
      .map(a => Number(a))
      .filter(a => !isNaN(a));

    console.log('\nAmount/Revenue:');
    console.log(`  Non-null amounts: ${amounts.length}`);
    if (amounts.length > 0) {
      console.log(`  Total: ${amounts.reduce((a, b) => a + b, 0)}`);
      console.log(`  Min: ${Math.min(...amounts)}`);
      console.log(`  Max: ${Math.max(...amounts)}`);
    }

    // Dates
    const dates = activities
      .filter(a => a.created_at)
      .map(a => new Date(a.created_at))
      .sort((a, b) => a.getTime() - b.getTime());

    console.log('\nDate Range:');
    if (dates.length > 0) {
      console.log(`  Earliest: ${dates[0].toISOString()}`);
      console.log(`  Latest: ${dates[dates.length - 1].toISOString()}`);
    }

    console.log('\n\n✅ DEBUG COMPLETE');
    console.log('=' .repeat(80));
    console.log('\n📝 Next Steps:');
    console.log('  1. Review the field names above');
    console.log('  2. Identify which fields contain:');
    console.log('     - Customer identifiers (for counting unique customers)');
    console.log('     - Status values (for counting pending orders)');
    console.log('     - Dates (for calculating growth rate)');
    console.log('  3. Tell me which fields to use in the dashboard calculation\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

debugActivities();

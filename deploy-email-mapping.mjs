#!/usr/bin/env node

/**
 * Direct Supabase REST API - Execute Email Normalization Setup
 * Uses fetch to send SQL directly to Supabase
 */

import fs from 'fs';
import path from 'path';

// Read environment variables from .env.local
function loadEnv() {
  const envFile = '.env.local';
  const env = {};
  
  if (fs.existsSync(envFile)) {
    const content = fs.readFileSync(envFile, 'utf-8');
    const lines = content.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        env[key.trim()] = valueParts.join('=').trim();
      }
    }
  }
  
  return env;
}

async function executeSQLViaSupabaseAPI(supabaseUrl, serviceKey, sqlQuery) {
  // Execute SQL via Supabase REST API
  try {
    // For Supabase, we can use the rpc method or direct database access
    // However, the REST API doesn't directly execute raw SQL
    // We need to use the PostgreSQL wire protocol or use Supabase's internal functions
    
    console.log('🔄 Attempting SQL execution via Supabase API...\n');
    
    // Try method 1: Use Supabase's pg_net or similar extension if available
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        sql: sqlQuery
      })
    });
    
    console.log(`Response Status: ${response.status}`);
    const result = await response.json();
    console.log('Response:', JSON.stringify(result, null, 2));
    
    return response.ok;
  } catch (error) {
    console.log(`ℹ️  API method not available: ${error.message}`);
    return false;
  }
}

async function deployViaDirectPostgres(supabaseUrl, serviceKey) {
  // Deploy using direct PostgreSQL connection string
  try {
    console.log('📡 Attempting direct PostgreSQL connection...\n');
    
    // Extract project ID
    const match = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/);
    if (!match) throw new Error('Invalid Supabase URL');
    
    const projectId = match[1];
    
    // Supabase PostgreSQL connection string
    const pgConnString = `postgresql://postgres:@${projectId}.db.supabase.co:5432/postgres?sslmode=require`;
    
    console.log(`Connection: postgresql://${projectId}.db.supabase.co:5432/postgres`);
    console.log('Note: Requires master password or direct DB access\n');
    
    return false;
  } catch (error) {
    console.log(`ℹ️  Direct connection: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('🚀 Email Normalization - Direct Supabase Deployment\n');
  console.log('═'.repeat(60) + '\n');
  
  const env = loadEnv();
  const supabaseUrl = env['VITE_SUPABASE_URL'];
  const serviceKey = env['SUPABASE_SERVICE_ROLE_KEY'];
  
  if (!supabaseUrl || !serviceKey) {
    console.error('❌ Missing Supabase credentials');
    console.error('Required: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local\n');
    process.exit(1);
  }
  
  console.log(`📍 Supabase URL: ${supabaseUrl}`);
  console.log(`🔑 Service Key: ${serviceKey.substring(0, 30)}...`);
  console.log('\n');
  
  // Read the deployment SQL
  const deploySQL = fs.readFileSync('DEPLOY_EMAIL_MAPPING.sql', 'utf-8');
  
  // Try different deployment methods
  let success = false;
  
  // Method 1: Try REST API
  success = await executeSQLViaSupabaseAPI(supabaseUrl, serviceKey, deploySQL);
  
  if (!success) {
    // Method 2: Try direct PostgreSQL
    success = await deployViaDirectPostgres(supabaseUrl, serviceKey);
  }
  
  if (!success) {
    console.log('⚠️  Automated deployment requires Supabase dashboard access\n');
    console.log('═'.repeat(60));
    console.log('\n✅ MANUAL DEPLOYMENT STEPS:\n');
    console.log('1️⃣  Go to: https://app.supabase.com/');
    console.log('2️⃣  Select your project: ' + supabaseUrl.match(/([^.]+)\.supabase/)[1]);
    console.log('3️⃣  Navigate to: SQL Editor (left sidebar)');
    console.log('4️⃣  Click: "+ New Query"');
    console.log('5️⃣  Copy contents of: DEPLOY_EMAIL_MAPPING.sql');
    console.log('6️⃣  Paste into SQL Editor');
    console.log('7️⃣  Click: "Run" button (⏯️ icon)\n');
    console.log('═'.repeat(60));
    
    console.log('\n✅ What gets created:');
    console.log('   • v_email_to_user_mapping VIEW');
    console.log('   • Shows all emails across system');
    console.log('   • Links to profiles, auth users, CS-Cart admins');
    console.log('   • Identifies orphaned emails\n');
    
    console.log('📦 After deployment:');
    console.log('   1. Import utils/userNormalization.ts');
    console.log('   2. Use resolveUserFromField() in dashboard');
    console.log('   3. Use batchResolveEmails() for bulk lookups');
    console.log('   4. Call getFullIdentity() for complete user info\n');
  } else {
    console.log('\n✅ EMAIL NORMALIZATION DEPLOYED TO SUPABASE!\n');
    console.log('📊 VIEW created: v_email_to_user_mapping');
    console.log('✅ Ready to use in dashboard queries\n');
  }
  
  console.log('📁 Files created:');
  console.log('   • DEPLOY_EMAIL_MAPPING.sql - Deployment SQL');
  console.log('   • EMAIL_NORMALIZATION_ANALYSIS.sql - Analysis queries');
  console.log('   • utils/userNormalization.ts - TypeScript utilities');
  console.log('   • USER_EMAIL_MAPPING_GUIDE.md - Implementation guide');
  console.log('   • EMAIL_NORMALIZATION_WORKAROUND.md - Strategy overview');
  console.log('   • QUICK_REFERENCE_EMAIL_MAPPING.md - Quick start\n');
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});

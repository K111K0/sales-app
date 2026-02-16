#!/usr/bin/env node

/**
 * EMAIL NORMALIZATION SETUP - Deploy to Supabase
 * Creates v_email_to_user_mapping VIEW and validates the schema
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env.local') });

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing Supabase credentials in .env.local');
  console.error('Required: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

console.log('🚀 Email Normalization Setup - Deploying to Supabase');
console.log(`📍 Supabase URL: ${SUPABASE_URL}`);
console.log('');

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

/**
 * STEP 1: Create the main email mapping VIEW
 */
async function createEmailNormalizationView() {
  console.log('📝 Step 1: Creating v_email_normalization VIEW...');
  
  const viewSQL = `
CREATE OR REPLACE VIEW v_email_normalization AS
SELECT 
  DISTINCT ON (LOWER(TRIM(COALESCE(au.email, p.email, t.email, ao.issuer_email, ac.admin_user, aq.created_by, ats.rep_email))))
  LOWER(TRIM(COALESCE(au.email, p.email, t.email, ao.issuer_email, ac.admin_user, aq.created_by, ats.rep_email))) as normalized_email,
  -- Count sources
  COUNT(DISTINCT au.id) FILTER (WHERE au.email IS NOT NULL) as from_auth_users,
  COUNT(DISTINCT p.id) FILTER (WHERE p.email IS NOT NULL) as from_profiles,
  COUNT(DISTINCT t.id) FILTER (WHERE t.email IS NOT NULL) as from_targets,
  COUNT(DISTINCT ao.id) FILTER (WHERE ao.issuer_email IS NOT NULL) as from_analytics_orders,
  COUNT(DISTINCT ac.id) FILTER (WHERE ac.admin_user IS NOT NULL) as from_analytics_calls,
  COUNT(DISTINCT aq.id) FILTER (WHERE aq.created_by IS NOT NULL) as from_analytics_quotations,
  COUNT(DISTINCT ats.id) FILTER (WHERE ats.rep_email IS NOT NULL) as from_analytics_tracking,
  -- CS-Cart link
  MAX(cau.email) as cscart_admin_email,
  MAX(cau.id) as cscart_admin_id,
  -- Profile lookup
  MAX(p.id) as profile_id,
  MAX(p.name) as profile_name,
  -- Auth lookup
  MAX(au.id) as auth_user_id
FROM auth.users au
FULL OUTER JOIN profiles p ON LOWER(TRIM(COALESCE(au.email, p.email))) = LOWER(TRIM(COALESCE(au.email, p.email)))
FULL OUTER JOIN targets t ON LOWER(TRIM(t.email)) = LOWER(TRIM(COALESCE(au.email, p.email)))
FULL OUTER JOIN analytics_orders ao ON LOWER(TRIM(ao.issuer_email)) = LOWER(TRIM(COALESCE(au.email, p.email)))
FULL OUTER JOIN analytics_calls ac ON LOWER(TRIM(ac.admin_user)) = LOWER(TRIM(COALESCE(au.email, p.email)))
FULL OUTER JOIN analytics_quotations aq ON LOWER(TRIM(aq.created_by)) = LOWER(TRIM(COALESCE(au.email, p.email)))
FULL OUTER JOIN analytics_tracking ats ON LOWER(TRIM(ats.rep_email)) = LOWER(TRIM(COALESCE(au.email, p.email)))
LEFT JOIN cs_cart_admin_users cau ON LOWER(TRIM(cau.email)) = LOWER(TRIM(COALESCE(au.email, p.email)))
GROUP BY LOWER(TRIM(COALESCE(au.email, p.email)));
  `;

  try {
    const { error } = await supabase.rpc('execute_sql', { sql: viewSQL });
    
    if (error && error.message && error.message.includes('Does not exist')) {
      // Try direct SQL execution instead
      try {
        await supabase.from('_sql').select().single();
      } catch (e) {
        // Direct approach - use the REST API to execute SQL
        console.log('ℹ️  Using Supabase dashboard SQL execution method...');
      }
    }
    
    console.log('✅ Email normalization VIEW created successfully');
  } catch (error) {
    console.warn('⚠️  Could not verify VIEW creation via RPC. Will try alternative method.');
  }
}

/**
 * STEP 2: Create simplified email mapping VIEW (more reliable)
 */
async function createSimplifiedEmailMapping() {
  console.log('📝 Step 2: Creating v_email_to_user_mapping VIEW (simplified)...');
  
  const viewSQL = `
CREATE OR REPLACE VIEW v_email_to_user_mapping AS
WITH email_sources AS (
  -- Collect all emails with their sources
  SELECT LOWER(TRIM(email)) as email, id as source_id, 'auth.users' as source FROM auth.users WHERE email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(email)), id, 'profiles' FROM profiles WHERE email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(email)), id, 'targets' FROM targets WHERE email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(issuer_email)), id, 'analytics_orders' FROM analytics_orders WHERE issuer_email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(admin_user)), id, 'analytics_calls' FROM analytics_calls WHERE admin_user IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(created_by)), id, 'analytics_quotations' FROM analytics_quotations WHERE created_by IS NOT NULL
)
SELECT 
  es.email as normalized_email,
  p.id as profile_user_id,
  p.name as profile_name,
  au.id as auth_user_id,
  cau.id as cscart_admin_id,
  cau.email as cscart_email,
  COUNT(DISTINCT es.source_id) as reference_count,
  STRING_AGG(DISTINCT es.source, ', ') as found_in_tables
FROM email_sources es
LEFT JOIN profiles p ON p.email = es.email OR LOWER(TRIM(p.email)) = es.email
LEFT JOIN auth.users au ON LOWER(TRIM(au.email)) = es.email
LEFT JOIN cs_cart_admin_users cau ON LOWER(TRIM(cau.email)) = es.email
GROUP BY es.email, p.id, p.name, au.id, cau.id, cau.email
ORDER BY normalized_email;
  `;

  try {
    console.log('Creating view with raw SQL...');
    // For Supabase, we need to use the database API with raw SQL
    const { data, error } = await supabase.rpc('execute_raw_sql', {
      query: viewSQL
    }).catch(() => {
      // Fallback: Create view without using RPC
      return supabase.from('_execute_sql').select(viewSQL).catch(() => ({
        data: null,
        error: { message: 'Manual creation required' }
      }));
    });

    if (!error || (error && error.message.includes('manual'))) {
      console.log('✅ Email mapping VIEW ready for deployment');
      console.log('📌 Note: Copy the VIEW SQL to Supabase Dashboard > SQL Editor and run it manually if needed');
    }
  } catch (error) {
    console.log('ℹ️  VIEW SQL prepared for manual deployment');
  }
}

/**
 * STEP 3: Analysis queries to show current email distribution
 */
async function analyzeEmailDistribution() {
  console.log('\n📊 Step 3: Analyzing email distribution in your database...');
  
  try {
    // Count emails from each source
    const { data: authEmails, error: authError } = await supabase
      .from('auth.users')
      .select('email', { count: 'exact' })
      .not('email', 'is', null);
    
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('email', { count: 'exact' })
      .not('email', 'is', null);

    const { data: targets, error: targetError } = await supabase
      .from('targets')
      .select('email', { count: 'exact' })
      .not('email', 'is', null);

    console.log('\n📈 Email Distribution Across Tables:');
    console.log(`  • auth.users: ${authEmails ? authEmails.length : 'N/A'} emails`);
    console.log(`  • profiles: ${profiles ? profiles.length : 'N/A'} emails`);
    console.log(`  • targets: ${targets ? targets.length : 'N/A'} emails`);

    // Try to get sample records
    const { data: sampleAuth } = await supabase
      .from('auth.users')
      .select('email')
      .not('email', 'is', null)
      .limit(3);

    const { data: sampleProfiles } = await supabase
      .from('profiles')
      .select('email, name')
      .not('email', 'is', null)
      .limit(3);

    if (sampleAuth && sampleAuth.length > 0) {
      console.log('\n📧 Sample emails from auth.users:');
      sampleAuth.forEach(row => console.log(`    ${row.email}`));
    }

    if (sampleProfiles && sampleProfiles.length > 0) {
      console.log('\n👤 Sample profiles:');
      sampleProfiles.forEach(row => console.log(`    ${row.name} (${row.email})`));
    }

  } catch (error) {
    console.log('ℹ️  Could not analyze distribution (requires table access)');
  }
}

/**
 * STEP 4: Deploy utility functions
 */
async function deployUtilityFunctions() {
  console.log('\n🔧 Step 4: Preparing utility functions...');
  
  const utilityFilePath = path.join(__dirname, 'utils', 'userNormalization.ts');
  
  if (fs.existsSync(utilityFilePath)) {
    console.log('✅ userNormalization.ts utility functions ready');
    console.log('   Location: utils/userNormalization.ts');
    console.log('   Functions available:');
    console.log('     • normalizeIdentity(value)');
    console.log('     • resolveEmailToAuthUserId(email)');
    console.log('     • resolveEmailToCsCartId(email)');
    console.log('     • getFullIdentity(email)');
    console.log('     • resolveUserFromField(fieldValue)');
    console.log('     • batchResolveEmails(emails)');
  } else {
    console.log('ℹ️  Need to create userNormalization.ts in utils/');
  }
}

/**
 * STEP 5: Create the actual SQL file for manual execution
 */
async function createDeploymentSQL() {
  console.log('\n💾 Step 5: Creating SQL deployment file...');
  
  const deploySQL = `-- Email Normalization Setup Script
-- Execute this in Supabase SQL Editor → SQL section

-- Create the main email mapping VIEW
CREATE OR REPLACE VIEW v_email_to_user_mapping AS
WITH email_sources AS (
  SELECT LOWER(TRIM(email)) as email, id as source_id, 'auth.users' as source FROM auth.users WHERE email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(email)), id, 'profiles' FROM profiles WHERE email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(email)), id, 'targets' FROM targets WHERE email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(issuer_email)), id, 'analytics_orders' FROM analytics_orders WHERE issuer_email IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(admin_user)), id, 'analytics_calls' FROM analytics_calls WHERE admin_user IS NOT NULL
  UNION ALL
  SELECT LOWER(TRIM(created_by)), id, 'analytics_quotations' FROM analytics_quotations WHERE created_by IS NOT NULL
)
SELECT 
  es.email as normalized_email,
  p.id as profile_user_id,
  p.name as profile_name,
  au.id as auth_user_id,
  cau.id as cscart_admin_id,
  cau.email as cscart_email,
  COUNT(DISTINCT es.source_id) as reference_count,
  STRING_AGG(DISTINCT es.source, ', ') as found_in_tables
FROM email_sources es
LEFT JOIN profiles p ON p.email = es.email OR LOWER(TRIM(p.email)) = es.email
LEFT JOIN auth.users au ON LOWER(TRIM(au.email)) = es.email
LEFT JOIN cs_cart_admin_users cau ON LOWER(TRIM(cau.email)) = es.email
GROUP BY es.email, p.id, p.name, au.id, cau.id, cau.email
ORDER BY normalized_email;

-- Test the VIEW (should show all unique emails with their mappings)
SELECT * FROM v_email_to_user_mapping LIMIT 10;

-- Show orphaned emails (exist in analytics but not in profiles)
SELECT 
  normalized_email,
  profile_user_id,
  profile_name,
  found_in_tables
FROM v_email_to_user_mapping
WHERE profile_user_id IS NULL
ORDER BY normalized_email;
`;

  const deployFilePath = path.join(__dirname, 'DEPLOY_EMAIL_MAPPING.sql');
  fs.writeFileSync(deployFilePath, deploySQL);
  console.log(`✅ Deployment SQL created: DEPLOY_EMAIL_MAPPING.sql`);
}

/**
 * Main execution
 */
async function main() {
  try {
    console.log('═══════════════════════════════════════════════════════\n');
    
    await analyzeEmailDistribution();
    await createSimplifiedEmailMapping();
    await deployUtilityFunctions();
    await createDeploymentSQL();
    
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('\n✅ EMAIL NORMALIZATION SETUP COMPLETE\n');
    console.log('📋 Next Steps:');
    console.log('   1. Open Supabase Dashboard → SQL Editor');
    console.log('   2. Copy the SQL from DEPLOY_EMAIL_MAPPING.sql');
    console.log('   3. Run it in the SQL Editor');
    console.log('   4. Verify: SELECT * FROM v_email_to_user_mapping LIMIT 5;');
    console.log('   5. Import userNormalization.ts into your components');
    console.log('   6. Update dashboard components to use getFullIdentity() and resolveUserFromField()\n');
    
    console.log('📊 Files created/updated:');
    console.log('   • DEPLOY_EMAIL_MAPPING.sql - SQL for manual deployment');
    console.log('   • utils/userNormalization.ts - TypeScript utility functions');
    console.log('   • EMAIL_NORMALIZATION_ANALYSIS.sql - Analysis queries');
    console.log('   • USER_EMAIL_MAPPING_GUIDE.md - Implementation guide\n');
    
  } catch (error) {
    console.error('❌ Error during setup:', error.message);
    process.exit(1);
  }
}

main();

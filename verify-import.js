/**
 * ⚠️ ADMIN-ONLY SCRIPT - NEVER RUN IN BROWSER ⚠️
 * 
 * This script uses the Supabase SERVICE ROLE key which grants full unrestricted database access.
 * It should ONLY be run:
 * - Locally during development/testing
 * - By trusted administrators in controlled environments
 * - NEVER exposed to end users or client applications
 * 
 * SECURITY REQUIREMENTS:
 * - The SUPABASE_SERVICE_ROLE_KEY environment variable must be set locally
 * - This script must NEVER be included in client-side builds
 * - Never expose SUPABASE_SERVICE_ROLE_KEY in version control, CI/CD logs, or error messages
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ehbdfyrswygyofrqcpcl.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_KEY) {
  throw new Error(
  'SUPABASE_SERVICE_ROLE_KEY is required to run verify-import.js (admin-only). '
    + 'This script must ONLY run in secure local/backend environments, NEVER in browser.'
  );
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function verifyImport() {
  try {
    const { data, error, count } = await supabase
      .from('cs_cart_admin_users')
      .select('*', { count: 'exact' });

    if (error) throw error;

    console.log('\n✅ CS-Cart Admin Users Verification\n');
    console.log(`Total Records: ${count}`);
    console.log(`\nFirst 5 Records:`);
    
    if (data && data.length > 0) {
      data.slice(0, 5).forEach((admin, i) => {
        console.log(`\n${i + 1}. ${admin.first_name} ${admin.last_name}`);
        console.log(`   Email: ${admin.email}`);
        console.log(`   Status: ${admin.status}`);
        console.log(`   Created: ${admin.created_at}`);
        console.log(`   User Type: ${admin.user_type}`);
      });
    }

    console.log('\n✅ Import Successful!');
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

verifyImport();

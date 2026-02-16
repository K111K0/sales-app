#!/usr/bin/env node

import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const SYNC_ENDPOINT = 'https://ehbdfyrswygyofrqcpcl.supabase.co/functions/v1/cs_cart_admin_sync_invoke';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('🔄 Invoking CS-Cart Admin Sync Function...');
console.log(`📍 Endpoint: ${SYNC_ENDPOINT}\n`);

try {
  const response = await fetch(SYNC_ENDPOINT, {
    method: 'POST',
    headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      force: true,
      timestamp: new Date().toISOString(),
    }),
  });

  const statusCode = response.status;
  const data = await response.json();

  console.log(`✅ Response Status: ${statusCode}`);
  console.log(`📊 Response Body:\n${JSON.stringify(data, null, 2)}\n`);

  if (statusCode === 200 || statusCode === 201) {
    console.log('✨ Sync completed successfully!');
    console.log(`📦 Orders synced: ${data.synced || data.count || 'check response'}`);
  } else {
    console.warn(`⚠️  Sync returned status ${statusCode}. Check response above.`);
  }
} catch (error) {
  console.error('❌ Error invoking sync function:');
  console.error(error.message);
  process.exit(1);
}

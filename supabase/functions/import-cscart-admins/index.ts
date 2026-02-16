import { Buffer } from 'node:buffer';
import { createClient } from '@supabase/supabase-js';
import { C } from '@/dist/assets/ui-libs-Ck8ENcn6';
async (req: Request) => {
  try {
    const env = C.env();
    const SUPABASE_URL = env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = env.get('SUPABASE_SERVICE_ROLE_KEY');

    const params = new URL(req.url).searchParams;
    const username = params.get('username') || env.get('CSCART_USERNAME');
    const apiKey = params.get('apiKey') || env.get('CSCART_API_KEY');
    const baseUrl = env.get('CSCART_ADMINS_URL');
    const delayMs = Number(params.get('delayMs') || '100');

    if (!username || !apiKey || !baseUrl || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(
        JSON.stringify({ error: 'Missing credentials, URLs, or Supabase env vars.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Fetch admins from CS-Cart API
    const auth = 'Basic ' + Buffer.from(`${username}:${apiKey}`).toString('base64');
    const headers = { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' };

    const res = await fetch(baseUrl, { method: 'GET', headers });
    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: 'Failed fetching admins', status: res.status }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await res.json();
    const admins = data.admins || data.users || [];

    // Helper function to convert Unix timestamp or date string to ISO 8601
    const toISOTimestamp = (value: any): string | null => {
      if (!value) return null;
      // If it's a Unix timestamp (number, typically seconds)
      if (typeof value === 'number') {
        return new Date(value * 1000).toISOString();
      }
      // If it's already a string, try to parse it
      if (typeof value === 'string') {
        const parsed = new Date(value);
        if (!isNaN(parsed.getTime())) {
          return parsed.toISOString();
        }
      }
      return null;
    };

    // Map CS-Cart admin data to schema
    // CS-Cart user_id (from raw) is source of truth, email is secondary
    const rows = admins.map((admin: any) => {
      // Extract CS-Cart user_id - this is the source of truth
      const csCartUserId = String(admin.user_id || admin.customer_id || admin.id || '').trim();
      
      if (!csCartUserId) {
        console.warn('Admin record missing user_id:', admin);
        return null;
      }

      return {
        cs_cart_user_id: csCartUserId, // Source of truth: actual CS-Cart ID
        email: admin.email || null,
        first_name: admin.firstname || admin.first_name || '',
        last_name: admin.lastname || admin.last_name || '',
        phone: admin.phone || '',
        status: admin.status || 'active',
        created_at: toISOTimestamp(admin.created_at) || new Date().toISOString(),
        last_login: toISOTimestamp(admin.last_login),
        user_type: admin.user_type || 'admin',
        raw: admin,
        profile_id: null
      };
    }).filter(row => row !== null);

    console.log(`Mapped ${rows.length} admin records`);

    // Upsert into Supabase in chunks using cs_cart_user_id as conflict key
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    let totalUpserted = 0;
    let errors = [];

    for (let i = 0; i < rows.length; i += 1000) {
      const chunk = rows.slice(i, i + 1000);
      const { error, data: result } = await supabase
        .from('cs_cart_admin_users')
        .upsert(chunk, { onConflict: 'cs_cart_user_id' });
      
      if (error) {
        console.error('Upsert error:', error);
        errors.push(error.message);
      } else {
        totalUpserted += chunk.length;
      }

      // Add delay between chunks
      if (i + 1000 < rows.length) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        total: rows.length,
        upserted: totalUpserted,
        errors: errors.length > 0 ? errors : null
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Function error:', err);
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

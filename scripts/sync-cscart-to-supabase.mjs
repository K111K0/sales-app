#!/usr/bin/env node
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const ENV_FILES = ['.env.local', '.env'];

function loadEnv() {
  for (const file of ENV_FILES) {
    const fullPath = path.join(ROOT, file);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      let value = trimmed.slice(idx + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  }
}

function requiredEnv(name, fallback = undefined) {
  const value = process.env[name] || fallback;
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function asUnixTimestamp(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return new Date(n * 1000).toISOString();
}

function basicAuth(username, apiKey) {
  return `Basic ${Buffer.from(`${username}:${apiKey}`).toString('base64')}`;
}

async function fetchJson(url, headers) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upstream request failed (${res.status}) ${url}: ${text.slice(0, 400)}`);
  }
  return res.json();
}

function isMissingTableError(error) {
  const message = String(error?.message || '').toLowerCase();
  const code = String(error?.code || '');
  return (
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    code === '42P01' ||
    message.includes('does not exist') ||
    message.includes('could not find the table')
  );
}

function chunk(array, size) {
  const out = [];
  for (let i = 0; i < array.length; i += size) out.push(array.slice(i, i + size));
  return out;
}

async function upsertInChunks(supabase, table, rows, onConflict) {
  let total = 0;
  for (const part of chunk(rows, 500)) {
    const { error, count } = await supabase
      .from(table)
      .upsert(part, { onConflict, ignoreDuplicates: false, count: 'exact' });
    if (error) {
      throw new Error(`Upsert failed for ${table}: ${error.message}`);
    }
    total += Number(count || part.length);
  }
  return total;
}

async function isTableAvailable(supabase, table) {
  const { error } = await supabase.from(table).select('*').limit(1);
  if (!error) return true;
  if (isMissingTableError(error)) return false;
  throw new Error(`Failed checking table ${table}: ${error.message}`);
}

async function syncCustomers({ supabase, headers, customersUrl, pageLimit }) {
  const byId = new Map();

  for (let page = 1; page <= pageLimit; page += 1) {
    const separator = customersUrl.includes('?') ? '&' : '?';
    const url = `${customersUrl}${separator}page=${page}`;
    const payload = await fetchJson(url, headers);
    const users = Array.isArray(payload?.users) ? payload.users : [];
    if (users.length === 0) break;

    for (const u of users) {
      const customerId = String(u?.user_id || '').trim();
      if (!customerId) continue;
      const username = String(u?.user_login || '').trim() || `${String(u?.firstname || '').trim()} ${String(u?.lastname || '').trim()}`.trim();
      byId.set(customerId, {
        customer_id: customerId,
        email: String(u?.email || '').trim() || null,
        username: username || null,
        full_record: u
      });
    }
  }

  const rows = Array.from(byId.values());
  if (rows.length === 0) return 0;
  await upsertInChunks(supabase, 'cscart_customers', rows, 'customer_id');
  return rows.length;
}

async function syncAdmins({ supabase, headers, adminsUrl, pageLimit }) {
  const byId = new Map();

  for (let page = 1; page <= pageLimit; page += 1) {
    const separator = adminsUrl.includes('?') ? '&' : '?';
    const url = `${adminsUrl}${separator}page=${page}`;
    const payload = await fetchJson(url, headers);
    const users = Array.isArray(payload?.users) ? payload.users : [];
    if (users.length === 0) break;

    for (const u of users) {
      const adminId = String(u?.user_id || '').trim();
      if (!adminId) continue;
      const username = String(u?.user_login || '').trim() || `${String(u?.firstname || '').trim()} ${String(u?.lastname || '').trim()}`.trim();
      byId.set(adminId, {
        user_id: adminId,
        email: String(u?.email || '').trim() || null,
        username: username || null,
        full_record: u
      });
    }
  }

  const rows = Array.from(byId.values());
  if (rows.length === 0) return 0;
  await upsertInChunks(supabase, 'cscart_admins', rows, 'user_id');
  return rows.length;
}

async function syncVendors({ supabase, headers, vendorsUrl }) {
  const listPayload = await fetchJson(vendorsUrl, headers);
  const vendors = Array.isArray(listPayload?.vendors)
    ? listPayload.vendors
    : Array.isArray(listPayload?.companies)
      ? listPayload.companies
      : [];

  const byId = new Map();
  for (const v of vendors) {
    const companyId = String(v?.company_id || '').trim();
    if (!companyId) continue;

    const detail = await fetchJson(`${vendorsUrl}/${companyId}`, headers);
    const stateIds = Array.isArray(detail?.state_ids) ? detail.state_ids : [];
    byId.set(companyId, {
      company_id: companyId,
      company_name: String(detail?.company || detail?.company_name || detail?.name || '').trim() || null,
      state_names: stateIds.map((x) => String(x)).join(',') || null,
      full_record: detail
    });
  }

  const rows = Array.from(byId.values());
  if (rows.length === 0) return 0;
  await upsertInChunks(supabase, 'cscart_vendors_full', rows, 'company_id');
  return rows.length;
}

async function syncProducts({ supabase, headers, productsUrl, perPage, lang }) {
  const byId = new Map();

  for (let page = 1; page <= 300; page += 1) {
    const separator = productsUrl.includes('?') ? '&' : '?';
    const url = `${productsUrl}${separator}page=${page}&items_per_page=${perPage}&lang_code=${encodeURIComponent(lang)}`;
    const payload = await fetchJson(url, headers);
    const products = Array.isArray(payload?.products) ? payload.products : [];
    if (products.length === 0) break;

    for (const p of products) {
      const productId = String(p?.product_id || '').trim();
      if (!productId) continue;
      byId.set(productId, {
        product_id: productId,
        product_code: String(p?.product_code || '').trim() || null,
        product_name: String(p?.product || '').trim() || null,
        company_id: String(p?.company_id || '').trim() || null,
        price: p?.price == null || p?.price === '' ? null : Number(p.price),
        list_price: p?.list_price == null || p?.list_price === '' ? null : Number(p.list_price),
        raw_record: p
      });
    }
  }

  const rows = Array.from(byId.values());
  if (rows.length === 0) return 0;
  await upsertInChunks(supabase, 'cscart_products', rows, 'product_id');
  return rows.length;
}

async function syncOrders({ supabase, headers, ordersUrl, perPage }) {
  const byId = new Map();

  for (let page = 1; page <= 300; page += 1) {
    const separator = ordersUrl.includes('?') ? '&' : '?';
    const url = `${ordersUrl}${separator}page=${page}&items_per_page=${perPage}`;
    const payload = await fetchJson(url, headers);
    const orders = Array.isArray(payload?.orders) ? payload.orders : [];
    if (orders.length === 0) break;

    for (const o of orders) {
      const orderId = String(o?.order_id || '').trim();
      if (!orderId) continue;
      byId.set(orderId, {
        order_id: orderId,
        issuer_id: String(o?.issuer_id || '').trim() || null,
        user_id: String(o?.user_id || '').trim() || null,
        is_parent_order: String(o?.is_parent_order || '').trim().toUpperCase() === 'Y',
        parent_order_id: String(o?.parent_order_id || '').trim() || null,
        company_id: String(o?.company_id || '').trim() || null,
        company: String(o?.company || '').trim() || null,
        timestamp: asUnixTimestamp(o?.timestamp),
        firstname: String(o?.firstname || '').trim() || null,
        lastname: String(o?.lastname || '').trim() || null,
        email: String(o?.email || '').trim() || null,
        phone: String(o?.phone || '').trim() || null,
        status: String(o?.status || '').trim() || null,
        total: o?.total == null || o?.total === '' ? null : Number(o.total),
        issuer_name: String(o?.issuer_name || '').trim() || null,
        issuer_email: String(o?.issuer_email || '').trim() || null,
        status_name: String(o?.status_name || '').trim() || null
      });
    }
  }

  const rows = Array.from(byId.values());
  if (rows.length === 0) {
    return { count: 0, rows: [] };
  }
  await upsertInChunks(supabase, 'cscart_orders', rows, 'order_id');
  return { count: rows.length, rows };
}

function sanitizeOrderLogsBaseUrl(orderLogsUrl) {
  // Support urls like .../OrderLogs/{order_id} or .../OrderLogs/%7Border_id%7D
  const decoded = orderLogsUrl.replace(/%7Border_id%7D/gi, '{order_id}');
  return decoded.replace(/\{order_id\}$/i, '').replace(/\/+$/g, '');
}

async function mapWithConcurrency(items, concurrency, fn) {
  const workers = [];
  let index = 0;
  const safeConcurrency = Math.max(1, Number(concurrency) || 1);

  for (let i = 0; i < safeConcurrency; i += 1) {
    workers.push((async () => {
      while (true) {
        const current = index;
        index += 1;
        if (current >= items.length) return;
        await fn(items[current], current);
      }
    })());
  }

  await Promise.all(workers);
}

async function syncOrderLogs({ supabase, headers, orderLogsUrl, orderRows, concurrency }) {
  const baseUrl = sanitizeOrderLogsBaseUrl(orderLogsUrl);
  const rows = [];
  let failed = 0;

  await mapWithConcurrency(orderRows, concurrency, async (order) => {
    const orderId = String(order?.order_id || '').trim();
    if (!orderId) return;

    try {
      const payload = await fetchJson(`${baseUrl}/${encodeURIComponent(orderId)}`, headers);
      const edits = Array.isArray(payload?.order_edits) ? payload.order_edits : [];

      for (let i = 0; i < edits.length; i += 1) {
        const edit = edits[i] || {};
        const changes = edit?.changes || {};
        rows.push({
          order_id: orderId,
          event_index: i,
          event: String(edit?.event || '').trim() || null,
          action_by: String(changes?.action_by || '').trim() || null,
          event_timestamp: asUnixTimestamp(changes?.timestamp),
          status_before: String(changes?.status_before || '').trim() || null,
          status_after: String(changes?.status_after || '').trim() || null,
          order_status: String(payload?.order_status || '').trim() || null,
          customer_id: String(payload?.customer_id || '').trim() || null,
          vendor_id: String(payload?.vendor_id || '').trim() || null,
          order_type: String(payload?.order_type || '').trim() || null,
          customer_name: String(payload?.customer_name || '').trim() || null,
          vendor_name: String(payload?.vendor_name || '').trim() || null,
          order_created_at: asUnixTimestamp(payload?.created_at),
          raw_change: changes,
          raw_payload: payload
        });
      }
    } catch (error) {
      failed += 1;
      console.warn(`[sync-cscart] OrderLogs fetch failed for order ${orderId}: ${error.message}`);
    }
  });

  if (rows.length === 0) {
    return { count: 0, failed };
  }

  await upsertInChunks(
    supabase,
  'cscart_order_logs',
    rows,
  'order_id,event_index'
  );

  return { count: rows.length, failed };
}

function toAnalyticsOrderRows(cscartRows) {
  return cscartRows.map((row) => {
    const first = String(row.firstname || '').trim();
    const last = String(row.lastname || '').trim();
    const customerName = `${first} ${last}`.trim() || String(row.email || '').trim() || 'Unknown Customer';
    const status = String(row.status || '').trim();
    const statusCode = status.length === 1 ? status : null;
    const statusName = String(row.status_name || '').trim();

    return {
      order_id: row.order_id,
      timestamp: row.timestamp,
      customer_name: customerName,
      email: row.email,
      total: row.total,
      status: statusName || status || null,
      status_code: statusCode,
      issuer: row.issuer_email || row.issuer_name || null,
      issuer_name: row.issuer_name || null,
      issuer_email: row.issuer_email || null,
      company: row.company || null,
      company_id: row.company_id || null,
      parent_order_id: row.parent_order_id || null,
      user_id: row.user_id || null,
      sales_online_by: row.issuer_email || null,
      created_by_name: row.issuer_name || null
    };
  });
}

async function syncAnalyticsOrders({ supabase, cscartRows }) {
  const rows = toAnalyticsOrderRows(cscartRows);
  if (rows.length === 0) return 0;
  await upsertInChunks(supabase, 'analytics_orders', rows, 'order_id');
  return rows.length;
}

async function main() {
  loadEnv();

  const supabaseUrl = requiredEnv('VITE_SUPABASE_URL', process.env.SUPABASE_URL);
  const serviceRoleKey = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');
  const cscartUsername = requiredEnv('CSCART_USERNAME');
  const cscartApiKey = requiredEnv('CSCART_API_KEY');

  const customersUrl = process.env.CSCART_CUSTOMERS_URL || 'https://dhyafatech-uat.nazeel.net/api/users?user_type=C';
  const vendorsUrl = process.env.CSCART_VENDORS_URL || 'https://dhyafatech-uat.nazeel.net/api/Vendors';
  const productsUrl = process.env.CSCART_PRODUCTS_URL || 'https://dhyafatech-uat.nazeel.net/api/products';
  const ordersUrl = process.env.CSCART_ORDERS_URL || 'https://dhyafatech-uat.nazeel.net/api/orders';
  const orderLogsUrl = process.env.CSCART_ORDER_LOGS_URL || 'https://dhyafatech-uat.nazeel.net/api/OrderLogs';
  const adminsUrl = process.env.CSCART_ADMINS_URL || 'https://dhyafatech-uat.nazeel.net/api/users?user_type=A';
  const pageLimit = Number(process.env.CSCART_PAGE_LIMIT || '500');
  const productsPerPage = Number(process.env.CSCART_PRODUCTS_PER_PAGE || '250');
  const ordersPerPage = Number(process.env.CSCART_ORDERS_PER_PAGE || '250');
  const orderLogsConcurrency = Number(process.env.CSCART_ORDER_LOGS_CONCURRENCY || '8');
  const lang = process.env.CSCART_LANG || 'ar';
  const syncAnalyticsOrdersEnabled = String(process.env.SYNC_ANALYTICS_ORDERS || 'true').toLowerCase() !== 'false';
  const syncOrderLogsEnabled = String(process.env.SYNC_ORDER_LOGS || 'true').toLowerCase() !== 'false';

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  const headers = {
    Authorization: basicAuth(cscartUsername, cscartApiKey),
    Accept: 'application/json',
  'Content-Type': 'application/json'
  };

  const results = {};

  console.log('[sync-cscart] Starting sync...');
  
  try {
    console.log('[sync-cscart] Syncing customers...');
    results.customers = await syncCustomers({
      supabase,
      headers,
      customersUrl,
      pageLimit
    });
    console.log(`[sync-cscart] Customers upserted: ${results.customers}`);
  } catch (e) {
    console.error('[sync-cscart] Customers sync failed:', e.message);
    throw e;
  }

  try {
    console.log('[sync-cscart] Syncing vendors...');
    results.vendors = await syncVendors({
      supabase,
      headers,
      vendorsUrl
    });
    console.log(`[sync-cscart] Vendors upserted: ${results.vendors}`);
  } catch (e) {
    console.error('[sync-cscart] Vendors sync failed:', e.message);
    throw e;
  }

  try {
    console.log('[sync-cscart] Syncing admins...');
    results.admins = await syncCustomers({
      supabase,
      headers,
      customersUrl: adminsUrl,
      pageLimit
    });
    console.log(`[sync-cscart] Admins upserted: ${results.admins}`);
  } catch (e) {
    console.error('[sync-cscart] Admins sync failed:', e.message);
    throw e;
  }

  try {
    console.log('[sync-cscart] Syncing products...');
    results.products = await syncProducts({
      supabase,
      headers,
      productsUrl,
      perPage: productsPerPage,
      lang
    });
    console.log(`[sync-cscart] Products upserted: ${results.products}`);
  } catch (e) {
    console.error('[sync-cscart] Products sync failed:', e.message);
    throw e;
  }


  try {
    console.log('[sync-cscart] Syncing orders...');
    const syncedOrders = await syncOrders({
      supabase,
      headers,
      ordersUrl,
      perPage: ordersPerPage
    });
    results.orders = syncedOrders.count;
    console.log(`[sync-cscart] Orders upserted: ${results.orders}`);

    if (syncAnalyticsOrdersEnabled) {
      try {
        console.log('[sync-cscart] Syncing analytics orders...');
        results.analyticsOrders = await syncAnalyticsOrders({
          supabase,
          cscartRows: syncedOrders.rows
        });
        console.log(`[sync-cscart] Analytics orders upserted: ${results.analyticsOrders}`);
      } catch (e) {
        console.error('[sync-cscart] Analytics orders sync failed:', e.message);
        throw e;
      }
    }

    if (syncOrderLogsEnabled) {
      try {
        console.log('[sync-cscart] Checking order logs table...');
        const logsTableReady = await isTableAvailable(supabase, 'cscart_order_logs');
        if (!logsTableReady) {
          results.orderLogs = 0;
          results.orderLogsFailed = 0;
          results.orderLogsSkipped = true;
          console.warn('[sync-cscart] Skipping order logs: table "cscart_order_logs" is missing. Run FIX_MISSING_SUPABASE_TABLES.sql first.');
        } else {
          console.log('[sync-cscart] Syncing order logs...');
          const syncedLogs = await syncOrderLogs({
            supabase,
            headers,
            orderLogsUrl,
            orderRows: syncedOrders.rows,
            concurrency: orderLogsConcurrency
          });
          results.orderLogs = syncedLogs.count;
          results.orderLogsFailed = syncedLogs.failed;
          console.log(`[sync-cscart] Order logs upserted: ${results.orderLogs} (failed fetches: ${results.orderLogsFailed})`);
        }
      } catch (e) {
        console.error('[sync-cscart] Order logs sync failed:', e.message);
        throw e;
      }
    }
  } catch (e) {
    console.error('[sync-cscart] Orders phase failed:', e.message);
    throw e;
  }

  console.log('[sync-cscart] Done.');
  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error('[sync-cscart] Failed:', error.message);
  process.exit(1);
});

// Force exit after 5 minutes if script is still running
setTimeout(() => {
  console.error('[sync-cscart] TIMEOUT: Script exceeded 5 minutes, force exiting');
  process.exit(1);
}, 5 * 60 * 1000);

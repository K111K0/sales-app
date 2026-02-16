import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const envFile = '.env.local';
const env = {};
if (fs.existsSync(envFile)) {
  const content = fs.readFileSync(envFile, 'utf-8');
  content.split('\n').forEach((line) => {
    if (!line || line.startsWith('#')) return;
    const idx = line.indexOf('=');
    if (idx === -1) return;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key) env[key] = value;
  });
}

const SUPABASE_URL = env.VITE_SUPABASE_URL;
const SUPABASE_KEY = env.VITE_SUPABASE_KEY || env.VITE_SUPABASE_ANON_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const normalizeEmail = (value) => {
  const raw = String(value || '').trim().toLowerCase();
  return raw.includes('@') ? raw : '';
};

const fetchAll = async (table, select, orderBy) => {
  const pageSize = 1000;
  let from = 0;
  const rows = [];
  while (true) {
    let query = supabase.from(table).select(select).range(from, from + pageSize - 1);
    if (orderBy) query = query.order(orderBy, { ascending: true });
    const { data, error } = await query;
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < pageSize) break;
    from += pageSize;
  }
  return rows;
};

const profiles = await fetchAll('profiles', 'id,email,full_name');
const targets = await fetchAll('targets', 'email,Name');
const csCart = await fetchAll('cs_cart_admin_users', 'id,cs_cart_user_id,email,first_name,last_name');

const profileEmailById = new Map();
profiles.forEach((row) => {
  const id = String(row.id || '').trim();
  const email = normalizeEmail(row.email);
  if (id && email) profileEmailById.set(id, email);
});

const targetEmails = new Set();
const targetAliases = new Map();
targets.forEach((row) => {
  const email = normalizeEmail(row.email);
  if (email) {
    targetEmails.add(email);
    const alias = email.split('@')[0];
    if (alias) targetAliases.set(alias, email);
  }
});

const csCartEmailById = new Map();
csCart.forEach((row) => {
  const id = String(row.id || '').trim();
  const csCartUserId = String(row.cs_cart_user_id || '').trim();
  const email = normalizeEmail(row.email);
  if (email && id) csCartEmailById.set(id, email);
  if (email && csCartUserId) csCartEmailById.set(csCartUserId, email);
});

const calls = await fetchAll('calls_submit', 'user_id', 'created_at');
const visits = await fetchAll('visits', 'user_id', 'created_at');
const orders = await fetchAll('cscart_orders', 'issuer_email,issuer_id,cs_cart_user_id,user_id', 'created_at');

const summarizeUserMapping = (rows, label) => {
  let total = rows.length;
  let mappedProfile = 0;
  let mappedTarget = 0;
  let unknown = 0;

  rows.forEach((row) => {
    const userId = String(row.user_id || '').trim();
    const profileEmail = profileEmailById.get(userId);
    if (profileEmail) {
      mappedProfile++;
      if (targetEmails.has(profileEmail)) mappedTarget++;
      return;
    }
    unknown++;
  });

  return { label, total, mappedProfile, mappedTarget, unknown };
};

const callsSummary = summarizeUserMapping(calls, 'calls_submit');
const visitsSummary = summarizeUserMapping(visits, 'visits');

let ordersTotal = orders.length;
let ordersWithIssuerEmail = 0;
let ordersMappedByCsCart = 0;
let ordersMappedToTarget = 0;
let ordersUnknown = 0;

orders.forEach((row) => {
  const issuerEmail = normalizeEmail(row.issuer_email);
  if (issuerEmail) {
    ordersWithIssuerEmail++;
    if (targetEmails.has(issuerEmail)) ordersMappedToTarget++;
    return;
  }

  const issuerId = String(row.issuer_id || '').trim();
  const csCartId = String(row.cs_cart_user_id || '').trim();
  const userId = String(row.user_id || '').trim();
  const resolved = csCartEmailById.get(issuerId) || csCartEmailById.get(csCartId) || csCartEmailById.get(userId);
  if (resolved) {
    ordersMappedByCsCart++;
    if (targetEmails.has(resolved)) ordersMappedToTarget++;
  } else {
    ordersUnknown++;
  }
});

console.log('Mapping summary:');
console.log(callsSummary);
console.log(visitsSummary);
console.log({
  label: 'cscart_orders',
  total: ordersTotal,
  ordersWithIssuerEmail,
  ordersMappedByCsCart,
  ordersMappedToTarget,
  ordersUnknown,
});

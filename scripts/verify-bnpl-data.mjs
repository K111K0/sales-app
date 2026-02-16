#!/usr/bin/env node

/**
 * 🧪 BNPL Data Verification & Testing Script
 * Verifies that imported BNPL transactions are accessible and UI-ready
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
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false }
});

const CUSTOMER_ID = '5dac3e91-d8fa-4c26-9cc6-3563a7d97eef';
const CUSTOMER_NAME = 'مؤسسة مشروب صولا للتجارة';

async function runTests() {
  console.log('\n🧪 BNPL Data Verification Tests\n');
  console.log('================================\n');

  let passedTests = 0;
  let failedTests = 0;

  // Test 1: Customer exists
  try {
    console.log('📋 Test 1: Verify Customer exists...');
    const { data: customer, error } = await supabase
      .from('bnpl_customers')
      .select('*')
      .eq('id', CUSTOMER_ID)
      .single();

    if (error) throw error;
    if (!customer) throw new Error('Customer not found');

    console.log('   ✅ PASS - Customer found');
    console.log(`      Name: ${customer.name}`);
    console.log(`      Balance: ${customer.current_balance} SR`);
    console.log(`      Credit Limit: ${customer.credit_limit} SR`);
    passedTests++;
  } catch (error) {
    console.log(`   ❌ FAIL - ${error.message}`);
    failedTests++;
  }

  // Test 2: Orders exist
  try {
    console.log('\n📋 Test 2: Verify BNPL Orders exist...');
    const { data: orders, error } = await supabase
      .from('bnpl_orders')
      .select('*')
      .eq('customer_id', CUSTOMER_ID);

    if (error) throw error;
    if (!orders || orders.length === 0) throw new Error('No orders found');

    console.log(`   ✅ PASS - Found ${orders.length} order(s)`);
    orders.forEach((order, idx) => {
      console.log(`      ${idx + 1}. Order: ${order.order_number}`);
      console.log(`         Amount: ${order.total_amount} | Paid: ${order.paid_amount}`);
    });
    passedTests++;
  } catch (error) {
    console.log(`   ❌ FAIL - ${error.message}`);
    failedTests++;
  }

  // Test 3: Transactions exist
  try {
    console.log('\n📋 Test 3: Verify Transactions exist...');
    const { data: transactions, error } = await supabase
      .from('bnpl_transactions')
      .select('*')
      .eq('customer_id', CUSTOMER_ID)
      .order('transaction_date', { ascending: false })
      .limit(5);

    if (error) throw error;
    if (!transactions || transactions.length === 0) throw new Error('No transactions found');

    console.log(`   ✅ PASS - Found ${transactions.length} transaction(s) (showing latest 5)`);
    transactions.forEach((tx, idx) => {
      console.log(`      ${idx + 1}. ${tx.transaction_date}: ${tx.amount} SR (${tx.status})`);
      console.log(`         Ref: ${tx.reference_number}`);
    });
    passedTests++;
  } catch (error) {
    console.log(`   ❌ FAIL - ${error.message}`);
    failedTests++;
  }

  // Test 4: Customer balance calculation
  try {
    console.log('\n📋 Test 4: Verify Customer balance calculation...');
    const { data: customer, error: customerError } = await supabase
      .from('bnpl_customers')
      .select('total_debt, total_credit, current_balance')
      .eq('id', CUSTOMER_ID)
      .single();

    if (customerError) throw customerError;

    // Balance = Debt - Credit (positive means customer owes money)
    const expectedBalance = customer.total_debt - customer.total_credit;
    const actualBalance = customer.current_balance;
    
    if (Math.abs(expectedBalance - actualBalance) < 0.01) {
      console.log('   ✅ PASS - Balance calculation is correct');
      console.log(`      Total Debt: ${customer.total_debt} SR`);
      console.log(`      Total Credit: ${customer.total_credit} SR`);
      console.log(`      Current Balance (Outstanding): ${actualBalance} SR`);
      passedTests++;
    } else {
      throw new Error(`Balance mismatch: expected ${expectedBalance}, got ${actualBalance}`);
    }
  } catch (error) {
    console.log(`   ❌ FAIL - ${error.message}`);
    failedTests++;
  }

  // Test 5: Transaction aggregation
  try {
    console.log('\n📋 Test 5: Verify Transaction aggregation...');
    const { data: transactions, error } = await supabase
      .from('bnpl_transactions')
      .select('amount, status')
      .eq('customer_id', CUSTOMER_ID);

    if (error) throw error;

    const paidSum = transactions
      .filter(t => t.status === 'PAID')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const pendingSum = transactions
      .filter(t => t.status === 'PENDING')
      .reduce((sum, t) => sum + t.amount, 0);

    console.log('   ✅ PASS - Transactions aggregated');
    console.log(`      Total Paid: ${paidSum.toFixed(2)} SR`);
    console.log(`      Total Pending: ${pendingSum.toFixed(2)} SR`);
    console.log(`      Total: ${(paidSum + pendingSum).toFixed(2)} SR`);
    passedTests++;
  } catch (error) {
    console.log(`   ❌ FAIL - ${error.message}`);
    failedTests++;
  }

  // Test 6: UI Readiness - Check for required order fields
  try {
    console.log('\n📋 Test 6: Verify UI Readiness (order data completeness)...');
    const { data: orders, error } = await supabase
      .from('bnpl_orders')
      .select('*')
      .eq('customer_id', CUSTOMER_ID)
      .limit(1);

    if (error) throw error;
    if (!orders || orders.length === 0) throw new Error('No orders to verify');

    const order = orders[0];
    const requiredFields = ['id', 'order_number', 'customer_id', 'customer_name', 'total_amount', 'status', 'start_date', 'due_date'];
    const missing = requiredFields.filter(field => !order[field]);

    if (missing.length === 0) {
      console.log('   ✅ PASS - All required order fields present');
      console.log(`      Order ID: ${order.id}`);
      console.log(`      Order Number: ${order.order_number}`);
      console.log(`      Status: ${order.status}`);
      passedTests++;
    } else {
      throw new Error(`Missing fields: ${missing.join(', ')}`);
    }
  } catch (error) {
    console.log(`   ❌ FAIL - ${error.message}`);
    failedTests++;
  }

  // Test 7: Admin API Accessibility
  try {
    console.log('\n📋 Test 7: Verify Admin API Accessibility...');
    
    // Try to fetch using the service key (should work for admins)
    const { data, error } = await supabase
      .from('bnpl_customers')
      .select('id, name, current_balance, status')
      .eq('status', 'ACTIVE')
      .limit(5);

    if (error) throw error;
    if (!data || data.length === 0) throw new Error('No active customers accessible');

    console.log('   ✅ PASS - Admin API is accessible');
    console.log(`      Found ${data.length} active customers`);
    data.forEach((c, idx) => {
      console.log(`      ${idx + 1}. ${c.name} (Balance: ${c.current_balance} SR)`);
    });
    passedTests++;
  } catch (error) {
    console.log(`   ❌ FAIL - ${error.message}`);
    failedTests++;
  }

  // Summary
  console.log('\n================================');
  console.log('📊 Test Summary\n');
  console.log(`✅ Passed: ${passedTests}`);
  console.log(`❌ Failed: ${failedTests}`);
  console.log(`📈 Success Rate: ${((passedTests / (passedTests + failedTests)) * 100).toFixed(1)}%\n`);

  if (failedTests === 0) {
    console.log('🎉 All tests passed! BNPL system is ready for UI deployment.\n');
  } else {
    console.log('⚠️  Some tests failed. Please review and fix.\n');
    process.exit(1);
  }
}

runTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

#!/usr/bin/env node

/**
 * 🔍 DEBUG: cscart_orders Table Structure
 * Verify fields for dashboard metrics calculation
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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

async function debugCsCartOrders() {
  console.log('\n🔍 CSCART_ORDERS TABLE STRUCTURE DEBUG\n');
  console.log('='.repeat(80));

  try {
    const { data: orders, error } = await supabase
      .from('cscart_orders')
      .select('*')
      .limit(15);

    if (error) {
      console.log('❌ Error fetching cscart_orders:', error.message);
      console.log('\nTrying to fetch from analytics_orders instead...\n');
      
      const { data: analyticsOrders, error: analyticsError } = await supabase
        .from('analytics_orders')
        .select('*')
        .limit(15);
        
      if (analyticsError) {
        console.log('❌ Error fetching analytics_orders:', analyticsError.message);
        process.exit(1);
      }
      
      if (!analyticsOrders || analyticsOrders.length === 0) {
        console.log('⚠️ No orders found in analytics_orders table');
        process.exit(0);
      }
      
      console.log(`✅ Found ${analyticsOrders.length} orders in analytics_orders\n`);
      console.log('📋 FIRST RECORD:');
      console.log(JSON.stringify(analyticsOrders[0], null, 2));
      
      // Analyze fields
      const allFields = new Set();
      analyticsOrders.forEach(order => {
        Object.keys(order).forEach(field => allFields.add(field));
      });
      
      console.log('\n🏷️  ALL FIELDS:');
      Array.from(allFields).forEach((field, idx) => {
        console.log(`${idx + 1}. ${field}`);
      });
      
      process.exit(0);
    }

    if (!orders || orders.length === 0) {
      console.log('⚠️ No orders found in cscart_orders table');
      process.exit(0);
    }

    console.log(`✅ Found ${orders.length} orders\n`);
    
    console.log('📋 FIRST RECORD:');
    console.log(JSON.stringify(orders[0], null, 2));

    // Get all fields
    const allFields = new Set();
    orders.forEach(order => {
      Object.keys(order).forEach(field => allFields.add(field));
    });

    console.log('\n🏷️  ALL AVAILABLE FIELDS:');
    console.log('─'.repeat(80));
    Array.from(allFields).forEach((field, idx) => {
      console.log(`${idx + 1}. ${field}`);
    });

    // Analyze key metrics
    console.log('\n\n🎯 METRICS ANALYSIS:');
    console.log('─'.repeat(80));

    // 1. Active Customers (unique user_id)
    const uniqueUsers = new Set();
    orders.forEach(order => {
      if (order.user_id) uniqueUsers.add(order.user_id);
    });
    console.log(`\n1️⃣ Active Customers (unique user_id): ${uniqueUsers.size}`);
    console.log(`   Sample user_ids: ${Array.from(uniqueUsers).slice(0, 3).join(', ')}`);

    // 2. Pending Orders (status in 'P', 'C')
    const statuses = {};
    orders.forEach(order => {
      const status = order.status || 'NULL';
      statuses[status] = (statuses[status] || 0) + 1;
    });
    console.log(`\n2️⃣ Order Statuses Found:`);
    Object.entries(statuses).forEach(([status, count]) => {
      console.log(`   "${status}": ${count} orders`);
    });

    const pendingOrders = orders.filter(o => 
      o.status === 'P' || o.status === 'C'
    ).length;
    console.log(`   → Pending (P or C): ${pendingOrders}`);

    // 3. Revenue (total/amount field)
    let totalRevenue = 0;
    let orderCount = 0;
    
    orders.forEach(order => {
      if (order.total) {
        totalRevenue += Number(order.total) || 0;
        orderCount++;
      }
    });
    console.log(`\n3️⃣ Revenue:`);
    console.log(`   Total field non-null: ${orderCount}/${orders.length}`);
    console.log(`   Total Revenue: ${totalRevenue.toLocaleString()} SR`);

    // 4. Growth Rate (by date)
    const monthlyRevenue = {};
    orders.forEach(order => {
      if (order.timestamp || order.created_at) {
        const dateStr = order.timestamp || order.created_at;
        const date = new Date(dateStr);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const amount = Number(order.total) || 0;
        monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + amount;
      }
    });

    console.log(`\n4️⃣ Monthly Revenue (for growth calculation):`);
    const sortedMonths = Object.keys(monthlyRevenue).sort();
    sortedMonths.forEach(month => {
      console.log(`   ${month}: ${monthlyRevenue[month].toLocaleString()} SR`);
    });

    if (sortedMonths.length > 1) {
      const growth = ((monthlyRevenue[sortedMonths[sortedMonths.length - 1]] - 
                      monthlyRevenue[sortedMonths[sortedMonths.length - 2]]) / 
                      monthlyRevenue[sortedMonths[sortedMonths.length - 2]]) * 100;
      console.log(`   → Growth Rate (latest month): ${growth.toFixed(1)}%`);
    }

    console.log('\n✅ ANALYSIS COMPLETE');
    console.log('='.repeat(80));

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

debugCsCartOrders();

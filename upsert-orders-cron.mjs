// Local cron job: Automatically upsert new orders every 5 minutes
// Run: npm run upsert:orders:watch

import cron from "node-cron";
import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

// Read .env.local
const envPath = path.resolve(".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const envLines = envContent.split("\n");

const env = {};
envLines.forEach((line) => {
  if (line.trim() && !line.startsWith("#")) {
    const [key, ...valueParts] = line.split("=");
    env[key.trim()] = valueParts.join("=").trim();
  }
});

const SUPABASE_URL = env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const CSCART_ORDERS_URL = env.CSCART_ORDERS_URL;
const CSCART_USERNAME = env.CSCART_USERNAME;
const CSCART_API_KEY = env.CSCART_API_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
let executionCount = 0;

async function syncOrders() {
  executionCount++;
  const timestamp = new Date().toLocaleString();
  console.log(`\n📡 [Execution #${executionCount}] ${timestamp} - Syncing orders...`);

  try {
    // Fetch existing order IDs
    const { data: existingOrders } = await supabase
      .from("cscart_orders")
      .select("order_id")
      .limit(10000);

    const existingOrderIds = new Set(existingOrders.map((o) => String(o.order_id)));

    // Fetch from CS-Cart
    const basicAuth = btoa(`${CSCART_USERNAME}:${CSCART_API_KEY}`);
    const csCartUrl = new URL(CSCART_ORDERS_URL);
    csCartUrl.searchParams.set("items_per_page", "100");
    csCartUrl.searchParams.set("page", "1");

    const csRes = await fetch(csCartUrl.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${basicAuth}`,
      },
    });

    if (!csRes.ok) {
      const text = await csRes.text();
      console.error(`   ❌ CS-Cart API error: ${csRes.status}`);
      return;
    }

    const csData = await csRes.json();
    const allCSOrders = csData.orders || [];

    // Find new orders
    const newOrders = allCSOrders.filter((o) => !existingOrderIds.has(String(o.order_id)));

    if (newOrders.length === 0) {
      console.log(`   ✅ No new orders. Database has ${existingOrderIds.size} orders.`);
      return;
    }

    // Transform
    const transformedOrders = newOrders.map((order) => ({
      order_id: String(order.order_id),
      issuer_id: order.issuer_id ? String(order.issuer_id) : null,
      user_id: order.user_id ? String(order.user_id) : null,
      is_parent_order: order.is_parent_order === "Y" || order.is_parent_order === true,
      parent_order_id: order.parent_order_id ? String(order.parent_order_id) : null,
      company_id: order.company_id ? String(order.company_id) : null,
      company: null,
      timestamp: order.timestamp
        ? new Date(parseInt(String(order.timestamp)) * 1000).toISOString()
        : new Date(order.timestamp).toISOString(),
      firstname: order.firstname || null,
      lastname: order.lastname || null,
      email: order.email || null,
      phone: order.phone || null,
      status: order.status || null,
      total: order.total ? parseFloat(String(order.total)) : null,
      issuer_name: order.issuer_name || null,
      issuer_email: order.issuer_email || null,
      status_name: order.status_name || null,
      cs_cart_user_id: order.cs_cart_user_id || null,
    }));

    // UPSERT
    const { error: upsertError } = await supabase
      .from("cscart_orders")
      .upsert(transformedOrders, { onConflict: "order_id" });

    if (upsertError) {
      console.error(`   ❌ Upsert error: ${upsertError.message}`);
      return;
    }

    // Get new total
    const { count: totalCount } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact" });

    console.log(
      `   ✅ Added ${newOrders.length} orders. Total in database: ${totalCount}`
    );

    // Show added orders
    newOrders.slice(0, 3).forEach((order, idx) => {
      console.log(
        `      • #${order.order_id} | ${order.firstname || "N/A"} | ${order.status} | ${order.total}`
      );
    });
    if (newOrders.length > 3) {
      console.log(`      ... and ${newOrders.length - 3} more`);
    }
  } catch (err) {
    console.error(`   ❌ Error: ${err.message}`);
  }
}

// Schedule: Every 5 minutes (0, 5, 10, 15, 20, 25... minutes)
console.log("🚀 Starting order sync cronjob...");
console.log("⏱️  Schedule: Every 5 minutes");
console.log("🔗 CS-Cart API: " + CSCART_ORDERS_URL);
console.log("💾 Database: " + SUPABASE_URL);
console.log("\nPress Ctrl+C to stop\n");

const task = cron.schedule("*/5 * * * *", syncOrders, {
  scheduled: true,
  timezone: "UTC",
});

// Run once immediately
syncOrders();

// Handle graceful shutdown
process.on("SIGINT", () => {
  console.log("\n\n🛑 Stopping cron job...");
  task.stop();
  console.log(`✅ Stopped after ${executionCount} executions`);
  process.exit(0);
});

// Fetch real CS-Cart orders and UPSERT new ones to cscart_orders table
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

async function upsertRealOrders() {
  console.log("🔄 UPSERT Real CS-Cart Orders\n");

  try {
    // Step 1: Fetch existing order IDs from Supabase
    console.log("📊 Step 1: Fetching existing order IDs from database...");
    const { data: existingOrders, error: fetchError } = await supabase
      .from("cscart_orders")
      .select("order_id")
      .limit(10000);

    if (fetchError) {
      console.error("❌ Error fetching existing orders:", fetchError.message);
      process.exit(1);
    }

    const existingOrderIds = new Set(existingOrders.map((o) => String(o.order_id)));
    console.log(`   ✅ Found ${existingOrderIds.size} existing orders in database\n`);

    // Step 2: Fetch from CS-Cart API
    console.log("📡 Step 2: Fetching orders from CS-Cart API...");
    const basicAuth = btoa(`${CSCART_USERNAME}:${CSCART_API_KEY}`);

    const csCartUrl = new URL(CSCART_ORDERS_URL);
    csCartUrl.searchParams.set("items_per_page", "100"); // Start with 100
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
      console.error(`❌ CS-Cart API error: ${csRes.status} ${text}`);
      process.exit(1);
    }

    const csData = await csRes.json();
    const allCSOrders = csData.orders || [];
    console.log(`   ✅ Fetched ${allCSOrders.length} total orders from CS-Cart\n`);

    // Step 3: Filter new orders (not in database)
    console.log("🔍 Step 3: Finding new orders...");
    const newOrders = allCSOrders.filter((o) => !existingOrderIds.has(String(o.order_id)));
    console.log(`   Found ${newOrders.length} new orders to add\n`);

    if (newOrders.length === 0) {
      console.log("ℹ️  No new orders to sync. All orders already in database.");
      process.exit(0);
    }

    // Step 4: Show first 5 new orders
    console.log("📋 Sample of new orders (first 5):");
    newOrders.slice(0, 5).forEach((order, idx) => {
      console.log(
        `   ${idx + 1}. Order #${order.order_id} | ${order.firstname} ${order.lastname} | Status: ${order.status} | Total: ${order.total}`
      );
    });
    console.log();

    // Step 5: Transform orders to Supabase schema
    console.log(`🔄 Step 4: Transforming ${newOrders.length} orders to Supabase schema...`);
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

    console.log("   ✅ Transformed successfully\n");

    // Step 6: UPSERT into Supabase
    console.log(`💾 Step 5: Upserting ${transformedOrders.length} orders into database...`);
    const { data, error: upsertError, status } = await supabase
      .from("cscart_orders")
      .upsert(transformedOrders, { onConflict: "order_id" });

    if (upsertError) {
      console.error(`❌ Upsert error: ${upsertError.message}`);
      console.error(`   Code: ${upsertError.code}`);
      console.error(`   Details: ${upsertError.details}`);
      process.exit(1);
    }

    console.log(`   ✅ UPSERT successful (Status: ${status})\n`);

    // Step 7: Verify by fetching new count
    console.log("✅ Step 6: Verifying insertion...");
    const { count: totalCount } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact" });

    const { count: newCount } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact" })
      .gte("created_at", new Date(Date.now() - 60000).toISOString()); // Last 60 seconds

    console.log(`   Total orders in database: ${totalCount}`);
    console.log(`   Orders added in last 60s: ${newCount}\n`);

    // Step 8: Show summary
    console.log("========================================");
    console.log("✅ UPSERT COMPLETE");
    console.log("========================================");
    console.log(`Orders added: ${transformedOrders.length}`);
    console.log(`Total in database now: ${totalCount}`);
    console.log(`Status: Ready for sync\n`);

    // Step 9: Show sample of added orders
    const { data: recentOrders } = await supabase
      .from("cscart_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5);

    console.log("📊 5 Most Recent Orders in Database:");
    recentOrders.forEach((order, idx) => {
      console.log(
        `   ${idx + 1}. #${order.order_id} | ${order.firstname} ${order.lastname} | ${order.status} | ${order.total} | Added: ${new Date(order.created_at).toLocaleString()}`
      );
    });
  } catch (err) {
    console.error("❌ Error:", err.message);
    process.exit(1);
  }
}

upsertRealOrders();

// supabase/functions/scheduled-cs-cart-sync/index.ts
// @ts-nocheck - Deno runtime (Supabase Edge Function)
/**
 * Scheduled CS-Cart Sync
 * Runs every 5 minutes via Supabase cron
 * Fetches orders from CS-Cart and syncs to cscart_orders table
 * Triggers realtime broadcast to all connected clients
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const CS_CART_URL = Deno.env.get("CSCART_ORDERS_URL") || "https://dhyafatech-uat.nazeel.net/api/orders";
const CS_CART_USERNAME = Deno.env.get("CSCART_USERNAME") || "";
const CS_CART_API_KEY = Deno.env.get("CSCART_API_KEY") || "";

const supabase = createClient(SUPABASE_URL!, SERVICE_ROLE_KEY!);

interface CSOrder {
  order_id: string;
  issuer_id?: string | null;
  user_id?: string;
  is_parent_order?: string;
  parent_order_id?: string;
  company_id?: string;
  timestamp?: string | number;
  firstname?: string;
  lastname?: string;
  email?: string;
  phone?: string;
  status?: string;
  total?: string | number;
}

Deno.serve(async (req: Request) => {
  const startTime = Date.now();

  try {
    console.log(`[${new Date().toISOString()}] 🔄 Scheduled CS-Cart sync triggered`);

    // Step 1: Fetch from CS-Cart
    const csCartUrl = new URL(CS_CART_URL);
    csCartUrl.searchParams.set("items_per_page", "1000");
    csCartUrl.searchParams.set("page", "1");

    const basicAuth = btoa(`${CS_CART_USERNAME}:${CS_CART_API_KEY}`);

    const csRes = await fetch(csCartUrl.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${basicAuth}`,
      },
    });

    if (!csRes.ok) {
      const msg = `CS-Cart API error: ${csRes.status}`;
      console.error(msg);
      return new Response(
        JSON.stringify({ success: false, error: msg, timestamp: new Date().toISOString() }),
        { status: 503, headers: { "Content-Type": "application/json" } }
      );
    }

    const csData = await csRes.json();
    const orders: CSOrder[] = csData.orders || [];

    if (orders.length === 0) {
      console.warn("⚠️  No orders found in CS-Cart");
      return new Response(
        JSON.stringify({ success: true, synced: 0, timestamp: new Date().toISOString() }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    console.log(`📡 Fetched ${orders.length} orders from CS-Cart`);

    // Step 2: Transform
    const transformedOrders = orders.map((order) => ({
      order_id: String(order.order_id),
      issuer_id: order.issuer_id ? String(order.issuer_id) : null,
      user_id: order.user_id ? String(order.user_id) : null,
      is_parent_order: order.is_parent_order === "Y",
      parent_order_id: order.parent_order_id ? String(order.parent_order_id) : null,
      company_id: order.company_id ? String(order.company_id) : null,
      company: null,
      timestamp: order.timestamp
        ? new Date(parseInt(String(order.timestamp)) * 1000).toISOString()
        : null,
      firstname: order.firstname || null,
      lastname: order.lastname || null,
      email: order.email || null,
      phone: order.phone || null,
      status: order.status || null,
      total: order.total ? parseFloat(String(order.total)) : null,
      issuer_name: null,
      issuer_email: null,
      status_name: null,
    }));

    // Step 3: Upsert to database (triggers broadcast automatically)
    const { error: upsertError } = await supabase
      .from("cscart_orders")
      .upsert(transformedOrders, { onConflict: "order_id" });

    if (upsertError) {
      console.error(`Upsert failed: ${upsertError.message}`);
      return new Response(
        JSON.stringify({ success: false, error: upsertError.message, timestamp: new Date().toISOString() }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const duration = Date.now() - startTime;
    console.log(`✅ Sync completed: ${transformedOrders.length} orders in ${duration}ms`);

    // Get stats
    const { count: totalOrders } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact" });

    return new Response(
      JSON.stringify({
        success: true,
        synced: transformedOrders.length,
        total_orders: totalOrders,
        duration_ms: duration,
        timestamp: new Date().toISOString(),
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Scheduled sync error:", err);
    return new Response(
      JSON.stringify({
        success: false,
        error: String(err),
        timestamp: new Date().toISOString(),
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

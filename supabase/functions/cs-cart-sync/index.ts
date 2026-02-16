// @ts-nocheck - Deno runtime (Supabase Edge Function)
// supabase/functions/cs-cart-sync/index.ts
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
  try {
    console.log("🔄 CS-Cart Sync Started");

    // Fetch from CS-Cart API
    const csCartUrl = new URL(CS_CART_URL);
    csCartUrl.searchParams.set("items_per_page", "1000");
    csCartUrl.searchParams.set("page", "1");

    console.log(`📡 Fetching from CS-Cart: ${csCartUrl.toString()}`);

    // Build Basic Auth header
    const basicAuth = btoa(`${CS_CART_USERNAME}:${CS_CART_API_KEY}`);

    const csRes = await fetch(csCartUrl.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${basicAuth}`,
      },
    });

    if (!csRes.ok) {
      const text = await csRes.text();
      console.error(`CS-Cart API error: ${csRes.status} ${text}`);
      return new Response(
        JSON.stringify({ error: `CS-Cart API error: ${csRes.status}`, body: text }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      );
    }

    const csData = await csRes.json();
    const orders: CSOrder[] = csData.orders || [];

    console.log(`✅ Fetched ${orders.length} orders from CS-Cart`);

    if (orders.length === 0) {
      return new Response(JSON.stringify({ success: true, synced: 0, message: "No orders to sync" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Transform orders to Supabase schema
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

    console.log(`🔄 Upserting ${transformedOrders.length} orders...`);

    // Upsert into cscart_orders table
    const { error, data } = await supabase
      .from("cscart_orders")
      .upsert(transformedOrders, { onConflict: "order_id" });

    if (error) {
      console.error(`Supabase upsert error: ${error.message}`);
      return new Response(JSON.stringify({ error: error.message, code: error.code }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    console.log(`✅ Successfully synced ${transformedOrders.length} orders`);

    // Get statistics
    const { count: totalOrders } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact" });

    const { count: todayOrders } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact" })
      .gte("created_at", `${new Date().toISOString().split("T")[0]}T00:00:00Z`);

    return new Response(
      JSON.stringify({
        success: true,
        synced: transformedOrders.length,
        total_orders: totalOrders,
        today_orders: todayOrders,
        message: `Synced ${transformedOrders.length} orders. Database now has ${totalOrders} total orders.`,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("cs-cart-sync error:", err);
    return new Response(JSON.stringify({ error: String(err), type: err.constructor.name }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});

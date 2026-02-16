// Debug script to test cscart_orders UPSERT
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ Missing Supabase credentials");
  console.log("VITE_SUPABASE_URL:", SUPABASE_URL ? "✓ Set" : "✗ Missing");
  console.log("SUPABASE_SERVICE_ROLE_KEY:", SERVICE_ROLE_KEY ? "✓ Set" : "✗ Missing");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testUpsert() {
  console.log("🧪 Testing cscart_orders UPSERT...\n");

  // Test data
  const testOrder = {
    order_id: "test-" + Date.now(),
    user_id: "1234",
    status: "P",
    total: 1500.00,
    firstname: "Test",
    lastname: "User",
    email: "test@example.com",
    phone: "123456789",
    timestamp: new Date().toISOString(),
    company_id: null,
    issuer_id: null,
  };

  console.log("📝 Test order:", testOrder);
  console.log("\n🔄 Attempting UPSERT...\n");

  try {
    // Attempt 1: Standard upsert with onConflict
    console.log("Attempt 1: Using onConflict property");
    const { data: data1, error: error1 } = await supabase
      .from("cscart_orders")
      .upsert([testOrder], { onConflict: "order_id" });

    if (error1) {
      console.error("❌ Error:", error1.message);
      console.error("   Code:", error1.code);
      console.error("   Details:", error1.details);
    } else {
      console.log("✅ Success! Inserted:", data1);
    }
  } catch (err: any) {
    console.error("❌ Catch block error:", err.message);
  }

  console.log("\n---\n");

  try {
    // Attempt 2: Check if table exists and is accessible
    console.log("Attempt 2: Testing table access with simple SELECT");
    const { data: checkData, error: checkError, count } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact" })
      .limit(1);

    if (checkError) {
      console.error("❌ SELECT Error:", checkError.message);
      console.error("   Code:", checkError.code);
    } else {
      console.log("✅ Table accessible! Row count:", count);
      console.log("   Sample data:", checkData?.[0]);
    }
  } catch (err: any) {
    console.error("❌ Catch block error:", err.message);
  }

  console.log("\n---\n");

  try {
    // Attempt 3: Try INSERT directly (without upsert)
    console.log("Attempt 3: Testing INSERT (without upsert)");
    const testInsert = {
      order_id: "insert-" + Date.now(),
      user_id: "5678",
      status: "O",
      total: 2000.00,
      firstname: "Insert",
      lastname: "Test",
      email: "insert@example.com",
      phone: "987654321",
      timestamp: new Date().toISOString(),
    };

    const { data: insertData, error: insertError } = await supabase
      .from("cscart_orders")
      .insert([testInsert]);

    if (insertError) {
      console.error("❌ INSERT Error:", insertError.message);
      console.error("   Code:", insertError.code);
      console.error("   Details:", insertError.details);
    } else {
      console.log("✅ INSERT Success!");
      console.log("   Data:", insertData);
    }
  } catch (err: any) {
    console.error("❌ Catch block error:", err.message);
  }

  console.log("\n---\n");

  try {
    // Attempt 4: Check RLS policies
    console.log("Attempt 4: Checking RLS policy info");
    const { data: rls, error: rlsError } = await supabase
      .from("cscart_orders")
      .select("*", { count: "exact", head: true });

    if (rlsError) {
      console.error("❌ RLS might be blocking:", rlsError.message);
    } else {
      console.log("✅ RLS appears to allow reads");
    }
  } catch (err: any) {
    console.error("❌ Catch block error:", err.message);
  }
}

testUpsert();

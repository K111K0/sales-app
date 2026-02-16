import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

// Read .env.local file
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

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testUpsertVerify() {
  console.log("🔍 Verifying UPSERT with data retrieval\n");

  const testOrderId = "verify-" + Date.now();

  // 1. Insert using UPSERT
  console.log("1️⃣ Inserting order via UPSERT...");
  const { data: upsertData, error: upsertError, status: upsertStatus } = await supabase
    .from("cscart_orders")
    .upsert(
      [{
        order_id: testOrderId,
        user_id: "1234",
        status: "P",
        total: 1500.0,
        firstname: "Test",
        lastname: "User",
        email: "test@example.com",
        phone: "123456789",
        timestamp: new Date().toISOString(),
      }],
      { onConflict: "order_id" }
    );

  console.log("   Status:", upsertStatus);
  console.log("   Data:", upsertData);
  if (upsertError) {
    console.error("   Error:", upsertError.message);
  } else {
    console.log("   ✅ Inserted");
  }

  // Wait a moment
  await new Promise(r => setTimeout(r, 500));

  // 2. Retrieve the inserted record
  console.log("\n2️⃣ Retrieving inserted order...");
  const { data: selectData, error: selectError } = await supabase
    .from("cscart_orders")
    .select("*")
    .eq("order_id", testOrderId);

  if (selectError) {
    console.error("   ❌ Error:", selectError.message);
  } else {
    console.log("   ✅ Found:", selectData?.length, "record(s)");
    if (selectData && selectData.length > 0) {
      console.log("   Data:", JSON.stringify(selectData[0], null, 2));
    }
  }

  // 3. Test UPSERT with full object (all fields from table schema)
  console.log("\n3️⃣ Test UPSERT with all fields...");
  const fullOrder = {
    order_id: "fulltest-" + Date.now(),
    issuer_id: "999",
    user_id: "5678",
    is_parent_order: false,
    parent_order_id: null,
    company_id: "1",
    company: null,
    timestamp: new Date().toISOString(),
    firstname: "Full",
    lastname: "Test",
    email: "full@test.com",
    phone: "999999999",
    status: "O",
    total: 2500.0,
    issuer_name: "Test Issuer",
    issuer_email: "issuer@test.com",
    status_name: null,
    cs_cart_user_id: null,
  };

  const { data: fullData, error: fullError, status: fullStatus } = await supabase
    .from("cscart_orders")
    .upsert([fullOrder], { onConflict: "order_id" });

  console.log("   Status:", fullStatus);
  console.log("   Data:", fullData);
  if (fullError) {
    console.error("   Error:", fullError.message);
    console.error("   Code:", fullError.code);
    console.error("   Details:", fullError.details);
  } else {
    console.log("   ✅ Inserted with full schema");
  }

  // 4. Test batch UPSERT like the Edge Function does
  console.log("\n4️⃣ Test batch UPSERT (like Edge Function)...");
  const batch = [
    {
      order_id: "batch-1-" + Date.now(),
      user_id: "100",
      status: "P",
      total: 100.0,
      firstname: "Batch 1",
      lastname: "Test",
      email: "b1@test.com",
      phone: "111",
    },
    {
      order_id: "batch-2-" + Date.now(),
      user_id: "200",
      status: "C",
      total: 200.0,
      firstname: "Batch 2",
      lastname: "Test",
      email: "b2@test.com",
      phone: "222",
    },
  ];

  const { data: batchData, error: batchError, status: batchStatus } = await supabase
    .from("cscart_orders")
    .upsert(batch, { onConflict: "order_id" });

  console.log("   Status:", batchStatus);
  console.log("   Data returned:", batchData?.length || 0, "records");
  if (batchError) {
    console.error("   Error:", batchError.message);
    console.error("   Code:", batchError.code);
  } else {
    console.log("   ✅ Batch inserted");
  }

  // Verify batch
  await new Promise(r => setTimeout(r, 500));
  const { data: batchCheck } = await supabase
    .from("cscart_orders")
    .select("*")
    .in("firstname", ["Batch 1", "Batch 2"]);

  console.log("   Verified:", batchCheck?.length || 0, "records exist in DB");
}

testUpsertVerify().catch(console.error);

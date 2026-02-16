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

console.log("📋 Environment loaded:");
console.log("   VITE_SUPABASE_URL:", SUPABASE_URL ? "✓ Set" : "✗ Missing");
console.log(
  "   SUPABASE_SERVICE_ROLE_KEY:",
  SERVICE_ROLE_KEY ? "✓ Set (length: " + SERVICE_ROLE_KEY.length + ")" : "✗ Missing"
);

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ Missing credentials");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function testUpsert() {
  console.log("\n🧪 Testing cscart_orders UPSERT\n");

  // Test data - exactly mimicking CS-Cart structure
  const testOrder = {
    order_id: "test-" + Date.now(),
    user_id: "1234",
    status: "P",
    total: 1500.0,
    firstname: "Test",
    lastname: "User",
    email: "test@example.com",
    phone: "123456789",
    timestamp: new Date().toISOString(),
    company_id: null,
    issuer_id: null,
  };

  console.log("📝 Test order object:");
  console.log(JSON.stringify(testOrder, null, 2));

  console.log("\n🔄 Testing UPSERT with onConflict: 'order_id'...\n");

  try {
    const { data, error, status } = await supabase
      .from("cscart_orders")
      .upsert([testOrder], { onConflict: "order_id" });

    console.log("Response Status:", status);
    console.log("Response Data:", data);

    if (error) {
      console.error("❌ UPSERT Error:");
      console.error("   Message:", error.message);
      console.error("   Code:", error.code);
      console.error("   Details:", error.details);
      console.error("   Hint:", error.hint);
      console.error("   Full error object:", JSON.stringify(error, null, 2));
    } else {
      console.log("✅ UPSERT Success!", data);
    }
  } catch (err) {
    console.error("❌ Caught exception:");
    console.error("   Type:", err.constructor.name);
    console.error("   Message:", err.message);
    console.error("   Stack:", err.stack);
  }

  console.log("\n---\n");

  // Test 2: Check table schema
  console.log("📊 Checking table schema...\n");
  try {
    const { data: schemaData, error: schemaError } = await supabase
      .rpc("get_table_schema", { table_name: "cscart_orders" })
      .single();

    if (schemaError) {
      console.log("   (RPC not available, trying SELECT instead)");

      const { data: sample, error: selectError } = await supabase
        .from("cscart_orders")
        .select("*")
        .limit(1);

      if (selectError) {
        console.error("❌ SELECT Error:", selectError.message);
      } else {
        console.log("✅ Table accessible!");
        if (sample && sample[0]) {
          console.log("   Sample row keys:", Object.keys(sample[0]));
          console.log("   Sample row:", sample[0]);
        }
      }
    } else {
      console.log("Schema info:", schemaData);
    }
  } catch (err) {
    console.error("Error:", err.message);
  }
}

testUpsert().catch(console.error);

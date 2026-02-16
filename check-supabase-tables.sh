#!/bin/bash

# SUPABASE TABLE DIAGNOSTIC SCRIPT
# Scans all tables and shows row counts

echo "🔍 SUPABASE TABLE DIAGNOSTIC"
echo "═══════════════════════════════════════"
echo ""

# Load environment variables from .env.local
if [ -f .env.local ]; then
  export $(cat .env.local | grep -v '^#' | xargs)
fi

# Check if credentials are set
if [ -z "$VITE_SUPABASE_URL" ] || [ -z "$VITE_SUPABASE_ANON_KEY" ]; then
  echo "❌ Supabase credentials not found in .env.local"
  echo "Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY"
  exit 1
fi

SUPABASE_URL="$VITE_SUPABASE_URL"
SUPABASE_KEY="$VITE_SUPABASE_ANON_KEY"

echo "Using Supabase URL: $SUPABASE_URL"
echo ""

# Known tables to check
TABLES=(
  "cscart_orders"
  "cscart_products"
  "cscart_customers"
  "calls_submit"
  "visits"
  "profiles"
  "targets"
  "analytics_quotations"
  "bnpl_orders"
  "bnpl_customers"
  "customers_import"
  "audit_logs"
  "locations"
  "orders"
  "invoices"
  "transactions"
)

echo "📊 Checking ${#TABLES[@]} tables for data..."
echo ""

TOTAL_ROWS=0
TABLES_WITH_DATA=0

for TABLE in "${TABLES[@]}"; do
  RESULT=$(curl -s -X GET \
    "$SUPABASE_URL/rest/v1/$TABLE?select=count()" \
    -H "apikey: $SUPABASE_KEY" \
    -H "Authorization: Bearer $SUPABASE_KEY" \
    -H "Content-Type: application/json" 2>/dev/null)
  
  # Extract count from response
  COUNT=$(echo "$RESULT" | grep -o '"count":[0-9]*' | cut -d: -f2 | head -1)
  
  if [ -z "$COUNT" ]; then
    # Try alternate parsing
    COUNT=$(echo "$RESULT" | head -c 50 | grep -o '[0-9]*' | head -1)
  fi
  
  if [ -z "$COUNT" ]; then
    echo "❌ $TABLE - Error or no access"
  elif [ "$COUNT" -eq 0 ]; then
    echo "⚪ $TABLE - 0 rows"
  else
    echo "✅ $TABLE - $COUNT rows"
    TOTAL_ROWS=$((TOTAL_ROWS + COUNT))
    TABLES_WITH_DATA=$((TABLES_WITH_DATA + 1))
  fi
done

echo ""
echo "═══════════════════════════════════════"
echo "📌 SUMMARY:"
echo "  • Tables with data: $TABLES_WITH_DATA"
echo "  • Total rows across all tables: $TOTAL_ROWS"
echo ""

if [ $TABLES_WITH_DATA -eq 0 ]; then
  echo "⚠️  WARNING: No tables with data found!"
  echo "You may need to run the CS-Cart sync or populate tables manually."
else
  echo "✅ Data found! Check above for details."
fi

echo ""

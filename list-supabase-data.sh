#!/usr/bin/env bash

# Supabase Table Diagnostic - Bash Version
# Lists all tables and shows row counts

# Load environment from .env.local
SUPABASE_URL=""
SUPABASE_KEY=""

if [ -f ".env.local" ]; then
    SUPABASE_URL=$(grep "^VITE_SUPABASE_URL=" .env.local | cut -d'=' -f2-)
    SUPABASE_KEY=$(grep "^VITE_SUPABASE_KEY=" .env.local | cut -d'=' -f2-)
    echo "[OK] Loaded .env.local"
fi

if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_KEY" ]; then
    echo "[ERROR] Supabase credentials not found"
    echo "Please set VITE_SUPABASE_URL and VITE_SUPABASE_KEY in .env.local"
    exit 1
fi

echo "Using Supabase URL: $SUPABASE_URL"
echo ""

# Tables to check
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

echo "Checking ${#TABLES[@]} tables for data..."
echo ""

TOTAL_ROWS=0
TABLES_WITH_DATA=0

for TABLE in "${TABLES[@]}"; do
    # Query table with count
    RESPONSE=$(curl -s -w "\n%{http_code}" \
        -H "apikey: $SUPABASE_KEY" \
        -H "Authorization: Bearer $SUPABASE_KEY" \
        -H "Content-Type: application/json" \
        "$SUPABASE_URL/rest/v1/$TABLE?select=count()")
    
    HTTP_CODE=$(echo "$RESPONSE" | tail -1)
    BODY=$(echo "$RESPONSE" | head -n-1)
    
    if [ "$HTTP_CODE" = "200" ]; then
        COUNT=$(echo "$BODY" | grep -oP '"count":\K[0-9]+' | head -1)
        
        if [ -z "$COUNT" ]; then
            COUNT=0
        fi
        
        if [ "$COUNT" -eq 0 ]; then
            echo "[EMPTY] $TABLE - 0 rows"
        else
            echo "[DATA] $TABLE - $COUNT rows"
            TOTAL_ROWS=$((TOTAL_ROWS + COUNT))
            TABLES_WITH_DATA=$((TABLES_WITH_DATA + 1))
        fi
    else
        echo "[SKIP] $TABLE - HTTP $HTTP_CODE"
    fi
done

echo ""
echo "================================================"
echo "SUMMARY:"
echo "  Tables with data: $TABLES_WITH_DATA"
echo "  Total rows found: $TOTAL_ROWS"
echo ""

if [ "$TABLES_WITH_DATA" -eq 0 ]; then
    echo "[WARNING] No tables with data found!"
    echo "You may need to run the CS-Cart sync or populate tables manually."
else
    echo "[OK] Data found!"
fi

echo ""

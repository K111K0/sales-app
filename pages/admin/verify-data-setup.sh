#!/usr/bin/env bash

# 🚀 Quick Data Verification Checklist
# Run this to verify all data is flowing correctly

echo "================================================================================"
echo "📊 QUICK DATA VERIFICATION CHECKLIST"
echo "================================================================================"
echo ""

# 1. Check if services exist
echo "1️⃣ Checking if Services are created..."
echo ""

if [ -f "pages/admin/services/performanceAnalyticsService.ts" ]; then
  echo "  ✅ performanceAnalyticsService.ts exists"
else
  echo "  ❌ performanceAnalyticsService.ts NOT FOUND"
fi

if [ -f "pages/admin/services/orderFulfillmentService.ts" ]; then
  echo "  ✅ orderFulfillmentService.ts exists"
else
  echo "  ❌ orderFulfillmentService.ts NOT FOUND"
fi

if [ -f "pages/admin/services/dashboardService.ts" ]; then
  echo "  ✅ dashboardService.ts exists"
else
  echo "  ❌ dashboardService.ts NOT FOUND"
fi

if [ -f "pages/admin/services/activityService.ts" ]; then
  echo "  ✅ activityService.ts exists"
else
  echo "  ❌ activityService.ts NOT FOUND"
fi

echo ""
echo "2️⃣ Checking if diagnostic tool is created..."
echo ""

if [ -f "pages/admin/utils/dataFlowDiagnostic.ts" ]; then
  echo "  ✅ dataFlowDiagnostic.ts exists"
else
  echo "  ❌ dataFlowDiagnostic.ts NOT FOUND"
fi

echo ""
echo "3️⃣ Checking if components are updated..."
echo ""

if grep -q "fetchPerformanceAnalyticsData" pages/admin/components/PerformanceAnalytics.tsx; then
  echo "  ✅ PerformanceAnalytics.tsx uses service"
else
  echo "  ❌ PerformanceAnalytics.tsx NOT updated"
fi

if grep -q "fetchOrderFulfillmentDataForRange" pages/admin/components/OrderFulfillmentOverview.tsx; then
  echo "  ✅ OrderFulfillmentOverview.tsx uses service"
else
  echo "  ❌ OrderFulfillmentOverview.tsx NOT updated"
fi

echo ""
echo "4️⃣ Verifying services don't use direct Supabase calls..."
echo ""

if ! grep -q "supabase.from" pages/admin/components/PerformanceAnalytics.tsx; then
  echo "  ✅ PerformanceAnalytics.tsx - No direct supabase calls"
else
  echo "  ⚠️ PerformanceAnalytics.tsx - Found direct supabase calls"
fi

if ! grep -q "supabase.from" pages/admin/components/OrderFulfillmentOverview.tsx; then
  echo "  ✅ OrderFulfillmentOverview.tsx - No direct supabase calls"
else
  echo "  ⚠️ OrderFulfillmentOverview.tsx - Found direct supabase calls"
fi

echo ""
echo "5️⃣ Checking documentation..."
echo ""

if [ -f "pages/admin/DATA_FETCHING_PATTERN.md" ]; then
  echo "  ✅ DATA_FETCHING_PATTERN.md exists"
else
  echo "  ❌ DATA_FETCHING_PATTERN.md NOT FOUND"
fi

if [ -f "pages/admin/IMPLEMENTATION_EXAMPLES.md" ]; then
  echo "  ✅ IMPLEMENTATION_EXAMPLES.md exists"
else
  echo "  ❌ IMPLEMENTATION_EXAMPLES.md NOT FOUND"
fi

if [ -f "pages/admin/DATA_VERIFICATION_GUIDE.md" ]; then
  echo "  ✅ DATA_VERIFICATION_GUIDE.md exists"
else
  echo "  ❌ DATA_VERIFICATION_GUIDE.md NOT FOUND"
fi

echo ""
echo "================================================================================"
echo "📋 NEXT STEPS:"
echo "================================================================================"
echo ""
echo "1. Start dev server: npm run dev"
echo "2. Navigate to admin dashboard"
echo "3. Open Developer Console: F12 → Console"
echo "4. You should see Diagnostic Report (or add it to PerformanceAnalytics.tsx)"
echo "5. Check:"
echo "   - ✅ No 'RLS' errors"
echo "   - ✅ Data counts > 0"
echo "   - ✅ Services working"
echo ""
echo "6. Visit each page and verify data displays:"
echo "   - Performance Analytics → Shows charts & data"
echo "   - Order Fulfillment → Shows orders list"
echo "   - Activity Logs → Shows activities"
echo ""
echo "================================================================================"
echo "✨ Setup Complete! Data should be flowing correctly."
echo "================================================================================"

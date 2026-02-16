# Data Fetching Architecture - Service Pattern

## Overview

All data fetching for the admin dashboard now follows a **centralized service pattern** inspired by `activityService.ts`. This ensures consistency, maintainability, and optimal performance across all pages.

## Services Created

### 1. **activityService.ts** ✅ (Already Exists)
**Purpose:** Activity logs (visits, calls, orders, quotations)  
**Location:** `pages/admin/services/activityService.ts`  
**Usage in:** `ActivityLogsModal.tsx`  
**Tables:** `visits`, `calls_submit`, `cscart_orders`, `analytics_quotations`, `profiles`, `targets`

```tsx
import { fetchAllActivities, subscribeToActivities } from '../services/activityService';

// Fetch once
const activities = await fetchAllActivities();

// Subscribe to real-time updates
const unsubscribe = subscribeToActivities((activities) => {
  updateUI(activities);
});
```

---

### 2. **performanceAnalyticsService.ts** ✅ (New)
**Purpose:** Performance analytics dashboard data  
**Location:** `pages/admin/services/performanceAnalyticsService.ts`  
**Usage in:** `PerformanceAnalytics.tsx` → `analyticsProcessor.ts`  
**Tables:** `calls_submit`, `visits`, `cscart_orders`, `targets`, `analytics_quotations`

```tsx
import { 
  fetchPerformanceAnalyticsData, 
  subscribeToPerformanceAnalyticsData 
} from '../services/performanceAnalyticsService';

// Fetch raw data once on mount
const data = await fetchPerformanceAnalyticsData();
// data = { callsData, visitsData, ordersData, targetsData, quotationsData, fetchedAt }

// Then pass to processor
const processed = processData(
  data.callsData,
  data.visitsData,
  data.ordersData,
  [],
  data.targetsData,
  startDate,
  endDate,
  selectedUser
);

// Subscribe to changes
const unsubscribe = subscribeToPerformanceAnalyticsData((data) => {
  // Reprocess when data changes
});
```

---

### 3. **orderFulfillmentService.ts** ✅ (New)
**Purpose:** Order fulfillment tracking  
**Location:** `pages/admin/services/orderFulfillmentService.ts`  
**Usage in:** `OrderFulfillmentOverview.tsx`  
**Tables:** `cscart_orders`

```tsx
import { 
  fetchOrderFulfillmentData,
  fetchOrderFulfillmentDataForRange,
  subscribeToOrderFulfillmentData
} from '../services/orderFulfillmentService';

// Fetch all orders
const data = await fetchOrderFulfillmentData();

// Or fetch for a specific date range
const data = await fetchOrderFulfillmentDataForRange(startDate, endDate, limit);
// data = { ordersData, fetchedAt }

// Subscribe to changes
const unsubscribe = subscribeToOrderFulfillmentData((data) => {
  updateOrderMetrics(data.ordersData);
});
```

---

### 4. **dashboardService.ts** ✅ (New)
**Purpose:** Comprehensive main dashboard data  
**Location:** `pages/admin/services/dashboardService.ts`  
**Usage in:** `SectionRenderer.tsx`, `App.tsx`  
**Tables:** All tables (calls, visits, orders, targets, quotations, profiles)

```tsx
import { 
  fetchDashboardData,
  subscribeToDashboardData
} from '../services/dashboardService';

// Fetch all dashboard data at once
const data = await fetchDashboardData();
// data = { 
//   callsData, visitsData, ordersData, 
//   targetsData, quotationsData, profilesData, 
//   fetchedAt 
// }

// Subscribe to real-time updates
const unsubscribe = subscribeToDashboardData((data) => {
  recalculateDashboardMetrics(data);
});
```

---

## Pattern Characteristics

### ✅ **Advantages of This Pattern**

1. **Parallel Fetching**: Uses `Promise.all()` to fetch multiple tables concurrently
   ```tsx
   const [result1, result2, result3] = await Promise.all([
     fetch1(),
     fetch2(),
     fetch3()
   );
   ```

2. **Graceful Error Handling**: Each table fetch is wrapped in try-catch, so one error doesn't break others
   ```tsx
   if (callsResult.error) {
     console.warn('Error fetching calls:', error);
   }
   // Continue with other data...
   ```

3. **Separation of Concerns**: Data fetching logic separate from UI components
   - Service = fetching + transformation
   - Component = display + state management
   - Processor = calculations

4. **Real-time Subscriptions**: Optional real-time updates via Postgres Change notifications
   ```tsx
   subscribeToData(() => {
     // Recalculate when source data changes
   });
   ```

5. **Type Safety**: Clear interfaces for data return values
   ```tsx
   export interface AnalyticsRawData {
     callsData: any[];
     visitsData: any[];
     // ...
   }
   ```

6. **Performance**: Raw data fetched once, processed multiple times locally
   - Initial fetch: O(n)
   - Filters/date range changes: O(1) - no API calls

---

## Implementation Flow

### For Performance Analytics (Example)

```
┌─────────────────────────────────────────┐
│  PerformanceAnalytics.tsx               │
│  (Component - State Management)         │
└────────────┬────────────────────────────┘
             │
             ├─ useEffect (mount)
             │     │
             │     ▼
             │  performanceAnalyticsService.fetchPerformanceAnalyticsData()
             │     │
             │     ├─ Promise.all([
             │     │    calls_submit.select(),
             │     │    visits.select(),
             │     │    cscart_orders.select(),
             │     │    targets.select(),
             │     │    analytics_quotations.select()
             │     │ ])
             │     │
             │     ▼
             │  { callsData, visitsData, ... }
             │     │
             │     ▼
             │  setRawData() ◄─── Stored in Component State
             │
             ├─ useMemo (filters change: date range, user)
             │     │
             │     ▼
             │  analyticsProcessor.processData()  ◄─── Local Processing
             │     │
             │     ▼
             │  { callsByAgent, visitsByAgent, ... }
             │     │
             │     ▼
             │  setData() ◄─── Process Result in State
             │
             └─ Render UI with data
```

---

## Migration Checklist

- [x] `performanceAnalyticsService.ts` created
- [x] `PerformanceAnalytics.tsx` updated to use service
- [x] `orderFulfillmentService.ts` created
- [x] `OrderFulfillmentOverview.tsx` updated to use service
- [x] `dashboardService.ts` created
- [ ] `SectionRenderer.tsx` optionally updated to use `dashboardService` (if needed)
- [ ] Future: Apply to any new pages that fetch data

---

## Best Practices

### ✅ DO

```tsx
// ✅ Good: Fetch in service, process in component
const data = await fetchPerformanceAnalyticsData();
setRawData(data);

// Then locally process when filters change
const processed = processData(rawData, filters);

// ✅ Good: Error handling per table
if (callsResult.error) console.warn('calls error');
if (visitsResult.error) console.warn('visits error');
// Continue with other data
```

### ❌ DON'T

```tsx
// ❌ Bad: Data fetching scattered in components
const { data } = await supabase.from('calls_submit').select('*');

// ❌ Bad: Fetching on every filter change
useEffect(() => {
  const data = await supabase.from('calls_submit').select('*');
}, [dateRange, selectedUser]); // Re-fetches unnecessarily

// ❌ Bad: One error breaks everything
const [result1, result2] = await Promise.all([...]);
if (result1.error) throw Error('Critical!'); // Stops execution
```

---

## Environment Requirements

All services require:
- ✅ User authenticated via Supabase
- ✅ RLS policies allowing user to read tables
- ✅ `.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

---

## Future Extensions

### When to Create a New Service

Create a new service when:
1. A new page/dashboard needs multiple table fetches
2. Data fetching logic becomes complex (>100 lines)
3. Real-time updates needed
4. Data shared between multiple components

### Template

```tsx
/**
 * [Feature]Service.ts
 * Fetches data for [Feature]
 */

import { supabase } from '../../../lib/supabase';

export interface [Feature]RawData {
  // Define data structure
}

export const fetch[Feature]Data = async (): Promise<[Feature]RawData | null> => {
  // Implement parallel fetching pattern
};

export const subscribeTo[Feature]Data = (
  callback: (data: [Feature]RawData) => void
): (() => void) => {
  // Implement subscription pattern
};
```

---

## Performance Metrics

### Before (Multiple Sequential Calls)
```
Fetch calls      : ~500ms
Fetch visits     : ~500ms
Fetch orders     : ~500ms
Total           : ~1500ms ❌
```

### After (Parallel Calls)
```
Promise.all([
  Fetch calls    : ~500ms
  Fetch visits   : ~500ms  (concurrent)
  Fetch orders   : ~500ms  (concurrent)
])
Total           : ~500ms ✅
```

**3x Performance Improvement** for initial data load!

---

**Last Updated:** February 2026  
**Pattern Inspired By:** `activityService.ts`  
**Maintained By:** Development Team

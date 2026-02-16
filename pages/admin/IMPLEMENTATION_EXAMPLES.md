## Quick Implementation Examples

### Example 1: Using `performanceAnalyticsService` in a Component

**File: `PerformanceAnalytics.tsx`**

```tsx
import { useState, useEffect, useMemo } from 'react';
import { fetchPerformanceAnalyticsData } from '../services/performanceAnalyticsService';
import { processData } from '../utils/analyticsProcessor';

const PerformanceAnalytics = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawData, setRawData] = useState<any>(null);
  const [processedData, setProcessedData] = useState<any>(null);
  
  // 1️⃣ Fetch raw data ONCE on mount
  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const data = await fetchPerformanceAnalyticsData();
        if (!data) throw new Error('Failed to fetch');
        setRawData(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    
    fetch();
  }, []); // Only run once
  
  // 2️⃣ Reprocess data locally when filters change
  useMemo(() => {
    if (!rawData) return;
    
    const processed = processData(
      rawData.callsData,
      rawData.visitsData,
      rawData.ordersData,
      [],
      rawData.targetsData,
      dateRange.start,
      dateRange.end,
      selectedUser
    );
    
    setProcessedData(processed);
  }, [rawData, dateRange.start, dateRange.end, selectedUser]);
  
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return <div>{/* Render processedData */}</div>;
};
```

---

### Example 2: Using `orderFulfillmentService` with Date Filtering

**File: `OrderFulfillmentOverview.tsx`**

```tsx
import { useState, useEffect } from 'react';
import { fetchOrderFulfillmentDataForRange } from '../services/orderFulfillmentService';

const OrderFulfillmentOverview = () => {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [rangeStart, setRangeStart] = useState<Date>(/* ... */);
  
  const loadOrders = async () => {
    setLoading(true);
    try {
      const rangeEnd = new Date();
      rangeEnd.setHours(23, 59, 59, 999);
      
      // 🔄 Fetch for date range
      const data = await fetchOrderFulfillmentDataForRange(
        rangeStart,
        rangeEnd,
        200 // limit
      );
      
      if (!data) throw new Error('Failed to fetch orders');
      setOrders(data.ordersData);
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    loadOrders();
  }, [rangeStart]); // Refetch when date range changes
  
  return <table>{/* Render orders */}</table>;
};
```

---

### Example 3: Using `activityService` with Real-time Updates

**File: `ActivityLogsModal.tsx`**

```tsx
import { useState, useEffect } from 'react';
import { fetchAllActivities, subscribeToActivities } from '../services/activityService';

const ActivityLogsModal = ({ isOpen, onClose }) => {
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Initial fetch
  const handleRefresh = async () => {
    setLoading(true);
    try {
      const data = await fetchAllActivities();
      setActivities(data);
    } finally {
      setLoading(false);
    }
  };
  
  // Set up real-time subscription
  useEffect(() => {
    handleRefresh();
    
    // 🔄 Subscribe to changes
    const unsubscribe = subscribeToActivities((freshActivities) => {
      setActivities(freshActivities);
    });
    
    return () => unsubscribe(); // Cleanup on unmount
  }, []);
  
  if (!isOpen) return null;
  
  return (
    <div className="modal">
      <button onClick={handleRefresh} disabled={loading}>
        Refresh
      </button>
      {activities.map(activity => (
        <div key={activity.id}>
          {activity.user} - {activity.customer} ({activity.type})
        </div>
      ))}
    </div>
  );
};
```

---

### Example 4: Creating a New Service Following the Pattern

**Template: `myFeatureService.ts`**

```tsx
/**
 * My Feature Service  
 * Fetches data for my new feature
 */

import { supabase } from '../../../lib/supabase';

// 1️⃣ Define return type
export interface MyFeatureRawData {
  table1Data: any[];
  table2Data: any[];
  fetchedAt: number;
}

// 2️⃣ Create main fetch function
export const fetchMyFeatureData = async (): Promise<MyFeatureRawData | null> => {
  try {
    // Check auth
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('fetchMyFeatureData: User not authenticated');
      return null;
    }

    // Fetch in parallel
    const [result1, result2] = await Promise.all([
      supabase.from('table1').select('*').limit(5000),
      supabase.from('table2').select('*').limit(5000)
    ]);

    // Handle errors per table
    if (result1.error) console.warn('Error fetching table1:', result1.error);
    if (result2.error) console.warn('Error fetching table2:', result2.error);

    return {
      table1Data: result1.data || [],
      table2Data: result2.data || [],
      fetchedAt: Date.now()
    };
  } catch (error) {
    console.error('fetchMyFeatureData error:', error);
    return null;
  }
};

// 3️⃣ Create subscription function
export const subscribeToMyFeatureData = (
  callback: (data: MyFeatureRawData) => void
): (() => void) => {
  let unsubscribers: (() => void)[] = [];

  const setupSubscriptions = async () => {
    const sub1 = supabase
      .channel('feature-table1-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'table1' },
        () => {
          void fetchMyFeatureData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    unsubscribers = [
      () => void supabase.removeChannel(sub1)
      // Add more subscriptions as needed
    ];
  };

  void setupSubscriptions();

  return () => {
    unsubscribers.forEach(unsub => unsub());
  };
};
```

---

### Example 5: Error Handling and Retry Logic

```tsx
// Component with retry capability

const MyComponent = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const fetchWithRetry = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await fetchMyFeatureData();
      
      if (!result) {
        throw new Error('No data returned from service');
      }
      
      setData(result);
      setRetryCount(0); // Reset on success
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      
      // Auto-retry up to 3 times
      if (retryCount < 3) {
        setTimeout(() => {
          setRetryCount(prev => prev + 1);
          void fetchWithRetry();
        }, 1000 * (retryCount + 1)); // Exponential backoff
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWithRetry();
  }, []);

  if (loading && !data) return <LoadingSpinner />;
  if (error) return <ErrorAlert message={error} onRetry={fetchWithRetry} />;
  return <DataDisplay data={data} />;
};
```

---

### Example 6: Caching Strategy

```tsx
// Service with optional caching

let dataCache: MyFeatureRawData | null = null;
let cacheTime = 0;
const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes

export const fetchMyFeatureDataWithCache = async (
  useCache = true
): Promise<MyFeatureRawData | null> => {
  // Check cache validity
  if (
    useCache && 
    dataCache && 
    Date.now() - cacheTime < CACHE_DURATION_MS
  ) {
    console.log('Returning cached data');
    return dataCache;
  }

  // Fetch fresh data
  const result = await fetchMyFeatureData();
  
  if (result) {
    dataCache = result;
    cacheTime = Date.now();
  }
  
  return result;
};

// Usage
const data = await fetchMyFeatureDataWithCache(true); // Use cache if available
const freshData = await fetchMyFeatureDataWithCache(false); // Force refresh
```

---

### Comparison: Before vs After

#### ❌ **Before (Scattered in Component)**
```tsx
const MyComponent = () => {
  useEffect(() => {
    // Mixing concerns - fetching + processing + UI state
    const [calls, visits, orders] = await Promise.all([
      supabase.from('calls_submit').select('*'),
      supabase.from('visits').select('*'),
      supabase.from('cscart_orders').select('*')
    ]);
    
    const processed = processData(calls, visits, orders);
    setData(processed);
  }, [dateRange, user]); // ⚠️ Refetches on every filter change!
  
  return <div>{/* UI */}</div>;
};
```

#### ✅ **After (Centralized Service)**
```tsx
// Service
export const fetchAnalyticsData = async () => {
  return await Promise.all([/* ... */]);
};

// Component
const MyComponent = () => {
  const [rawData, setRawData] = useState(null);
  
  // Fetch once
  useEffect(() => {
    fetchAnalyticsData().then(setRawData);
  }, []);
  
  // Process locally
  useMemo(() => {
    if (rawData) setData(processData(rawData, filters));
  }, [rawData, dateRange, user]); // ✅ No refetch!
  
  return <div>{/* UI */}</div>;
};
```

**Benefits:**
- ✅ Service can be reused in multiple components
- ✅ No unnecessary API calls on filter changes
- ✅ Easy to test (mock service)
- ✅ Real-time subscriptions support
- ✅ Consistent error handling

---

## Testing the Services

### Unit Test Example

```tsx
describe('performanceAnalyticsService', () => {
  it('should fetch all tables in parallel', async () => {
    const result = await fetchPerformanceAnalyticsData();
    
    expect(result).toBeDefined();
    expect(result?.callsData).toBeInstanceOf(Array);
    expect(result?.visitsData).toBeInstanceOf(Array);
    expect(result?.ordersData).toBeInstanceOf(Array);
  });

  it('should handle errors gracefully', async () => {
    // Mock Supabase to throw
    jest.mock('../../../lib/supabase');
    
    const result = await fetchPerformanceAnalyticsData();
    expect(result).toBeNull();
  });
});
```

---

**Pattern Created:** February 12, 2026  
**Framework:** React 19 + TypeScript + Supabase  
**Guide Maintained By:** Development Team

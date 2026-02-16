/**
 * Order Fulfillment Service
 * Fetches orders data from Supabase
 * Uses the same parallel-fetch pattern as activityService
 */

import { supabase } from '../../../lib/supabase';

export interface OrderFulfillmentRawData {
  ordersData: any[];
  vendorsData: any[];
  fetchedAt: number;
}

/**
 * Fetch orders data from Supabase for order fulfillment tracking
 * Returns raw order data for processing by OrderFulfillmentOverview
 */
export const fetchOrderFulfillmentData = async (): Promise<OrderFulfillmentRawData | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('fetchOrderFulfillmentData: User not authenticated');
      return null;
    }

    // Fetch orders and vendors in parallel
    const [{ data: ordersData, error: ordersError }, { data: vendorsData, error: vendorsError }] = await Promise.all([
      supabase
        .from('cscart_orders')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(1000),
      supabase
        .from('cscart_vendors_full')
        .select('company_id, company_name')
        .limit(5000)
    ]);

    if (ordersError) {
      console.warn('Error fetching orders:', ordersError);
    }
    if (vendorsError) {
      console.warn('Error fetching vendors:', vendorsError);
    }

    return {
      ordersData: ordersData || [],
      vendorsData: vendorsData || [],
      fetchedAt: Date.now()
    };
  } catch (error) {
    console.error('fetchOrderFulfillmentData error:', error);
    return null;
  }
};

/**
 * Fetch orders data for a specific date range
 * Useful for filtering by date in the component
 */
export const fetchOrderFulfillmentDataForRange = async (
  startDate: Date,
  endDate: Date,
  limit: number = 200
): Promise<OrderFulfillmentRawData | null> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('fetchOrderFulfillmentDataForRange: User not authenticated');
      return null;
    }

    // Fetch orders and vendors in parallel
    const [{ data: ordersData, error: ordersError }, { data: vendorsData, error: vendorsError }] = await Promise.all([
      supabase
        .from('cscart_orders')
        .select('*')
        .gte('timestamp', startDate.toISOString())
        .lte('timestamp', endDate.toISOString())
        .order('timestamp', { ascending: false })
        .limit(limit),
      supabase
        .from('cscart_vendors_full')
        .select('company_id, company_name')
        .limit(5000)
    ]);

    if (ordersError) {
      console.warn('Error fetching orders for range:', ordersError);
    }
    if (vendorsError) {
      console.warn('Error fetching vendors:', vendorsError);
    }

    return {
      ordersData: ordersData || [],
      vendorsData: vendorsData || [],
      fetchedAt: Date.now()
    };
  } catch (error) {
    console.error('fetchOrderFulfillmentDataForRange error:', error);
    return null;
  }
};

/**
 * Subscribe to real-time order fulfillment updates
 * Calls callback whenever orders change
 */
export const subscribeToOrderFulfillmentData = (
  callback: (data: OrderFulfillmentRawData) => void
): (() => void) => {
  let unsubscriber: (() => void) | null = null;

  const setupSubscription = async () => {
    const sub = supabase
      .channel('fulfillment-orders-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'cscart_orders' },
        () => {
          // Trigger refresh
          void fetchOrderFulfillmentData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    unsubscriber = () => void supabase.removeChannel(sub);
  };

  void setupSubscription();

  // Return unsubscribe function
  return () => {
    if (unsubscriber) unsubscriber();
  };
};

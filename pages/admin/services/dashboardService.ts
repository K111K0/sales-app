/**
 * Dashboard Data Service
 * ⚠️ DEPRECATED: Use performanceAnalyticsService instead
 * 
 * This service is maintained for backward compatibility with real-time subscriptions.
 * For new analytics data fetches, directly use performanceAnalyticsService which includes:
 * - Timestamp normalization (ISO, MM/DD/YYYY, DD/MM/YYYY formats)
 * - User profile mapping (user_id → email resolution)
 * - Contract normalization (snake_case → camelCase mapping)
 * 
 * Migration: Replace fetchDashboardData() with fetchPerformanceAnalyticsData() from performanceAnalyticsService
 */

import { supabase } from '../../../lib/supabase';
import type { AnalyticsRawData } from './performanceAnalyticsService';

// Re-export AnalyticsRawData as DashboardRawData for backward compatibility
export type DashboardRawData = AnalyticsRawData;

/**
 * Fetch all dashboard data from Supabase
 * ⚠️ DEPRECATED: Use performanceAnalyticsService.fetchPerformanceAnalyticsData() instead
 * 
 * This function delegates to performanceAnalyticsService which provides:
 * - Multiple timestamp format handling (ISO, MM/DD/YYYY, DD/MM/YYYY)
 * - User/profile ID resolution to email addresses
 * - Field name mapping to analytics contracts
 */
export const fetchDashboardData = async (): Promise<DashboardRawData | null> => {
  console.warn(
  '[Deprecation Warning] dashboardService.fetchDashboardData is deprecated. '
    + 'Use performanceAnalyticsService.fetchPerformanceAnalyticsData() instead.'
  );

  try {
    // Delegate to performanceAnalyticsService for normalized, deduplicated data fetch
    const { fetchPerformanceAnalyticsData } = await import('./performanceAnalyticsService');
    return await fetchPerformanceAnalyticsData();
  } catch (error) {
    console.error('dashboardService.fetchDashboardData error:', error);
    return null;
  }
};

/**
 * Subscribe to real-time dashboard data updates
 * Recalculates dashboard metrics when any source data changes
 */
export const subscribeToDashboardData = (
  callback: (data: DashboardRawData) => void
): (() => void) => {
  let unsubscribers: (() => void)[] = [];

  const setupSubscriptions = async () => {
    // Subscribe to calls changes
    const callsSub = supabase
      .channel('dashboard-calls-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'calls_submit' },
        () => {
          void fetchDashboardData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    // Subscribe to visits changes
    const visitsSub = supabase
      .channel('dashboard-visits-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'visits' },
        () => {
          void fetchDashboardData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    // Subscribe to orders changes
    const ordersSub = supabase
      .channel('dashboard-orders-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'cscart_orders' },
        () => {
          void fetchDashboardData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    // Subscribe to targets changes
    const targetsSub = supabase
      .channel('dashboard-targets-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'targets' },
        () => {
          void fetchDashboardData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    // Subscribe to quotations changes
    const quotationsSub = supabase
      .channel('dashboard-quotations-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'analytics_quotations' },
        () => {
          void fetchDashboardData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    // Subscribe to profiles changes
    const profilesSub = supabase
      .channel('dashboard-profiles-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          void fetchDashboardData().then(data => {
            if (data) callback(data);
          });
        }
      )
      .subscribe();

    unsubscribers = [
      () => void supabase.removeChannel(callsSub),
      () => void supabase.removeChannel(visitsSub),
      () => void supabase.removeChannel(ordersSub),
      () => void supabase.removeChannel(targetsSub),
      () => void supabase.removeChannel(quotationsSub),
      () => void supabase.removeChannel(profilesSub)
    ];
  };

  void setupSubscriptions();

  // Return unsubscribe function
  return () => {
    unsubscribers.forEach(unsub => unsub());
  };
};

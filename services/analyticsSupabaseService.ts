// Deprecated: analytics_* tables removed (except analytics_quotations).
// This stub keeps imports from older code from crashing but returns empty data.
export const fetchAnalyticsFromSupabase = async () => {
  console.warn('[analyticsSupabaseService] disabled: analytics tables removed.');
  return {
    visits: [],
    calls: [],
    orders: [],
    quotations: [],
    targets: [],
    tracking: []
  };
};

export const addToAnalytics = async () => {
  console.warn('[analyticsSupabaseService] addToAnalytics is disabled.');
  return { success: false, error: 'Analytics tables removed' };
};

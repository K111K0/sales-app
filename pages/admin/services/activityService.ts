/**
 * Activity Service
 * Fetches real activities from Supabase for the Activity Logs Modal
 * Combines visits, calls, orders, and quotations into a unified activity stream
 */

import { supabase } from '../../../lib/supabase';

export interface ActivityData {
  type: 'order' | 'visit' | 'call' | 'quotation';
  user: string;
  issuerId?: string;
  issuer_email?: string;
  firstname?: string;
  lastname?: string;
  userId?: string;
  customer: string;
  customerId?: string;
  timestamp: Date;
  displayTime: string;
  amount?: number;
  rawData: Record<string, any>;
  userDisplayName?: string;
  userData?: Record<string, any>;
  customerData?: Record<string, any>;
}

const formatRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isUuidLike = (value: unknown): boolean => uuidRegex.test(String(value || '').trim());

const parseTimestamp = (value: unknown): Date => {
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!isNaN(parsed)) return new Date(parsed);
  }
  return new Date();
};

const normalize = (value: unknown) => String(value || '').trim().toLowerCase();

type ProfileRow = {
  id: string;
  full_name?: string | null;
  email?: string | null;
};

type TargetRow = {
  email?: string | null;
  user_name?: string | null;
  Name?: string | null;
};

/**
 * Fetch all activities from Supabase - visits, calls, orders, quotations
 * Returns activities in reverse chronological order (newest first)
 */
export const fetchAllActivities = async (): Promise<ActivityData[]> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('fetchAllActivities: User not authenticated');
      return [];
    }

    const activities: ActivityData[] = [];

    // Preload profile names to avoid showing raw UUIDs in UI.
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .limit(5000);

    // Preload CS-Cart admin users for direct issuer name lookup
    const { data: csCartAdminUsers, error: csCartError } = await supabase
      .from('cs_cart_admin_users')
      .select('cs_cart_user_id, first_name, last_name, email')
      .limit(5000);

    if (csCartError) {
      console.error('🔴 ERROR fetching cs_cart_admin_users:', csCartError);
    }

    const [{ data: targets }, { data: vendors }] = await Promise.all([
      supabase.from('targets').select('email, Name').limit(5000),
      supabase.from('cscart_vendors_full').select('company_id, company_name').limit(5000)
    ]);

    const profilesById = new Map<string, ProfileRow>();
    const profilesByEmail = new Map<string, ProfileRow>();
    const nameByEmail = new Map<string, string>();
    const nameByAlias = new Map<string, string>();

    // Map vendor company_ids to their names
    const vendorNames = new Map<string, string>();
    (vendors || []).forEach((vendor: any) => {
      const companyId = String(vendor?.company_id || '').trim();
      const companyName = String(vendor?.company_name || '').trim();
      if (companyId && companyName) {
        vendorNames.set(companyId, companyName);
      }
    });

    console.log('🔍 DEBUG: Vendors Loaded:', {
      count: vendors?.length || 0,
      mapSize: vendorNames.size,
      sample: Array.from(vendorNames.entries()).slice(0, 5)
    });

    // Map CS-Cart user IDs to their names for direct issuer lookup
    const csCartUserNames = new Map<string, string>();
    (csCartAdminUsers || []).forEach((user: any) => {
      const userId = String(user?.cs_cart_user_id || '').trim();
      const firstName = String(user?.first_name || '').trim();
      const lastName = String(user?.last_name || '').trim();
      if (userId && firstName) {
        csCartUserNames.set(userId, lastName ? `${firstName} ${lastName}` : firstName);
      }
    });
    
    console.log('🔍 DEBUG: CS-Cart Admin Users Loaded:', {
      count: csCartAdminUsers?.length || 0,
      error: csCartError ? csCartError.message : 'none',
      mapSize: csCartUserNames.size,
      sample: Array.from(csCartUserNames.entries()).slice(0, 5)
    });
    
    // Log if no data and no error (likely RLS issue)
    if (!csCartAdminUsers || csCartAdminUsers.length === 0) {
      console.warn('⚠️ WARNING: cs_cart_admin_users table returned 0 rows. Check RLS policies or table permissions.');
    }

    (profiles || []).forEach((p: any) => {
      const id = String(p?.id || '').trim();
      if (id) profilesById.set(id, p);

      const email = normalize(p?.email);
      if (email) profilesByEmail.set(email, p);

      const profileName = String(p?.full_name || '').trim();
      if (email && profileName) {
        nameByEmail.set(email, profileName);
        const local = email.split('@')[0];
        if (local) nameByAlias.set(local, profileName);
      }
    });

    const registerTargetName = (row: TargetRow) => {
      const email = normalize(row?.email);
      const name = String(row?.user_name || row?.Name || '').trim();
      if (!email || !name) return;

      if (!nameByEmail.has(email)) nameByEmail.set(email, name);
      const local = email.split('@')[0];
      if (local && !nameByAlias.has(local)) nameByAlias.set(local, name);
    };

    (targets || []).forEach((row: any) => registerTargetName(row));
  

    const resolveUserDisplay = (userId?: unknown, emailOrUser?: unknown, explicitName?: unknown) => {
      const directName = String(explicitName || '').trim();
      if (directName && !isUuidLike(directName)) return directName;

      const id = String(userId || '').trim();
      if (id) {
        const profile = profilesById.get(id);
        if (profile?.full_name) return profile.full_name;
        if (profile?.email) return String(profile.email);
      }

      const normalizedEmail = normalize(emailOrUser);
      if (normalizedEmail) {
        const profile = profilesByEmail.get(normalizedEmail);
        if (profile?.full_name) return profile.full_name;

        const targetName = nameByEmail.get(normalizedEmail);
        if (targetName) return targetName;

        const aliasName = nameByAlias.get(normalizedEmail);
        if (aliasName) return aliasName;
      }

      const fallbackUser = String(emailOrUser || '').trim();
      if (fallbackUser && !isUuidLike(fallbackUser)) return fallbackUser;

      const fallbackId = String(userId || '').trim();
      if (fallbackId && !isUuidLike(fallbackId)) return fallbackId;

      return 'Unknown User';
    };

    const resolveUserFromRow = (row: any, preferredUserId?: unknown, preferredUser?: unknown, preferredName?: unknown) => {
      const candidateName =
        row?.full_name || 
        preferredName ||
        row?.user_name ||
        row?.issuer_name ||
        row?.name;

      const candidateUser =
        preferredUser ||
        row?.user_email ||
        row?.issuer_email ||
        row?.admin_user ||
        row?.assignee ||
        row?.rep_email ||
        row?.email ||
        row?.user;

      const candidateId =
        preferredUserId ||
        row?.user_id ||
        row?.created_by;

      return resolveUserDisplay(candidateId, candidateUser, candidateName);
    };

    // Fetch visits
    try {
      const { data: visits, error: visitError } = await supabase
        .from('visits')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!visitError && visits) {
        activities.push(
          ...visits.map((visit: any) => {
            const resolvedUser = resolveUserFromRow(visit, visit.user_id, visit.user_email || visit.user_name, visit.user_name);
            const ts = parseTimestamp(visit.created_at || visit.timestamp);
            return {
              type: 'visit' as const,
              user: resolvedUser,
              userId: visit.user_id,
              customer: visit.customer_name || 'Unknown Customer',
              customerId: visit.customer_id,
              timestamp: ts,
              displayTime: formatRelativeTime(ts),
              rawData: visit,
              userDisplayName: resolvedUser,
              userData: {
                id: visit.user_id,
                name: resolvedUser
              },
              customerData: { id: visit.customer_id, name: visit.customer_name }
            };
          })
        );
      }
    } catch (error) {
      console.warn('Error fetching visits:', error);
    }

    // Fetch calls
    try {
      const { data: calls, error: callError } = await supabase
        .from('calls_submit')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!callError && calls) {
        activities.push(
          ...calls.map((call: any) => {
            const resolvedUser = resolveUserFromRow(call, call.user_id, call.user_email || call.user_name, call.user_name);
            const ts = parseTimestamp(call.created_at || call.timestamp);
            return {
              type: 'call' as const,
              user: resolvedUser,
              userId: call.user_id,
              customer: call.customer_name || 'Unknown Customer',
              customerId: call.customer_id,
              timestamp: ts,
              displayTime: formatRelativeTime(ts),
              rawData: call,
              userDisplayName: resolvedUser,
              userData: {
                id: call.user_id,
                name: resolvedUser
              },
              customerData: { id: call.customer_id, name: call.customer_name }
            };
          })
        );
      }
    } catch (error) {
      console.warn('Error fetching calls:', error);
    }

    // Fetch orders
    try {
      const { data: orders, error: orderError } = await supabase
        .from('cscart_orders')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(1000);

      if (!orderError && orders) {
        activities.push(
          ...orders.map((order: any) => {
            // Direct lookup: issuer_id → cs_cart_admin_users → first_name
            const issuerId = String(order.issuer_id || '').trim();
            let resolvedUser = csCartUserNames.get(issuerId) || '';

            // Fallback to other methods if not found in CS-Cart users
            if (!resolvedUser) {
              resolvedUser = resolveUserFromRow(order, order.issuer_id, order.issuer_email);
            }

            const ts = parseTimestamp(order.created_at || order.timestamp);
            return {
              type: 'order' as const,
              user: resolvedUser,
              userId: order.issuer_id,
              customer: order.firstname || order.lastname || 'Unknown Customer',
              customerId: order.user_id,
              timestamp: ts,
              displayTime: formatRelativeTime(ts),
              amount: Number(order.total ?? order.total_amount ?? order.amount ?? 0),
              rawData: order,
              userDisplayName: resolvedUser,
              userData: {
                id: order.issuer_id ,
                name: resolvedUser
              },
              customerData: { id: order.user_id, name: order.firstname || order.lastname}
            };
          })
        );
      }
    } catch (error) {
      console.warn('Error fetching orders:', error);
    }

    // Fetch quotations
    try {
      const { data: quotations, error: quotError } = await supabase
        .from('analytics_quotations')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!quotError && quotations) {
        activities.push(
          ...quotations.map((quote: any) => {
            const resolvedUser = resolveUserFromRow(
              quote,
              quote.user_id || quote.created_by,
              quote.user_email || quote.email,
              quote.user_name
            );
            const ts = parseTimestamp(quote.created_at || quote.timestamp);
            return {
              type: 'quotation' as const,
              user: resolvedUser,
              userId: quote.user_id,
              customer: quote.customer_name || 'Unknown Customer',
              customerId: quote.customer_id,
              timestamp: ts,
              displayTime: formatRelativeTime(ts),
              amount: Number(quote.total_amount ?? quote.amount ?? 0),
              rawData: quote,
              userDisplayName: resolvedUser,
              userData: {
                id: quote.user_id || quote.created_by,
                name: resolvedUser
              },
              customerData: { id: quote.customer_id, name: quote.customer_name }
            };
          })
        );
      }
    } catch (error) {
      console.warn('Error fetching quotations:', error);
    }

    // Sort by timestamp - newest first
    return activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  } catch (error) {
    console.error('fetchAllActivities error:', error);
    return [];
  }
};

/**
 * Subscribe to real-time activity updates
 * Calls the callback whenever activities change
 */
export const subscribeToActivities = (
  callback: (activities: ActivityData[]) => void
): (() => void) => {
  let unsubscribers: (() => void)[] = [];

  const setupSubscriptions = async () => {
    // Subscribe to visits
    const visitSub = supabase
      .channel('visits-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'visits' },
        () => {
          // Trigger refresh
          void fetchAllActivities().then(callback);
        }
      )
      .subscribe();

    // Subscribe to calls
    const callSub = supabase
      .channel('calls-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'calls_submit' },
        () => {
          void fetchAllActivities().then(callback);
        }
      )
      .subscribe();

    // Subscribe to orders
    const orderSub = supabase
      .channel('orders-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'cscart_orders' },
        () => {
          void fetchAllActivities().then(callback);
        }
      )
      .subscribe();

    // Subscribe to quotations
    const quoteSub = supabase
      .channel('quotations-changes')
      .on(
      'postgres_changes',
        { event: '*', schema: 'public', table: 'analytics_quotations' },
        () => {
          void fetchAllActivities().then(callback);
        }
      )
      .subscribe();

    unsubscribers = [
      () => void supabase.removeChannel(visitSub),
      () => void supabase.removeChannel(callSub),
      () => void supabase.removeChannel(orderSub),
      () => void supabase.removeChannel(quoteSub)
    ];
  };

  void setupSubscriptions();

  // Return unsubscribe function
  return () => {
    unsubscribers.forEach(unsub => unsub());
  };
};

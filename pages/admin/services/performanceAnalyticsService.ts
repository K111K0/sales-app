import { supabase } from '../../../lib/supabase';
import {
  normalizeAnalyticsData,
  type AnalyticsRawData,
  type NormalizationLookups,
} from './analyticsNormalizer';
import { normalizeIdentity } from './dataHelpers';

export type FetchPerformanceAnalyticsOptions = {
  forceRefresh?: boolean;
  pageSize?: number;
};

const DEFAULT_PAGE_SIZE = 1000;

const normalizeEmail = (value: unknown): string => {
  const normalized = normalizeIdentity(value);
  return normalized.includes('@') ? normalized : '';
};

const fetchAllRows = async <T>(
  table: string,
  select: string,
  options?: {
    pageSize?: number;
    orderBy?: { column: string; ascending?: boolean };
  }
): Promise<T[]> => {
  const pageSize = options?.pageSize ?? DEFAULT_PAGE_SIZE;
  const rows: T[] = [];
  let from = 0;

  while (true) {
    let query = supabase.from(table as never).select(select);
    if (options?.orderBy?.column) {
      query = query.order(options.orderBy.column, {
        ascending: options.orderBy.ascending ?? true,
      });
    }

    const { data, error } = await query.range(from, from + pageSize - 1);

    if (error) {
      throw new Error(`${table} fetch failed: ${error.message}`);
    }

    const batch = (data || []) as T[];
    rows.push(...batch);

    if (batch.length < pageSize) break;
    from += pageSize;
  }

  return rows;
};

const safeFetchAllRows = async <T>(
  table: string,
  select: string,
  options?: {
    pageSize?: number;
    orderBy?: { column: string; ascending?: boolean };
  }
): Promise<T[]> => {
  try {
    return await fetchAllRows<T>(table, select, options);
  } catch (error) {
    console.warn(`[PerformanceAnalytics] Optional table skipped: ${table}`, error);
    return [];
  }
};

const buildLookups = (
  profiles: Array<Record<string, unknown>>,
  targets: Array<Record<string, unknown>>,
  csCartUsers: Array<Record<string, unknown>>
): NormalizationLookups => {
  const emailByProfileId = new Map<string, string>();
  const nameByProfileId = new Map<string, string>();
  const nameByEmail = new Map<string, string>();
  const emailByAlias = new Map<string, string>();
  const emailByCsCartId = new Map<string, string>();
  const nameByCsCartId = new Map<string, string>();

  profiles.forEach((row) => {
    const id = String(row.id || '').trim();
    const email = normalizeEmail(row.email);
    const fullName = String(row.full_name || '').trim();

    if (id && email) emailByProfileId.set(id, email);
    if (id && fullName) nameByProfileId.set(id, fullName);
    if (email && fullName && !nameByEmail.has(email)) nameByEmail.set(email, fullName);
  });

  targets.forEach((row) => {
    const email = normalizeEmail(row.email);
    const name = String(row.Name || '').trim();

    if (email) {
      const alias = email.split('@')[0];
      if (alias) emailByAlias.set(alias, email);
      if (name && !nameByEmail.has(email)) nameByEmail.set(email, name);
    }
  });

  csCartUsers.forEach((row) => {
    const id = String(row.id || '').trim();
    const csCartUserId = String(row.cs_cart_user_id || '').trim();
    const email = normalizeEmail(row.email);
    const firstName = String(row.first_name || '').trim();
    const lastName = String(row.last_name || '').trim();
    const fullName = `${firstName} ${lastName}`.trim();

    if (csCartUserId && email) emailByCsCartId.set(csCartUserId, email);
    if (id && email) emailByCsCartId.set(id, email);
    if (csCartUserId && fullName) nameByCsCartId.set(csCartUserId, fullName);
    if (id && fullName) nameByCsCartId.set(id, fullName);
    if (email && fullName && !nameByEmail.has(email)) nameByEmail.set(email, fullName);
  });

  return {
    emailByProfileId,
    nameByProfileId,
    nameByEmail,
    emailByAlias,
    emailByCsCartId,
    nameByCsCartId,
  };
};

const logResolutionSummary = (data: AnalyticsRawData) => {
  const unresolvedCalls = data.callsData.filter((row) =>
    String(row.adminUser || '').startsWith('unknown:')
  ).length;
  const unresolvedVisits = data.visitsData.filter((row) =>
    String(row.assignee || '').startsWith('unknown:')
  ).length;
  const unresolvedOrders = data.ordersData.filter((row) =>
    String(row.issuer || '').startsWith('unknown:')
  ).length;

  if (unresolvedCalls || unresolvedVisits || unresolvedOrders) {
    console.warn('[PerformanceAnalytics] Unresolved users detected', {
      unresolvedCalls,
      unresolvedVisits,
      unresolvedOrders,
    });
  }
};

export const fetchPerformanceAnalyticsData = async (
  options: FetchPerformanceAnalyticsOptions = {}
): Promise<AnalyticsRawData | null> => {
  try {
    const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;

    const profilesPromise = supabase.from('profiles').select('id,email,full_name');
    // supabase.from('profiles').select('id,email')
    const targetsPromise = supabase
      .from('targets')
      .select(
      'email,Name,target_calls,target_visits,target_gmv,target_reachability,target_quotations'
      );
    const csCartUsersPromise = supabase
      .from('cs_cart_admin_users')
      .select('id,cs_cart_user_id,email,first_name,last_name');

    const [
      profilesRes,
      targetsRes,
      csCartUsersRes,
      calls,
      visits,
      orders,
      quotations,
    ] = await Promise.all([
      profilesPromise,
      targetsPromise,
      csCartUsersPromise,
      fetchAllRows('calls_submit', 'id,created_at,user_id,call_status,next_action,customer_id,customer_name,call_notes', {
        pageSize,
        orderBy: { column: 'created_at', ascending: true },
      }),
      fetchAllRows(
      'visits',
      'id,created_at,timestamp,user_id,customer_id,customer_name,decision_maker_status,interest_level,next_action,notes,lat,lng',
        { pageSize, orderBy: { column: 'created_at', ascending: true } }
      ),
      fetchAllRows(
      'cscart_orders',
      'order_id,timestamp,created_at,status,status_name,total,email,firstname,lastname,issuer_email,issuer_id,issuer_name,cs_cart_user_id,user_id,company,phone',
        { pageSize, orderBy: { column: 'created_at', ascending: true } }
      ),
      safeFetchAllRows(
      'analytics_quotations',
      'id,timestamp,created_at,user_email,created_by,customer_name,amount,status,action',
        { pageSize, orderBy: { column: 'created_at', ascending: true } }
      ),
    ]);

    if (profilesRes.error) throw new Error(`profiles fetch failed: ${profilesRes.error.message}`);
    if (targetsRes.error) throw new Error(`targets fetch failed: ${targetsRes.error.message}`);
    if (csCartUsersRes.error) {
      console.warn(
        `[PerformanceAnalytics] cs_cart_admin_users fetch failed: ${csCartUsersRes.error.message}`
      );
    }

    const lookups = buildLookups(
      (profilesRes.data || []) as Array<Record<string, unknown>>,
      (targetsRes.data || []) as Array<Record<string, unknown>>,
      ((csCartUsersRes.data || []) as Array<Record<string, unknown>>)
    );

    const normalized = normalizeAnalyticsData(
      {
        calls: calls as Array<Record<string, unknown>>,
        visits: visits as Array<Record<string, unknown>>,
        orders: orders as Array<Record<string, unknown>>,
        targets: (targetsRes.data || []) as Array<Record<string, unknown>>,
        quotations: quotations as Array<Record<string, unknown>>,
      },
      lookups
    );

    logResolutionSummary(normalized);
    return normalized;
  } catch (error) {
    console.error('[PerformanceAnalytics] fetchPerformanceAnalyticsData error:', error);
    return null;
  }
};

export type { AnalyticsRawData };

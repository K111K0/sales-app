import { supabase } from '../lib/supabase';
import {
  CustomerClass,
  type AuditLog,
  type Call,
  type Customer,
  type DashboardStats,
  type Notification,
  type OrderRecord,
  type QuotationRecord,
  type Visit,
} from '../types';
import type {
  PublicInsert,
  PublicRow,
  PublicUpdate,
  UserRoleValue,
} from '@/supabase/database.types';

const devLog = (...args: unknown[]) => {
  if (import.meta.env.DEV) {
    console.log(...args);
  }
};

const devWarn = (...args: unknown[]) => {
  if (import.meta.env.DEV) {
    console.warn(...args);
  }
};

type VisitInput = Omit<Visit, 'id' | 'performedById' | 'performedBy'>;
type CallInput = Omit<Call, 'id' | 'performedById' | 'performedBy' | 'timestamp'> & {
  timestamp?: string;
};

type CreateNotificationInput = {
  title: string;
  message: string;
  level?: Notification['level'];
};

type CreateAuditLogInput = Pick<
  PublicInsert<'audit_logs'>,
'user_id' | 'user_name' | 'user_role' | 'action_type' | 'component' | 'payload'
>;

function logSupabaseError(operation: string, error: unknown, context?: unknown) {
  console.error(`Supabase Error [${operation}]`, {
    message: (error as { message?: string })?.message || 'Unknown error',
    code: (error as { code?: string })?.code || 'NO_CODE',
    details: (error as { details?: unknown })?.details || null,
    context,
  });
  return error;
}

/** Escape % and _ for safe use in Supabase .ilike() / .or() with ilike */
function escapeForLike(value: string): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

const coordinateWarningKeys = new Set<string>();

function warnCoordinateIssueOnce(key: string, message: string): void {
  if (coordinateWarningKeys.has(key)) return;
  coordinateWarningKeys.add(key);
  devWarn(message);
}

function parseCoordinates(value: string | null | undefined): { lat: number; lng: number } {
  if (!value) {
    warnCoordinateIssueOnce('empty', 'Invalid coordinates: received null/empty value');
    return { lat: 0, lng: 0 };
  }

  const matches = value.match(/-?\d+(?:\.\d+)?/g);
  if (!matches || matches.length < 2) {
    warnCoordinateIssueOnce('parse', `Invalid coordinates: unable to parse "${value}" - expected 2 numeric values`);
    return { lat: 0, lng: 0 };
  }

  const lat = Number(matches[0]);
  const lng = Number(matches[1]);

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    warnCoordinateIssueOnce('nan', `Invalid coordinates: unable to convert "${value}" to numbers (lat: ${lat}, lng: ${lng})`);
    return { lat: 0, lng: 0 };
  }
  return { lat, lng };
}

function getTodayRange(): { start: string; end: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

function mapCustomerClass(value: string | null | undefined): CustomerClass {
  const normalized = String(value || '').trim().toUpperCase();
  if (normalized === CustomerClass.A) return CustomerClass.A;
  if (normalized === CustomerClass.B) return CustomerClass.B;
  if (normalized === CustomerClass.C) return CustomerClass.C;
  if (normalized === CustomerClass.D) return CustomerClass.D;
  if (normalized === CustomerClass.E) return CustomerClass.E;
  return CustomerClass.C;
}

function mapCustomerRow(row: PublicRow<'customers_import'>): Customer {
  const assignee = row.assignee ?? null;
  const callAssignee = row.call_assignee ?? null;
  const assignmentSource =
    (assignee && String(assignee).trim()) ? 'assignee' :
    (callAssignee && String(callAssignee).trim()) ? 'call_assignee' :
  'none';

  return {
    id: row.customerid,
    name: row.customer_name || 'Unknown Customer',
    district: row.district || 'Unknown District',
    area: row.city || row.customer_location || 'Unknown Area',
    phone: row.phone_number || '',
    classType: mapCustomerClass(row.class_type || row.class),
    location: parseCoordinates(row.customer_location),
    isTarget: false,
    assignee,
    callAssignee,
    assignmentSource
  };
}

function toVisitInsert(visitData: VisitInput, userId: string): PublicInsert<'visits'> {
  return {
    user_id: userId,
    customer_id: visitData.customerId,
    customer_name: visitData.customerName,
    timestamp: visitData.timestamp,
    decision_maker_status: visitData.decisionMakerStatus,
    interest_level: visitData.interestLevel,
    next_action: visitData.nextAction,
    notes: visitData.notes || null,
    photo_url: visitData.photoUrl || null,
    manager_phone_number: visitData.managerPhoneNumber || null,
    rejection_reason: visitData.rejectionReason || null,
    lat: visitData.location.lat,
    lng: visitData.location.lng,
    requires_urgent_action: visitData.requiresUrgentAction ?? false,
    follow_up_scheduled: visitData.followUpScheduled || null,
    duration_seconds: visitData.durationSeconds ?? null,
  };
}

function mapVisitRow(row: PublicRow<'visits'>): Visit {
  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    timestamp: row.timestamp || row.created_at,
    decisionMakerStatus: row.decision_maker_status as Visit['decisionMakerStatus'],
    interestLevel: row.interest_level as Visit['interestLevel'],
    nextAction: row.next_action as Visit['nextAction'],
    notes: row.notes || '',
    outcome: undefined,
    photoUrl: row.photo_url || undefined,
    location: {
      lat: row.lat,
      lng: row.lng,
    },
    durationSeconds: row.duration_seconds || undefined,
    followUpScheduled: row.follow_up_scheduled || undefined,
    requiresUrgentAction: row.requires_urgent_action || false,
    rejectionReason: row.rejection_reason || undefined,
    managerPhoneNumber: row.manager_phone_number || undefined,
    performedById: row.user_id,
    performedBy: undefined,
  };
}

function toCallInsert(callData: CallInput, userId: string): PublicInsert<'calls_submit'> {
  const timestamp = callData.timestamp || new Date().toISOString();
  return {
    user_id: userId,
    customer_id: callData.customerId,
    customer_name: callData.customerName,
    created_at: timestamp,
    call_status: callData.callStatus,
    call_duration_seconds: callData.callDurationSeconds ?? null,
    call_notes: callData.callNotes || null,
    next_action: callData.nextAction || null,
    requires_urgent_action: callData.requiresUrgentAction ?? false,
  };
}

function mapCallRow(row: PublicRow<'calls_submit'>): Call {
  const timestamp =
    (typeof row.created_at === 'string' && row.created_at.trim().length > 0
      ? row.created_at
      : (row as unknown as { timestamp?: string | null }).timestamp) || '';

  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    timestamp,
    callStatus: row.call_status,
    callDurationSeconds: row.call_duration_seconds || undefined,
    callNotes: row.call_notes || undefined,
    nextAction: row.next_action || undefined,
    requiresUrgentAction: row.requires_urgent_action || false,
    performedById: row.user_id,
    performedBy: undefined,
  };
}

function mapNotificationRow(row: PublicRow<'notifications'>): Notification {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    created_at: row.created_at,
    createdById: row.created_by,
    createdByName: row.created_by_name || undefined,
    level: (row.level || 'info') as Notification['level'],
    readBy: row.read_by || [],
  };
}

function mapOrderRow(row: PublicRow<'cscart_orders'>): OrderRecord {
  return {
    orderId: row.order_id,
    issuer: row.issuer_name || row.issuer_email || '',
    timestamp: new Date(row.timestamp || row.created_at || new Date().toISOString()),
    customerName: row.firstname && row.lastname ? `${row.firstname} ${row.lastname}` : row.firstname || row.lastname || row.email || 'Unknown',
    email: row.email || '',
    company: row.company || '',
    status: row.status || '',
    statusCode: (row.status || '').toUpperCase(),
    total: Number(row.total || 0),
    isIdle: false,
    idleHours: 0,
    customerType: 'Nazeel',
  };
}

function mapQuotationRow(row: PublicRow<'analytics_quotations'>): QuotationRecord {
  return {
    timestamp: new Date(row.timestamp || row.created_at),
    user: row.user_email,
    customer: row.customer_name,
    amount: Number(row.amount || 0),
    status: row.status || '',
  };
}

export const api = {
  fetchCustomers: async (options?: { limit?: number; offset?: number }): Promise<Customer[]> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        devWarn('🔐 No authenticated user found');
        return [];
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('email, role')
        .eq('id', user.id)
        .maybeSingle();

      const email = String(profile?.email || '').trim().toLowerCase();
      const role = String(profile?.role || '').trim().toLowerCase();
      devLog(`📧 User email from profile: "${email}", role: "${role}"`); // Debug: show email and role

      // Check if user is an admin - admins can see all customers
      const isAdmin = ['admin', 'manager', 'supervisor', 'full_admin'].includes(role);
      devLog(`🔐 User is admin: ${isAdmin}`);

      const limit = options?.limit ?? 50;
      const offset = options?.offset ?? 0;

      const { data, error } = await supabase
        .from('customers_import')
        .select('*')
        .range(offset, offset + limit - 1)
        .limit(limit);

      if (error) throw logSupabaseError('fetchCustomers', error);
      const mapped = (data || []).map(mapCustomerRow);

      // Admins see all customers, regular users see only assigned customers
      if (isAdmin) {
        devLog(`📊 Admin user: returning all ${mapped.length} customers`);
        return mapped;
      }

      if (!email) {
        return [];
      }

      const assigned = mapped.filter((customer) => {
        const assignee = String(customer.assignee || '').trim().toLowerCase();
        const callAssignee = String(customer.callAssignee || '').trim().toLowerCase();
        const effectiveAssignee = assignee || callAssignee;
        const matches = effectiveAssignee === email;
        if (matches) {
          devLog(`✅ Customer "${customer.name}" assigned to "${effectiveAssignee}"`);
        }
        return matches;
      });
      devLog(`📊 Filtered: ${assigned.length} assigned customers from ${mapped.length} total`);

      return assigned.map((customer) => ({
        ...customer,
        isTarget: String(customer.assignee || '').trim().toLowerCase() === email,
        assignmentSource:
          String(customer.assignee || '').trim()
            ? 'assignee'
            : String(customer.callAssignee || '').trim()
              ? 'call_assignee'
              : 'none'
      }));
    } catch (e) {
      console.error('Failed to fetch customers:', e);
      return [];
    }
  },

  submitVisit: async (visitData: VisitInput): Promise<Visit> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const payload = toVisitInsert(visitData, user.id);
      const { data, error } = await supabase
        .from('visits')
        .insert(payload)
        .select('*')
        .single();

      if (error) throw logSupabaseError('submitVisit', error);
      return mapVisitRow(data);
    } catch (e) {
      console.error('Failed to submit visit:', e);
      throw e;
    }
  },

  fetchVisits: async (options?: { scope?: 'user' | 'all'; userId?: string }): Promise<Visit[]> => {
    try {
      const scope = options?.scope ?? 'user';
      const explicitUserId = options?.userId;

      let effectiveUserId = explicitUserId;
      if (!effectiveUserId && scope === 'user') {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return [];
        effectiveUserId = user.id;
      }

      let query = supabase
        .from('visits')
        .select('*')
        .order('created_at', { ascending: false });

      if (effectiveUserId) {
        query = query.eq('user_id', effectiveUserId);
      }

      const { data, error } = await query;

      if (error) throw logSupabaseError('fetchVisits', error);
      return (data || []).map(mapVisitRow);
    } catch (e) {
      console.error('Failed to fetch visits:', e);
      return [];
    }
  },

  submitCall: async (callData: CallInput): Promise<Call> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const payload = toCallInsert(callData, user.id);
      const { data, error } = await supabase
        .from('calls_submit')
        .insert(payload)
        .select('*')
        .single();

      if (error) throw logSupabaseError('submitCall', error);
      return mapCallRow(data);
    } catch (e) {
      console.error('Failed to submit call:', e);
      throw e;
    }
  },

  fetchCalls: async (options?: { scope?: 'user' | 'all'; userId?: string }): Promise<Call[]> => {
    try {
      const scope = options?.scope ?? 'user';
      const explicitUserId = options?.userId;

      let effectiveUserId = explicitUserId;
      if (!effectiveUserId && scope === 'user') {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return [];
        effectiveUserId = user.id;
      }

      let query = supabase
        .from('calls_submit')
        .select('*')
        .order('created_at', { ascending: false });

      if (effectiveUserId) {
        query = query.eq('user_id', effectiveUserId);
      }

      const { data, error } = await query;

      if (error) throw logSupabaseError('fetchCalls', error);
      return (data || []).map(mapCallRow);
    } catch (e) {
      console.error('Failed to fetch calls:', e);
      return [];
    }
  },

  fetchUserProfile: async (userId: string): Promise<PublicRow<'profiles'> | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw logSupabaseError('fetchUserProfile', error, { userId });
      return data || null;
    } catch (e) {
      console.error('Failed to fetch user profile:', e);
      return null;
    }
  },

  updateUserProfile: async (
    userId: string,
    updates: PublicUpdate<'profiles'>
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId);

      if (error) throw logSupabaseError('updateUserProfile', error);
      return true;
    } catch (e) {
      console.error('Failed to update profile:', e);
      return false;
    }
  },

  createAuditLog: async (input: CreateAuditLogInput): Promise<AuditLog | null> => {
    try {
      const payload: PublicInsert<'audit_logs'> = {
        ...input,
        user_role: String(input.user_role),
      };

      const { data, error } = await supabase
        .from('audit_logs')
        .insert(payload)
        .select('*')
        .single();

      if (error) throw logSupabaseError('createAuditLog', error);
      return data as AuditLog;
    } catch (e) {
      // Log error explicitly so admins can investigate audit failures
      console.error('❌ Audit log creation failed:', {
        error: e instanceof Error ? e.message : String(e),
        timestamp: new Date().toISOString(),
        action_type: input.action_type,
        user_id: input.user_id,
        component: input.component
      });
      return null;
    }
  },

  fetchAuditLogs: async (limit = 50): Promise<AuditLog[]> => {
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw logSupabaseError('fetchAuditLogs', error);
      return (data || []) as AuditLog[];
    } catch (e) {
      console.error('Failed to fetch audit logs:', e);
      return [];
    }
  },

  fetchNotifications: async (): Promise<Notification[]> => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw logSupabaseError('fetchNotifications', error);
      return (data || []).map(mapNotificationRow);
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
      return [];
    }
  },

  createNotification: async (input: CreateNotificationInput): Promise<Notification | null> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle();

      const payload: PublicInsert<'notifications'> = {
        created_by: user.id,
        created_by_name: profile?.full_name || user.email || 'System',
        title: input.title,
        message: input.message,
        level: (input.level || 'info') as string,
      };

      const { data, error } = await supabase
        .from('notifications')
        .insert(payload)
        .select('*')
        .single();

      if (error) throw logSupabaseError('createNotification', error);
      return mapNotificationRow(data);
    } catch (e) {
      console.error('Failed to create notification:', e);
      return null;
    }
  },

  markNotificationRead: async (notificationId: string, userId?: string): Promise<boolean> => {
    try {
      let effectiveUserId = userId;
      if (!effectiveUserId) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        effectiveUserId = user?.id;
      }

      if (!effectiveUserId) throw new Error('User not authenticated');

      const { data: existing, error: existingError } = await supabase
        .from('notifications')
        .select('read_by')
        .eq('id', notificationId)
        .single();

      if (existingError) throw logSupabaseError('markNotificationRead.select', existingError);

      const current = existing.read_by || [];
      const next = Array.from(new Set([...current, effectiveUserId]));

      const { error } = await supabase
        .from('notifications')
        .update({ read_by: next })
        .eq('id', notificationId);

      if (error) throw logSupabaseError('markNotificationRead.update', error);
      return true;
    } catch (e) {
      console.error('Failed to mark notification read:', e);
      return false;
    }
  },

  fetchCustomerCalls: async (customerId: string): Promise<Call[]> => {
    try {
      const { data, error } = await supabase
        .from('calls_submit')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });

      if (error) throw logSupabaseError('fetchCustomerCalls', error, { customerId });
      return (data || []).map(mapCallRow);
    } catch (e) {
      console.error('Failed to fetch customer calls:', e);
      return [];
    }
  },

  fetchCustomerOrders: async (customerName: string): Promise<OrderRecord[]> => {
    try {
      const pattern = escapeForLike(customerName.trim());
      if (!pattern) return [];
      const { data, error } = await supabase
        .from('cscart_orders')
        .select('*')
        .or(`firstname.ilike.%${pattern}%,lastname.ilike.%${pattern}%,email.ilike.%${pattern}%`)
        .order('timestamp', { ascending: false });

      if (error) throw logSupabaseError('fetchCustomerOrders', error, { customerName });
      return (data || []).map(mapOrderRow);
    } catch (e) {
      console.error('Failed to fetch customer orders:', e);
      return [];
    }
  },

  fetchCustomerQuotations: async (customerName: string): Promise<QuotationRecord[]> => {
    try {
      const pattern = escapeForLike(customerName.trim());
      if (!pattern) return [];
      const { data, error } = await supabase
        .from('analytics_quotations')
        .select('*')
        .ilike('customer_name', `%${pattern}%`)
        .order('timestamp', { ascending: false });

      if (error) throw logSupabaseError('fetchCustomerQuotations', error, { customerName });
      return (data || []).map(mapQuotationRow);
    } catch (e) {
      console.error('Failed to fetch customer quotations:', e);
      return [];
    }
  },

  getDashboardStats: async (): Promise<DashboardStats> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return {
          totalVisits: 0,
          targetCompletion: 0,
          callsCompletion: 0,
          nearbyCount: 0,
          targetVisits: 0,
          targetCalls: 0,
          totalCalls: 0,
        };
      }

      const profileResult = await supabase
        .from('profiles')
        .select('email')
        .eq('id', user.id)
        .maybeSingle();

      const email = String(profileResult.data?.email || '').trim();
      const { start, end } = getTodayRange();

      const [visitsRes, callsRes, quotationsRes] = await Promise.all([
        supabase
          .from('visits')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .gte('timestamp', start)
          .lt('timestamp', end),
        supabase
          .from('calls_submit')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .gte('created_at', start)
          .lt('created_at', end),
        (() => {
          let query = supabase
            .from('analytics_quotations')
            .select('*', { count: 'exact', head: true })
            .gte('timestamp', start)
            .lt('timestamp', end);

          const orParts: string[] = [];
          if (user.id) {
            orParts.push(`created_by.eq.${user.id}`);
          }
          if (email) {
            orParts.push(`user_email.eq.${JSON.stringify(email)}`);
          }
          if (orParts.length > 0) {
            query = query.or(orParts.join(','));
          }

          return query;
        })(),
      ]);

      let targetVisits = 0;
      let targetCalls = 0;
      let targetQuotations = 0;

      if (email) {
        const { data: target } = await supabase
          .from('targets')
          .select('target_visits, target_calls, target_quotations')
          .eq('email', email)
          .maybeSingle();

        targetVisits = target?.target_visits || 0;
        targetCalls = target?.target_calls || 0;
        targetQuotations = target?.target_quotations || 0;
      }

      const totalVisits = visitsRes.count || 0;
      const totalCalls = callsRes.count || 0;
      const totalQuotations = quotationsRes.count || 0;
      const totalTarget = targetVisits + targetCalls + targetQuotations;
      const totalActual = totalVisits + totalCalls + totalQuotations;

      return {
        totalVisits,
        totalCalls,
        totalQuotations,
        targetVisits,
        targetCalls,
        targetQuotations,
        nearbyCount: 0,
        targetCompletion: totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0,
        callsCompletion: targetCalls > 0 ? Math.round((totalCalls / targetCalls) * 100) : 0,
      };
    } catch (e) {
      console.error('Failed to get dashboard stats:', e);
      return {
        totalVisits: 0,
        targetCompletion: 0,
        callsCompletion: 0,
        nearbyCount: 0,
        targetVisits: 0,
        targetCalls: 0,
        targetQuotations: 0,
        totalCalls: 0,
        totalQuotations: 0,
      };
    }
  },

  fetchUserTargets: async (): Promise<PublicRow<'targets'>[]> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.email) return [];

      const { data, error } = await supabase
        .from('targets')
        .select('*')
        .eq('email', profile.email);

      if (error) throw logSupabaseError('fetchUserTargets', error);
      return data || [];
    } catch (e) {
      console.error('Failed to fetch user targets:', e);
      return [];
    }
  },

  getAdminDashboardStats: async (): Promise<DashboardStats> => {
    try {
      const [visitsRes, callsRes, ordersRes, usersRes] = await Promise.all([
        supabase.from('visits').select('*', { count: 'exact', head: true }),
        supabase.from('calls_submit').select('*', { count: 'exact', head: true }),
        supabase.from('cscart_orders').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
      ]);

      if (visitsRes.error) logSupabaseError('getAdminDashboardStats.visits', visitsRes.error);
      if (callsRes.error) logSupabaseError('getAdminDashboardStats.calls', callsRes.error);
      if (ordersRes.error) logSupabaseError('getAdminDashboardStats.orders', ordersRes.error);
      if (usersRes.error) logSupabaseError('getAdminDashboardStats.profiles', usersRes.error);

      return {
        totalVisits: visitsRes.error ? 0 : (visitsRes.count ?? 0),
        totalCalls: callsRes.error ? 0 : (callsRes.count ?? 0),
        totalOrders: ordersRes.error ? 0 : (ordersRes.count ?? 0),
        activeUsers: usersRes.error ? 0 : (usersRes.count ?? 0),
        targetCompletion: 0,
        callsCompletion: 0,
        nearbyCount: 0,
        targetVisits: 0,
        targetCalls: 0,
      };
    } catch (e) {
      console.error('Failed to get admin dashboard stats:', e);
      return {
        totalVisits: 0,
        totalCalls: 0,
        totalOrders: 0,
        activeUsers: 0,
        targetCompletion: 0,
        callsCompletion: 0,
        nearbyCount: 0,
        targetVisits: 0,
        targetCalls: 0,
      };
    }
  },

  trackLocation: async (
    lat: number,
    lng: number,
    metadata?: {
      accuracy?: number;
      altitude?: number;
      heading?: number;
      speed?: number;
    }
  ): Promise<{ success: boolean } | null> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      const payload: PublicInsert<'location_tracking'> = {
        user_id: user.id,
        lat,
        lng,
        role: (profile?.role || null) as UserRoleValue | null,
        accuracy: metadata?.accuracy ?? null,
        altitude: metadata?.altitude ?? null,
        heading: metadata?.heading ?? null,
        speed: metadata?.speed ?? null,
      };

      const { error } = await supabase.from('location_tracking').insert(payload);

      if (error) throw logSupabaseError('trackLocation', error, { lat, lng, metadata });
      return { success: true };
    } catch (e) {
      console.error('Failed to track location:', e);
      return null;
    }
  },

  // === CUSTOMER ASSIGNMENTS ===
  fetchAllCustomers: async (): Promise<Customer[]> => {
    try {
      const { data, error } = await supabase
        .from('customers_import')
        .select('*')
        .limit(10000);

      if (error) throw logSupabaseError('fetchAllCustomers', error);
      return (data || []).map(mapCustomerRow);
    } catch (e) {
      console.error('Failed to fetch all customers:', e);
      return [];
    }
  },

  updateCustomerAssignee: async (
    customerId: string,
    assigneeEmail: string | null,
    type: 'assignee' | 'call_assignee' = 'assignee'
  ): Promise<boolean> => {
    try {
      const updateField = type === 'assignee' ? 'assignee' : 'call_assignee';
      const { error } = await supabase
        .from('customers_import')
        .update({ [updateField]: assigneeEmail })
        .eq('customerid', customerId);

      if (error) throw logSupabaseError('updateCustomerAssignee', error);
      return true;
    } catch (e) {
      console.error('Failed to update customer assignee:', e);
      return false;
    }
  },

  bulkUpdateCustomerAssignees: async (
    customerIds: string[],
    assigneeEmail: string | null,
    type: 'assignee' | 'call_assignee' = 'assignee'
  ): Promise<{ success: number; failed: number }> => {
    try {
      const updateField = type === 'assignee' ? 'assignee' : 'call_assignee';
      const { error } = await supabase
        .from('customers_import')
        .update({ [updateField]: assigneeEmail })
        .in('customerid', customerIds);

      if (error) throw logSupabaseError('bulkUpdateCustomerAssignees', error);
      return { success: customerIds.length, failed: 0 };
    } catch (e) {
      console.error('Failed to bulk update customer assignees:', e);
      return { success: 0, failed: customerIds.length };
    }
  },

  // === TARGETS MANAGEMENT ===
  fetchAllTargets: async (): Promise<PublicRow<'targets'>[]> => {
    try {
      const { data, error } = await supabase
        .from('targets')
        .select('*')
        .order('Name');

      if (error) throw logSupabaseError('fetchAllTargets', error);
      return data || [];
    } catch (e) {
      console.error('Failed to fetch targets:', e);
      return [];
    }
  },

  updateTarget: async (
    targetId: string,
    updates: {
      target_visits?: number;
      target_calls?: number;
      target_quotations?: number;
      target_gmv?: number;
      target_reachability?: number;
      working_days?: number;
    }
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('targets')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', targetId);

      if (error) throw logSupabaseError('updateTarget', error);
      return true;
    } catch (e) {
      console.error('Failed to update target:', e);
      return false;
    }
  },

  createTarget: async (targetData: {
    email: string;
    Name?: string;
    target_visits: number;
    target_calls: number;
    target_quotations: number;
    target_gmv?: number;
    target_reachability?: number;
    working_days: number;
  }): Promise<PublicRow<'targets'> | null> => {
    try {
      const { data, error } = await supabase
        .from('targets')
        .insert(targetData)
        .select('*')
        .single();

      if (error) throw logSupabaseError('createTarget', error);
      return data || null;
    } catch (e) {
      console.error('Failed to create target:', e);
      return null;
    }
  },

  deleteTarget: async (targetId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('targets')
        .delete()
        .eq('id', targetId);

      if (error) throw logSupabaseError('deleteTarget', error);
      return true;
    } catch (e) {
      console.error('Failed to delete target:', e);
      return false;
    }
  },

  // === USERS ACTIVITY ===
  fetchUserActivity: async (userId: string): Promise<any> => {
    try {
      const [profile, visitsRes, callsRes, quotationsRes, locationRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('visits').select('*').eq('user_id', userId),
        supabase.from('calls_submit').select('*').eq('user_id', userId),
        supabase.from('analytics_quotations').select('*').eq('created_by', userId),
        supabase.from('location_tracking').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(1).single(),
      ]);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStart = today.toISOString();

      const todayVisits = (visitsRes.data || []).filter(v => new Date(v.created_at) >= new Date(todayStart)).length;
      const todayCalls = (callsRes.data || []).filter(c => new Date(c.created_at) >= new Date(todayStart)).length;
      const todayQuotations = (quotationsRes.data || []).filter(q => new Date(q.timestamp) >= new Date(todayStart)).length;

      return {
        userId,
        userName: profile.data?.full_name || 'Unknown',
        userEmail: profile.data?.email || '',
        role: profile.data?.role || 'user',
        lastUpdate: locationRes.data?.created_at || new Date().toISOString(),
        visitCount: visitsRes.data?.length || 0,
        callCount: callsRes.data?.length || 0,
        quotationCount: quotationsRes.data?.length || 0,
        todayStats: {
          visits: todayVisits,
          calls: todayCalls,
          quotations: todayQuotations,
        },
      };
    } catch (e) {
      console.error('Failed to fetch user activity:', e);
      return null;
    }
  },

  fetchAllUsersActivity: async (): Promise<any[]> => {
    try {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*');

      if (profilesError) throw profilesError;

      const activities = await Promise.all(
        (profiles || []).map(p => api.fetchUserActivity(p.id))
      );

      return activities.filter(a => a !== null);
    } catch (e) {
      console.error('Failed to fetch all users activity:', e);
      return [];
    }
  },

  // === QUOTATIONS ===
  fetchAllProducts: async (): Promise<any[]> => {
    try {
      const { data, error } = await supabase
        .from('cscart_products')
        .select('*')
        .limit(5000);

      if (error) throw logSupabaseError('fetchAllProducts', error);
      return data || [];
    } catch (e) {
      console.error('Failed to fetch products:', e);
      return [];
    }
  },

  fetchVendors: async (): Promise<any[]> => {
    try {
      const { data, error } = await supabase
        .from('cscart_vendors_full')
        .select('*');

      if (error) throw logSupabaseError('fetchVendors', error);
      return data || [];
    } catch (e) {
      console.error('Failed to fetch vendors:', e);
      return [];
    }
  },

  saveQuotation: async (quotation: any): Promise<string | null> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const payload = {
        customer_name: quotation.customerName,
        amount: quotation.total,
        status: quotation.status || 'draft',
        timestamp: new Date().toISOString(),
        user_email: user.email,
        created_by: user.id,
        action: 'quotation_created',
        details: JSON.stringify(quotation),
      };

      const { data, error } = await supabase
        .from('analytics_quotations')
        .insert(payload)
        .select('id')
        .single();

      if (error) throw logSupabaseError('saveQuotation', error);
      return data?.id || null;
    } catch (e) {
      console.error('Failed to save quotation:', e);
      return null;
    }
  },

  // === DAILY NUMBERS ===
  getDailyNumbers: async (userId?: string): Promise<any> => {
    try {
      let effectiveUserId = userId;
      if (!effectiveUserId) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');
        effectiveUserId = user.id;
      }

      const { start, end } = getTodayRange();

      const [visitsRes, callsRes, quotationsRes, profile] = await Promise.all([
        supabase
          .from('visits')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', effectiveUserId)
          .gte('timestamp', start)
          .lt('timestamp', end),
        supabase
          .from('calls_submit')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', effectiveUserId)
          .gte('created_at', start)
          .lt('created_at', end),
        supabase
          .from('analytics_quotations')
          .select('*', { count: 'exact', head: true })
          .gte('timestamp', start)
          .lt('timestamp', end),
        supabase
          .from('profiles')
          .select('email')
          .eq('id', effectiveUserId)
          .single(),
      ]);

      const email = profile.data?.email || '';
      let targetVisits = 0,
        targetCalls = 0,
        targetQuotations = 0;

      if (email) {
        const { data: target } = await supabase
          .from('targets')
          .select('target_visits, target_calls, target_quotations')
          .eq('email', email)
          .maybeSingle();

        targetVisits = target?.target_visits || 0;
        targetCalls = target?.target_calls || 0;
        targetQuotations = target?.target_quotations || 0;
      }

      const visitsToday = visitsRes.count || 0;
      const callsToday = callsRes.count || 0;
      const quotationsToday = quotationsRes.count || 0;

      return {
        visitsToday,
        callsToday,
        quotationsToday,
        targetVisits,
        targetCalls,
        targetQuotations,
        visitsProgress: targetVisits > 0 ? Math.round((visitsToday / targetVisits) * 100) : 0,
        callsProgress: targetCalls > 0 ? Math.round((callsToday / targetCalls) * 100) : 0,
        quotationsProgress: targetQuotations > 0 ? Math.round((quotationsToday / targetQuotations) * 100) : 0,
        lastUpdated: new Date().toISOString(),
      };
    } catch (e) {
      console.error('Failed to get daily numbers:', e);
      return {
        visitsToday: 0,
        callsToday: 0,
        quotationsToday: 0,
        targetVisits: 0,
        targetCalls: 0,
        targetQuotations: 0,
        visitsProgress: 0,
        callsProgress: 0,
        quotationsProgress: 0,
        lastUpdated: new Date().toISOString(),
      };
    }
  },
};

export default api;



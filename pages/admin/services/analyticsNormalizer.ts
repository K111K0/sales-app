import type {
  CallRecord,
  VisitRecord,
  OrderRecord,
  TargetRecord,
  QuotationRecord,
} from '../types';
import { normalizeIdentity, parseNumber } from './dataHelpers';
import { parseCustomDate } from '../../../utils/analyticsProcessor';

export interface AnalyticsRawData {
  callsData: CallRecord[];
  visitsData: VisitRecord[];
  ordersData: OrderRecord[];
  targetsData: TargetRecord[];
  quotationsData: QuotationRecord[];
}

export type NormalizationLookups = {
  emailByProfileId: Map<string, string>;
  nameByProfileId: Map<string, string>;
  nameByEmail: Map<string, string>;
  emailByAlias: Map<string, string>;
  emailByCsCartId: Map<string, string>;
  nameByCsCartId: Map<string, string>;
};

const toDate = (value: unknown): Date => {
  if (value instanceof Date) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return new Date('');

    if (trimmed.includes('/')) {
      const parsedCustom = parseCustomDate(trimmed);
      if (!Number.isNaN(parsedCustom.getTime())) return parsedCustom;
    }

    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date('');
};

const toNumber = (value: unknown): number => {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  const parsed = parseFloat(String(value));
  return Number.isNaN(parsed) ? 0 : parsed;
};

const toText = (value: unknown): string => String(value ?? '').trim();

const normalizeEmail = (value: unknown): string => {
  const normalized = normalizeIdentity(value);
  return normalized.includes('@') ? normalized : '';
};

const isUuidLike = (value: unknown): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || '').trim()
  );

const resolveEmail = (
  candidateEmail: unknown,
  candidateIds: unknown | unknown[],
  lookups: NormalizationLookups
): string => {
  const directEmail = normalizeEmail(candidateEmail);
  if (directEmail) return directEmail;

  const ids = Array.isArray(candidateIds) ? candidateIds : [candidateIds];
  for (const candidateId of ids) {
    const id = toText(candidateId);
    if (!id) continue;
    const byProfile = lookups.emailByProfileId.get(id);
    if (byProfile) return byProfile;
    const byCsCart = lookups.emailByCsCartId.get(id);
    if (byCsCart) return byCsCart;
  }

  const alias = toText(candidateEmail).toLowerCase();
  if (alias && !alias.includes('@')) {
    const byAlias = lookups.emailByAlias.get(alias);
    if (byAlias) return byAlias;
  }

  const firstId = ids.map((id) => toText(id)).find(Boolean);
  return firstId ? `unknown:${firstId}` : '';
};

const resolveDisplayName = (
  candidateEmail: unknown,
  candidateIds: unknown | unknown[],
  explicitName: unknown,
  lookups: NormalizationLookups
): string => {
  const directName = toText(explicitName);
  if (directName && !isUuidLike(directName) && !directName.includes('@')) {
    return directName;
  }

  const email = normalizeEmail(candidateEmail);
  if (email) {
    const byEmail = lookups.nameByEmail.get(email);
    if (byEmail) return byEmail;
    return email;
  }

  const ids = Array.isArray(candidateIds) ? candidateIds : [candidateIds];
  for (const candidateId of ids) {
    const id = toText(candidateId);
    if (!id) continue;
    const byProfile = lookups.nameByProfileId.get(id);
    if (byProfile) return byProfile;
    const byCsCart = lookups.nameByCsCartId.get(id);
    if (byCsCart) return byCsCart;
  }

  return directName || email || '';
};

const extractCallComment = (value: unknown): string => {
  if (!value) return '';
  if (typeof value !== 'string') return toText(value);
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && 'comment' in parsed) {
        return toText((parsed as { comment?: unknown }).comment);
      }
    } catch {
      // Ignore JSON parse errors and fall back to raw string
    }
  }
  return trimmed;
};

export const normalizeAnalyticsData = (
  params: {
    calls: Array<Record<string, unknown>>;
    visits: Array<Record<string, unknown>>;
    orders: Array<Record<string, unknown>>;
    targets: Array<Record<string, unknown>>;
    quotations: Array<Record<string, unknown>>;
  },
  lookups: NormalizationLookups
): AnalyticsRawData => {
  const callsData: CallRecord[] = (params.calls || []).map((row) => {
    const adminUser = resolveEmail(row.user_email, row.user_id, lookups);
    const rawTimestamp = toText(row.created_at || row.timestamp);

    return {
      timestamp: toDate(row.created_at),
      ticketId: toText(row.id),
      customerId: toText(row.customer_id),
      adminUser,
      reason: '',
      response: toText(row.call_status),
      outcome: toText(row.call_status),
      nextAction: toText(row.next_action),
      comment: extractCallComment(row.call_notes),
      rawTimestamp,
    };
  });

  const visitsData: VisitRecord[] = (params.visits || []).map((row) => {
    const assignee = resolveEmail(row.user_email, row.user_id, lookups);

    const latRaw = row.lat;
    const lngRaw = row.lng;
    const lat = parseNumber(latRaw);
    const lng = parseNumber(lngRaw);
    const hasCoords = latRaw !== null && latRaw !== undefined && lngRaw !== null && lngRaw !== undefined;
    const location = hasCoords ? { lat, lng } : null;

    const parsedTimestamp = toDate(row.timestamp);
    const timestamp = Number.isNaN(parsedTimestamp.getTime())
      ? toDate(row.created_at)
      : parsedTimestamp;

    return {
      timestamp,
      assignee,
      customer: toText(row.customer_name || row.customer),
      phoneNumber: toText(row.phone_number || row.phone),
      notes: toText(row.notes),
      customerLocation: location,
      successStatus: toText(row.interest_level || row.decision_maker_status || row.success_status),
      result: toText(row.decision_maker_status || row.result),
      nextAction: toText(row.next_action),
      locationStamp: location,
      rawTimestamp: toText(row.timestamp || row.created_at),
      distanceDiscrepancy: 0,
    };
  });

  const ordersData: OrderRecord[] = (params.orders || []).map((row) => {
    let statusCode = toText(row.status);
    const statusName = toText(row.status_name);

    if (!statusCode && statusName.length === 1) {
      statusCode = statusName;
    }

    const issuerIds = [row.issuer_id, row.cs_cart_user_id, row.user_id];
    const issuerEmail = resolveEmail(row.issuer_email, issuerIds, lookups);
    const issuerName = resolveDisplayName(issuerEmail, issuerIds, row.issuer_name, lookups);

    const parsedTimestamp = toDate(row.timestamp);
    const timestamp = Number.isNaN(parsedTimestamp.getTime())
      ? toDate(row.created_at)
      : parsedTimestamp;
    const now = new Date();
    const diffHours = (now.getTime() - timestamp.getTime()) / (1000 * 60 * 60);

    const isCompleted =
      statusCode === 'C' || statusCode === 'P' || statusName === 'Completed' || statusName === 'Paid';
    let isIdle = false;
    let idleHours = 0;

    if (!isCompleted) {
      if (statusCode === 'O' || statusCode === 'Y') {
        if (diffHours > 5) {
          isIdle = true;
          idleHours = diffHours;
        }
      } else if (statusCode === 'P' || statusCode === 'E') {
        if (diffHours > 48) {
          isIdle = true;
          idleHours = diffHours;
        }
      }
    }

    const firstName = toText(row.firstname);
    const lastName = toText(row.lastname);
    const customerName =
      `${firstName} ${lastName}`.trim() ||
      toText(row.company) ||
      toText(row.email) ||
    'Unknown Customer';

    const email = normalizeEmail(row.email);

    return {
      orderId: toText(row.order_id),
      timestamp,
      customerName,
      email,
      total: toNumber(row.total),
      status: statusName || statusCode || 'Unknown',
      statusCode: statusCode || undefined,
      issuer: issuerEmail,
      issuer_email: issuerEmail,
      issuer_id: toNumber(row.issuer_id || row.user_id),
      issuer_name: issuerName,
      company: toText(row.company),
      isIdle,
      idleHours,
      customerType: email.includes('@nazeel') ? 'Nazeel' : 'Outside',
      firstName: firstName || undefined,
      lastname: lastName || undefined,
      phone: toText(row.phone) || undefined,
    };
  });

  const targetsData: TargetRecord[] = (params.targets || []).map((row) => {
    // targets table has: email, Name, target_calls, target_visits, target_gmv, etc.
    const email = normalizeEmail(row.email) || resolveEmail(row.user_email, row.user_id, lookups);
    const displayName = toText(row.Name) || resolveDisplayName(row.user_email, row.user_id, row.user_name, lookups) || (email ? email.split('@')[0] : '') || 'Unknown';
    return {
      timestamp: toDate(row.timestamp || row.created_at),
      email: email || '',
      user: displayName,
      targetVisits: toNumber(row.target_visits),
      targetCalls: toNumber(row.target_calls),
      targetReachability: toNumber(row.target_reachability),
      targetGmv: toNumber(row.target_gmv),
      targetQuotations: toNumber(row.target_quotations),
      userName: displayName,
    };
  });

  const quotationsData: QuotationRecord[] = (params.quotations || []).map((row) => {
    const parsedTimestamp = toDate(row.timestamp);
    const timestamp = Number.isNaN(parsedTimestamp.getTime())
      ? toDate(row.created_at)
      : parsedTimestamp;

    return {
      timestamp,
      user: resolveEmail(row.user_email, row.created_by, lookups) || toText(row.user_email || row.created_by),
      customer: toText(row.customer_name || row.customer),
      amount: toNumber(row.amount),
      status: toText(row.status || row.action),
    };
  });

  return {
    callsData,
    visitsData,
    ordersData,
    targetsData,
    quotationsData,
  };
};

// ============================================================================
// Email Normalization & User Resolution Utility
// ============================================================================
// Purpose: Centralized email-to-user lookup with CS-Cart integration
// Works with current database schema without modifications
// ============================================================================

import { supabase } from '../lib/supabase';

/**
 * Normalized form of an email for consistent lookups
 */
export interface NormalizedIdentity {
  normalized_email: string;
  auth_user_id: string | null;
  auth_user_name: string | null;
  cscart_admin_id: string | null;
  cscart_name: string | null;
  cscart_email: string | null;
  cscart_login: string | null;
}

/**
 * Cache for normalized identities to avoid repeated DB queries
 */
const normalizedIdentityCache = new Map<string, NormalizedIdentity | null>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour
const cacheTimes = new Map<string, number>();

/**
 * Normalize email/name to lowercase, trimmed string
 * @param value Email address or user name
 * @returns Normalized string (lowercase, trimmed, spaces condensed)
 */
export function normalizeIdentity(value: unknown): string {
  if (!value) return '';
  const str = String(value).toLowerCase().trim();
  // Condense multiple spaces
  return str.replace(/\s+/g, ' ');
}

/**
 * Resolve email or name to authenticated user ID
 * @param emailOrName Email address or user name to lookup
 * @returns User ID (UUID) if found, null otherwise
 */
export async function resolveEmailToAuthUserId(emailOrName: string): Promise<string | null> {
  if (!emailOrName) return null;

  const normalized = normalizeIdentity(emailOrName);
  if (!normalized) return null;

  // Check cache first
  if (normalizedIdentityCache.has(normalized)) {
    const cached = normalizedIdentityCache.get(normalized);
    const cacheTime = cacheTimes.get(normalized) || 0;
    if (Date.now() - cacheTime < CACHE_TTL) {
      return cached?.auth_user_id || null;
    }
  }

  try {
    // Try exact email match first
    const { data: exactMatch } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .ilike('email', normalized)
      .maybeSingle();

    if (exactMatch) {
      normalizedIdentityCache.set(normalized, {
        normalized_email: normalized,
        auth_user_id: exactMatch.id,
        auth_user_name: exactMatch.full_name,
        cscart_admin_id: null,
        cscart_name: null,
        cscart_email: null,
        cscart_login: null
      });
      cacheTimes.set(normalized, Date.now());
      return exactMatch.id;
    }

    // Fallback: try matching full_name
    const { data: nameMatch } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .ilike('full_name', `%${normalized}%`)
      .maybeSingle();

    if (nameMatch) {
      normalizedIdentityCache.set(normalized, {
        normalized_email: normalizeIdentity(nameMatch.email),
        auth_user_id: nameMatch.id,
        auth_user_name: nameMatch.full_name,
        cscart_admin_id: null,
        cscart_name: null,
        cscart_email: null,
        cscart_login: null
      });
      cacheTimes.set(normalized, Date.now());
      return nameMatch.id;
    }

    // Not found
    normalizedIdentityCache.set(normalized, null);
    cacheTimes.set(normalized, Date.now());
    return null;
  } catch (error) {
    console.error(`Failed to resolve email to auth user: ${emailOrName}`, error);
    return null;
  }
}

/**
 * Resolve email to CS-Cart admin user ID
 * @param email Email address to lookup in CS-Cart
 * @returns CS-Cart admin ID if found, null otherwise
 */
export async function resolveEmailToCsCartId(email: string): Promise<string | null> {
  if (!email) return null;

  const normalized = normalizeIdentity(email);
  if (!normalized) return null;

  try {
    const { data } = await supabase
      .from('cs_cart_admin_users')
      .select('id, email')
      .ilike('email', normalized)
      .maybeSingle();

    return data?.id || null;
  } catch (error) {
    console.error(`Failed to resolve email to CS-Cart admin: ${email}`, error);
    return null;
  }
}

/**
 * Get full identity information (auth + CS-Cart)
 * @param emailOrName Email or name to lookup
 * @returns Full identity object with both auth and CS-Cart info
 */
export async function getFullIdentity(emailOrName: string): Promise<NormalizedIdentity | null> {
  if (!emailOrName) return null;

  const normalized = normalizeIdentity(emailOrName);
  if (!normalized) return null;

  // Check cache
  if (normalizedIdentityCache.has(normalized)) {
    const cached = normalizedIdentityCache.get(normalized);
    const cacheTime = cacheTimes.get(normalized) || 0;
    if (cached && Date.now() - cacheTime < CACHE_TTL) {
      return cached;
    }
  }

  try {
    // Get auth user
    const { data: authUser } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .ilike('email', normalized)
      .maybeSingle();

    if (!authUser) {
      normalizedIdentityCache.set(normalized, null);
      cacheTimes.set(normalized, Date.now());
      return null;
    }

    // Get CS-Cart admin
    const { data: csCartAdmin } = await supabase
      .from('cs_cart_admin_users')
      .select('id, email, first_name, last_name, cs_cart_user_id')
      .ilike('email', normalizeIdentity(authUser.email))
      .maybeSingle();

    const identity: NormalizedIdentity = {
      normalized_email: normalized,
      auth_user_id: authUser.id,
      auth_user_name: authUser.full_name,
      cscart_admin_id: csCartAdmin?.id || null,
      cscart_name: [csCartAdmin?.first_name, csCartAdmin?.last_name].filter(Boolean).join(' ').trim() || null,
      cscart_email: csCartAdmin?.email || null,
      cscart_login: csCartAdmin?.cs_cart_user_id || null
    };

    normalizedIdentityCache.set(normalized, identity);
    cacheTimes.set(normalized, Date.now());
    return identity;
  } catch (error) {
    console.error(`Failed to get full identity: ${emailOrName}`, error);
    return null;
  }
}

/**
 * Resolve an email from a field that might be in different formats
 * Useful for analytics_calls.admin_user, analytics_orders.issuer_email, etc.
 * @param fieldValue Value that might be an email, name, or partial name
 * @returns Resolved user ID if found, null otherwise
 */
export async function resolveUserFromField(fieldValue: unknown): Promise<string | null> {
  if (!fieldValue) return null;

  const normalized = normalizeIdentity(String(fieldValue));
  if (!normalized || normalized.length < 2) return null;

  try {
    // Try email match first
    const { data: emailMatch } = await supabase
      .from('profiles')
      .select('id')
      .ilike('email', normalized)
      .maybeSingle();

    if (emailMatch) return emailMatch.id;

    // Try name match
    const { data: nameMatch } = await supabase
      .from('profiles')
      .select('id')
      .ilike('full_name', `%${normalized}%`)
      .maybeSingle();

    if (nameMatch) return nameMatch.id;

    // Try CS-Cart admin email match
    const { data: csCartMatch } = await supabase
      .from('cs_cart_admin_users')
      .select('email')
      .ilike('email', normalized)
      .maybeSingle();

    if (csCartMatch) {
      // Found in CS-Cart, now find matching profile
      const { data: profileMatch } = await supabase
        .from('profiles')
        .select('id')
        .ilike('email', normalizeIdentity(csCartMatch.email))
        .maybeSingle();
      
      if (profileMatch) return profileMatch.id;
    }

    return null;
  } catch (error) {
    console.error(`Failed to resolve user from field: ${fieldValue}`, error);
    return null;
  }
}

/**
 * Batch resolve multiple emails to user IDs
 * More efficient than individual lookups
 * @param emails Array of email addresses
 * @returns Map of email -> user_id
 */
export async function batchResolveEmails(
  emails: string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();

  if (!emails || emails.length === 0) return result;

  // Remove duplicates and normalize
  const uniqueEmails = Array.from(new Set(emails.map(normalizeIdentity)));

  try {
    // Query profiles with them all at once
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email')
      .in('email', uniqueEmails);

    (profiles || []).forEach((profile: any) => {
      const normalized = normalizeIdentity(profile.email);
      result.set(normalized, profile.id);
    });

    return result;
  } catch (error) {
    console.error('Failed to batch resolve emails', error);
    return result;
  }
}

/**
 * Clear the normalization cache (call periodically or on data changes)
 */
export function clearNormalizationCache(): void {
  normalizedIdentityCache.clear();
  cacheTimes.clear();
}

/**
 * Get cache statistics (for debugging)
 */
export function getCacheStats(): {
  cacheSize: number;
  cachedEmails: string[];
} {
  return {
    cacheSize: normalizedIdentityCache.size,
    cachedEmails: Array.from(normalizedIdentityCache.keys())
  };
}

// ============================================================================
// Usage Examples
// ============================================================================

/*
// Example 1: Resolve email to user ID
const userId = await resolveEmailToAuthUserId('john@example.com');
console.log('User ID:', userId); // uuid-123

// Example 2: Resolve analytics_calls.admin_user field
const adminUserId = await resolveUserFromField('JOHN SMITH');
console.log('Admin User ID:', adminUserId); // uuid-123

// Example 3: Get full identity info
const identity = await getFullIdentity('JOHN@EXAMPLE.COM');
console.log('Identity:', identity);
// {
//   normalized_email: 'john@example.com',
//   auth_user_id: 'uuid-123',
//   auth_user_name: 'John Smith',
//   cscart_admin_id: 'b1e2f3a4-...-uuid',
//   cscart_name: 'John Smith',
//   cscart_email: 'john@example.com',
//   cscart_login: 'john'
// }

// Example 4: Batch resolve (efficient for many emails)
const emails = ['john@example.com', 'karim@company.com', 'unknown@test.com'];
const mapping = await batchResolveEmails(emails);
console.log('Mapping:', mapping);
// Map {
// 'john@example.com' => 'uuid-123',
// 'karim@company.com' => 'uuid-456'
//   // 'unknown@test.com' is not in map (not found)
// }

// Example 5: In your API code
async function getTeamPerformance(dateRange) {
  const { data: profiles } = await supabase.from('profiles').select('id, full_name, email');
  
  const enriched = await Promise.all(
    (profiles || []).map(async (profile) => {
      // Get visits using user_id (already correct)
      const { data: visits } = await supabase
        .from('visits')
        .select('id')
        .eq('user_id', profile.id)
        .gte('created_at', dateRange.start);
      
      // Get calls using user_id (already correct)
      const { data: calls } = await supabase
        .from('calls_submit')
        .select('id')
        .eq('user_id', profile.id)
        .gte('created_at', dateRange.start);
      
      return {
        id: profile.id,
        name: profile.full_name,
        visits: visits?.length || 0,
        calls: calls?.length || 0
      };
    })
  );
  
  return enriched;
}

// Example 6: Migrating data - update targets to have user_id
async function migrateTargetsWithUserId() {
  const { data: targets } = await supabase.from('targets').select('*');
  
  for (const target of targets || []) {
    if (!target.user_id && target.email) {
      const userId = await resolveEmailToAuthUserId(target.email);
      if (userId) {
        await supabase
          .from('targets')
          .update({ user_id: userId })
          .eq('id', target.id);
      }
    }
  }
}
*/

import { supabase } from '../../lib/supabase';

// Re-export supabase for use in services
export { supabase };

let cachedLookups: NormalizationLookups | null = null;

export interface NormalizationLookups {
  customers: Map<string, any>;
  agents: Map<string, any>;
  loadedAt: number;
}

export async function fetchNormalizationLookups(): Promise<NormalizationLookups> {
  if (cachedLookups && Date.now() - cachedLookups.loadedAt < 5 * 60 * 1000) {
    return cachedLookups;
  }

  try {
    const [customersRes, targetsRes] = await Promise.all([
       supabase.from('customers_import').select('customerid, customer_name, phone_number, customer_email'),
       supabase.from('targets').select('email, Name, target_calls, target_visits')
      // supabase.from('customers_import').select('*'),
      // supabase.from('targets').select('*')
    ]);

    const customers = new Map<string, any>();
    (customersRes.data || []).forEach((row: any) => {
      const id = String(row?.customerid || '').trim();
      if (!id) return;
      customers.set(id, {
        id,
        name: row?.customer_name || '',
        phone: row?.phone_number || '',
        email: row?.customer_email || '',
        status: '',
        rawData: row
      });
    });

    const agents = new Map<string, any>();
    [...(targetsRes.data || [])].forEach((row: any) => {
      const email = String(row?.email || '').trim().toLowerCase();
      if (!email) return;
      agents.set(email, {
        email,
        name: row?.Name || '',
        targetCalls: row?.target_calls ?? null,
        targetVisits: row?.target_visits ?? null,
        rawData: row
      });
    });
    
    cachedLookups = {
      customers,
      agents,
      loadedAt: Date.now()
    };

    return cachedLookups;
  } catch (error) {
    console.error('Error fetching normalization lookups:', error);
    return {
      customers: new Map(),
      agents: new Map(),
      loadedAt: Date.now()
    };
  }
}

export function invalidateNormalizationLookups() {
  cachedLookups = null;
}  


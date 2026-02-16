import { create } from 'zustand';
import { AuditLog, Customer, Visit, Call, Coordinates, UserState, UserRole } from './types';
import { api } from './services/api';
import { calculateDistance } from './utils/location';
import { supabase } from './lib/supabase';
import { AUDIT_VIEWER_ROLE_VALUES } from './constants/roles';

interface ActiveVisit {
  customerId: string;
  startTime: number;
  startLocation: Coordinates; // Added for Geofence check
}

interface ActiveCall {
  customerId: string;
  startTime: number;
}

type AuditPayload = Record<string, string | number | boolean | null>;

interface AppState {
  // Data
  customers: Customer[];
  visits: Visit[];
  calls: Call[];
  user: UserState;
  auditLogs: AuditLog[];
  
  // Visit State
  activeVisit: ActiveVisit | null;
  
  // Call State
  activeCall: ActiveCall | null;
  
  // UI State
  isLoading: boolean;
  authLoading: boolean; // Track auth initialization
  searchQuery: string;
  activeFilter: string; // 'all' | 'target' | 'nearby'
  
  // Actions
  setSearchQuery: (query: string) => void;
  setFilter: (filter: string) => void;
  setUserLocation: (location: Coordinates) => void;
  setUser: (user: Partial<UserState>) => void;
  fetchCustomers: () => Promise<void>;
  fetchCalls: () => Promise<void>;
  
  // Visit Workflow
  startVisit: (customerId: string, location: Coordinates) => void;
  endVisit: () => void;
  checkIn: (visit: Omit<Visit, 'id'>) => Promise<void>;
  consumeOverride: () => Promise<boolean>;
  
  // Call Workflow
  startCall: (customerId: string) => void;
  endCall: () => void;
  
  // Admin Telemetry
  logActivity: (action: string, component: string, payload?: AuditPayload) => Promise<void>;
  fetchAuditLogs: () => Promise<void>;
  
  // Auth
  initializeAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

const ACTIVE_VISIT_KEY = 'salespro_active_visit';
const ACTIVE_CALL_KEY = 'salespro_active_call';
const OVERRIDE_STATE_KEY_PREFIX = 'salespro_override_state:';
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

// Debounce helper for location updates
let locationDebounceTimer: NodeJS.Timeout | null = null;
const LOCATION_DEBOUNCE_MS = 500; // 500ms debounce for location updates

// Auth initialization guard (prevents duplicate listeners in React StrictMode)
let authInitialized = false;
let authSubscription: { unsubscribe: () => void } | null = null;
let profileInitInFlight: Promise<void> | null = null;
let profileInitUserId: string | null = null;
const AUDIT_VIEWER_ROLES = new Set<UserRole>(
  AUDIT_VIEWER_ROLE_VALUES as readonly UserRole[]
);

const getOverrideStateKey = (userId: string) => `${OVERRIDE_STATE_KEY_PREFIX}${userId}`;

const loadOverrideState = (
  userId: string
): { dailyOverridesUsed: number; lastOverrideDate: string | null } => {
  try {
    const raw = localStorage.getItem(getOverrideStateKey(userId));
    if (!raw) return { dailyOverridesUsed: 0, lastOverrideDate: null };
    const parsed = JSON.parse(raw);
    return {
      dailyOverridesUsed:
        typeof parsed?.dailyOverridesUsed === 'number' ? parsed.dailyOverridesUsed : 0,
      lastOverrideDate: typeof parsed?.lastOverrideDate === 'string' ? parsed.lastOverrideDate : null,
    };
  } catch {
    return { dailyOverridesUsed: 0, lastOverrideDate: null };
  }
};

const saveOverrideState = (
  userId: string,
  state: { dailyOverridesUsed: number; lastOverrideDate: string | null }
) => {
  try {
    localStorage.setItem(getOverrideStateKey(userId), JSON.stringify(state));
  } catch {
    // Ignore persistence failures and keep memory state.
  }
};

// Helper to check if location changed significantly (more than 50m)
const hasLocationChanged = (oldLoc: Coordinates | null, newLoc: Coordinates): boolean => {
  if (!oldLoc) return true;
  const distance = calculateDistance(oldLoc, newLoc);
  return distance > 0.05; // 50 meters in km
};

export const useStore = create<AppState>((set, get) => ({
  customers: [],
  visits: [],
  calls: [],
  auditLogs: [],
  user: {
    location: null,
    isAuthenticated: false,
    name: "Guest",
    role: UserRole.SALES,
    dailyOverridesUsed: 0,
    lastOverrideDate: null,
    targetVisits: 15,
    targetCalls: 10,
    targetQuotations: 0
  },
    // Admin Telemetry
    logActivity: async (action, component, payload) => {
      const { user } = get();
      if (!user.id) throw new Error('User ID missing for audit log');
      const result = await api.createAuditLog({
        user_id: user.id,
        user_name: user.name,
        user_role: user.role,
        action_type: action,
        component: component,
        payload: payload || {}
      });
      
      if (!result) {
        devWarn(`⚠️ Audit log may not have been recorded for action: ${action}`);
      }
    },

    fetchAuditLogs: async () => {
      const { user } = get();
      if (!AUDIT_VIEWER_ROLES.has(user.role)) {
        set({ auditLogs: [] });
        return;
      }
      try {
        const logs = await api.fetchAuditLogs();
        set({ auditLogs: logs });
      } catch (e) {
        console.error(e);
      }
    },
  activeVisit: (() => {
    try {
        const saved = localStorage.getItem(ACTIVE_VISIT_KEY);
        return saved ? JSON.parse(saved) : null;
    } catch (e) {
        devWarn("Failed to parse active visit from localStorage", e);
        return null;
    }
  })(),
  activeCall: (() => {
    try {
        const saved = localStorage.getItem(ACTIVE_CALL_KEY);
        return saved ? JSON.parse(saved) : null;
    } catch (e) {
        devWarn("Failed to parse active call from localStorage", e);
        return null;
    }
  })(),
  isLoading: false,
  authLoading: true,
  searchQuery: '',
  activeFilter: 'all',

  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilter: (filter) => set({ activeFilter: filter }),
  
  setUserLocation: (location) => {
    const state = get();
    
    // Skip if location hasn't changed significantly
    if (!hasLocationChanged(state.user.location, location)) {
      return;
    }
    
    // Clear existing debounce timer
    if (locationDebounceTimer) {
      clearTimeout(locationDebounceTimer);
    }
    
    // Update user location immediately (for UI responsiveness)
    set((state) => ({
      user: { ...state.user, location }
    }));
    
    // Debounce the expensive distance recalculation
    locationDebounceTimer = setTimeout(() => {
      set((state) => {
        // Only recalculate if we have customers
        if (state.customers.length === 0) {
          return {};
        }
        
        const updatedCustomers = state.customers.map(c => ({
          ...c,
          distance: calculateDistance(location, c.location)
        })).sort((a, b) => (a.distance || 0) - (b.distance || 0));

        return { customers: updatedCustomers };
      });
    }, LOCATION_DEBOUNCE_MS);
  },

  setUser: (userData) => set((state) => ({ 
    user: { ...state.user, ...userData } 
  })),

  fetchCustomers: async () => {
    set({ isLoading: true });
    try {
      const customers = await api.fetchCustomers();
      const currentLocation = get().user.location;
      
      let processedCustomers = customers;
      // Only recalculate distances if location exists and customers list changed
      if (currentLocation && customers.length > 0) {
        processedCustomers = customers.map(c => ({
          ...c,
          distance: calculateDistance(currentLocation, c.location)
        })).sort((a, b) => (a.distance || 0) - (b.distance || 0));
      }

      set({ customers: processedCustomers, isLoading: false });
    } catch (error) {
      console.error("Failed to fetch customers", error);
      set({ isLoading: false });
    }
  },

  fetchCalls: async () => {
    try {
      const calls = await api.fetchCalls();
      set({ calls });
    } catch (error) {
      console.error("Failed to fetch calls", error);
    }
  },

  startVisit: (customerId, location) => {
    const newVisit = { customerId, startTime: Date.now(), startLocation: location };
    try {
      localStorage.setItem(ACTIVE_VISIT_KEY, JSON.stringify(newVisit));
      set({ activeVisit: newVisit });
    } catch (e) {
      devWarn("Failed to save active visit to localStorage", e);
      set({ activeVisit: newVisit }); // Still set in memory
    }
  },

  endVisit: () => {
    localStorage.removeItem(ACTIVE_VISIT_KEY);
    set({ activeVisit: null });
  },

  startCall: (customerId) => {
    const newCall = { customerId, startTime: Date.now() };
    try {
      localStorage.setItem(ACTIVE_CALL_KEY, JSON.stringify(newCall));
      set({ activeCall: newCall });
    } catch (e) {
      devWarn("Failed to save active call to localStorage", e);
      set({ activeCall: newCall });
    }
  },

  endCall: () => {
    localStorage.removeItem(ACTIVE_CALL_KEY);
    set({ activeCall: null });
  },

  checkIn: async (visitData) => {
    set({ isLoading: true });
    try {
        const newVisit = await api.submitVisit(visitData);
        set(state => ({
            visits: [newVisit, ...state.visits],
            isLoading: false,
            activeVisit: null // Ensure active visit is cleared on submit
        }));
        localStorage.removeItem(ACTIVE_VISIT_KEY);
    } catch (e) {
        console.error(e);
        set({ isLoading: false });
        throw e;
    }
  },

  consumeOverride: async () => {
    const state = get();
    const userId = state.user.id;
    if (!userId) return false;

    // Check if limits exceeded locally first
    const today = new Date().toISOString().split('T')[0];
    let used = state.user.dailyOverridesUsed;
    
    // Reset if new day
    if (state.user.lastOverrideDate !== today) {
        used = 0;
    }

    if (used >= 3) return false;

    const newCount = used + 1;
    
    // Optimistic update
    set(s => ({
        user: { ...s.user, dailyOverridesUsed: newCount, lastOverrideDate: today }
    }));

    saveOverrideState(userId, {
      dailyOverridesUsed: newCount,
      lastOverrideDate: today,
    });

    try {
      await get().logActivity('geofence_override', 'checkin', {
        overridesUsed: newCount,
        date: today,
      });
    } catch {
      // Ignore audit failures for override usage.
    }

    return true;
  },

  initializeAuth: async () => {
    // Prevent multiple simultaneous initialization attempts
    if (authInitialized) {
      devLog('✅ Auth already initialized, skipping');
      return;
    }

    authInitialized = true;
    set({ authLoading: true });
    devLog('🔐 Starting auth initialization...');

    try {
      // Get current session (restored from browser storage automatically by Supabase)
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('❌ Error getting session:', error);
        set({ authLoading: false });
        return;
      }

      if (session) {
        devLog('✨ Session found, initializing user profile...');
        await initializeUserProfileOnce(session.user.id, session.user);
      } else {
        devLog('⚪ No session found, user is not authenticated');
        // Set authLoading to false immediately when no session
        set({ authLoading: false });
      }

      // Clean up old subscription if it exists
      if (authSubscription) {
        authSubscription.unsubscribe();
      }

      // Listen for auth state changes (login/logout/token refresh)
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
        devLog(`📡 Auth event: ${event}`);
        
        if (!newSession || event === 'SIGNED_OUT') {
          devLog('👋 User signed out');
          setSignedOutState();
          return;
        }

        const currentUser = get().user;
        const isSameUser = currentUser.isAuthenticated && currentUser.id === newSession.user.id;

        // Skip re-initialization for token refresh of same user
        if (event === 'TOKEN_REFRESHED' && isSameUser) {
          devLog('🔄 Token refreshed for same user');
          return;
        }

        devLog(`🔄 Auth state changed, initializing profile for user: ${newSession.user.id}`);
        await initializeUserProfileOnce(newSession.user.id, newSession.user);
      });

      authSubscription = subscription;
      devLog('✅ Auth initialization complete, listening for changes');
    } catch (error) {
      console.error('❌ Auth initialization failed:', error);
      set({ authLoading: false });
    }
  },

  logout: async () => {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch (error) {
        console.error('Logout failed:', error);
      } finally {
        setSignedOutState();
      }
  }
}));

function setSignedOutState() {
  profileInitInFlight = null;
  profileInitUserId = null;

  useStore.setState(() => ({
    user: {
      location: null,
      isAuthenticated: false,
      name: 'Guest',
      role: UserRole.SALES,
      dailyOverridesUsed: 0,
      lastOverrideDate: null,
      targetVisits: 15,
      targetCalls: 10,
      targetQuotations: 0
    },
    visits: []
  }));
}

async function initializeUserProfileOnce(userId: string, authUser: any) {
  const currentState = useStore.getState();
  if (currentState.user.isAuthenticated && currentState.user.id === userId) {
    return;
  }

  if (profileInitInFlight && profileInitUserId === userId) {
    await profileInitInFlight;
    return;
  }

  profileInitUserId = userId;
  profileInitInFlight = initializeUserProfile(userId, authUser);

  try {
    await profileInitInFlight;
  } finally {
    if (profileInitUserId === userId) {
      profileInitInFlight = null;
      profileInitUserId = null;
    }
  }
}

// ============================================================================
// HELPER FUNCTION - Initialize user profile with retry logic
// ============================================================================
async function initializeUserProfile(userId: string, authUser: any) {
  const maxRetries = 3;
  const delayMs = 300; // Wait 300ms between retries for trigger to create profile

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      devLog(`Fetching profile (attempt ${attempt}/${maxRetries})...`);

      const profile = await api.fetchUserProfile(userId);
      
      if (!profile) {
        throw new Error('Profile fetch returned null');
      }

      // Validate profile schema
      if (typeof profile.id !== 'string') {
        throw new Error('Invalid profile: missing or invalid id');
      }
      if (typeof profile.email !== 'string') {
        throw new Error('Invalid profile: missing or invalid email');
      }

      const targets = await api.fetchUserTargets();
      const primaryTarget = targets[0];
      const targetVisits = primaryTarget?.target_visits ?? 15;
      const targetCalls = primaryTarget?.target_calls ?? 10;
      const targetQuotations = primaryTarget?.target_quotations ?? 0;
      const overrideState = loadOverrideState(userId);
      const finalName = profile.full_name || authUser.user_metadata?.full_name || 'Sales Rep';
      const role = (profile.role || UserRole.USER) as UserRole;

      devLog('Profile loaded successfully:', { name: finalName, role });

      useStore.setState(state => ({
        user: {
          ...state.user,
          isAuthenticated: true,
          email: authUser.email,
          id: authUser.id,
          name: finalName,
          role,
          dailyOverridesUsed: overrideState.dailyOverridesUsed,
          lastOverrideDate: overrideState.lastOverrideDate,
          targetVisits,
          targetCalls,
          targetQuotations
        },
        authLoading: false // Mark auth as complete
      }));

      // Load user's data
      try {
        const visits = await api.fetchVisits();
        const calls = await api.fetchCalls();
        useStore.setState({ visits, calls });
      } catch (dataError) {
        devWarn('Could not load user data, but profile is set:', dataError);
      }

      return; // Success - exit function
    } catch (error: any) {
      devWarn(`Attempt ${attempt} failed:`, error);

      // Log detailed error information
      if (error?.message || error?.code) {
        console.error('Error Details:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
          status: error.status
        });
      }

      if (attempt < maxRetries) {
        // Wait before retrying
        devLog(`Retrying in ${delayMs}ms...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      } else {
        // All retries failed
        console.error('Could not load user profile after retries');
        console.error('User may not have a profile yet. This can happen if:');
        console.error('1. Database trigger failed to create profile');
        console.error('2. RLS policies are blocking profile access');
        console.error('3. Database connection is unstable');
        console.error('4. Tables do not exist (run supabase_schema.sql)');
        console.error('5. RLS policies have SQL errors (check Supabase logs)');

        // Set user as authenticated but with defaults
        useStore.setState(state => ({
          user: {
            ...state.user,
            isAuthenticated: true,
            email: authUser.email,
            id: authUser.id,
            name: authUser.user_metadata?.full_name || 'Sales Rep',
            role: UserRole.SALES,
            dailyOverridesUsed: 0,
            lastOverrideDate: null,
            targetVisits: 15,
            targetCalls: 10,
            targetQuotations: 0
          },
          authLoading: false // Mark auth as complete even though profile failed
        }));
      }
    }
  }
}


/**
 * Dhyafatech Management - Console Debugging Commands
 * 
 * Run these commands in your browser console (F12) to debug issues
 * All return promises, so you can await them
 */

// ============================================================================
// 1. AUTH DEBUGGING
// ============================================================================

// Check current auth session
async function checkAuth() {
  const { data: { session }, error } = await (window as any).supabase.auth.getSession();
  console.log('📋 Auth Session:', { 
    authenticated: !!session,
    userId: session?.user.id,
    email: session?.user.email,
    error 
  });
  return session;
}

// Get current user
async function getCurrentUser() {
  const { data: { user }, error } = await (window as any).supabase.auth.getUser();
  console.log('👤 Current User:', { 
    id: user?.id,
    email: user?.email,
    metadata: user?.user_metadata,
    error 
  });
  return user;
}

// Check user profile in database
async function checkProfile(userId?: string) {
  const id = userId || (await getCurrentUser())?.id;
  if (!id) return console.error('❌ No user ID provided');
  
  const { data, error } = await (window as any).supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();
  
  console.log('📁 User Profile:', { id, data, error });
  return data;
}

// ============================================================================
// 2. DATA DEBUGGING
// ============================================================================

// Check customers table
async function checkCustomers() {
  const { data, error, count } = await (window as any).supabase
    .from('customers_import')
    .select('*', { count: 'exact' })
    .limit(5);
  
  console.log('🏢 Customers Sample:', { 
    total: count,
    sample: data?.slice(0, 3),
    error 
  });
  return { total: count, sample: data };
}

// Check user visits
async function checkVisits(userId?: string) {
  const id = userId || (await getCurrentUser())?.id;
  if (!id) return console.error('❌ No user ID provided');
  
  const { data, error, count } = await (window as any).supabase
    .from('visits')
    .select('*', { count: 'exact' })
    .eq('user_id', id);
  
  console.log('📍 User Visits:', { 
    total: count,
    sample: data?.slice(0, 3),
    error 
  });
  return { total: count, visits: data };
}

// Check user calls
async function checkCalls(userId?: string) {
  const id = userId || (await getCurrentUser())?.id;
  if (!id) return console.error('❌ No user ID provided');
  
  const { data, error, count } = await (window as any).supabase
    .from('calls_submit')
    .select('*', { count: 'exact' })
    .eq('user_id', id);
  
  console.log('☎️  User Calls:', { 
    total: count,
    sample: data?.slice(0, 3),
    error 
  });
  return { total: count, calls: data };
}

// ============================================================================
// 3. RLS & PERMISSIONS DEBUGGING
// ============================================================================

// Test RLS policies - try to insert test data
async function testRLSInsert() {
  const { data: { user } } = await (window as any).supabase.auth.getUser();
  if (!user) return console.error('❌ Not authenticated');
  
  const testVisit = {
    user_id: user.id,
    customer_id: 'TEST-' + Date.now(),
    customer_name: 'RLS Test',
    decision_maker_status: 'test',
    interest_level: 'test',
    next_action: 'test',
    lat: 24.7548,
    lng: 46.7063
  };
  
  const { data, error } = await (window as any).supabase
    .from('visits')
    .insert(testVisit);
  
  console.log('🔐 RLS Insert Test:', { 
    success: !error,
    data,
    error: error?.message 
  });
  
  return { success: !error, error };
}

// Check what tables user can access
async function testTableAccess() {
  const tables = ['profiles', 'customers_import', 'visits', 'calls_submit', 'location_tracking', 'targets', 'audit_logs'];
  const results = {};
  
  for (const table of tables) {
    try {
      const { error } = await (window as any).supabase
        .from(table)
        .select('count', { count: 'exact', head: true });
      
      results[table] = { accessible: !error, error: error?.message };
    } catch (e) {
      results[table] = { accessible: false, error: e.message };
    }
  }
  
  console.table(results);
  return results;
}

// ============================================================================
// 4. STORE STATE DEBUGGING
// ============================================================================

// Check Zustand store state
function checkStoreState() {
  const store = (window as any).useStore();
  console.log('🎯 Store State:', {
    user: store.user,
    customersCount: store.customers.length,
    visitsCount: store.visits.length,
    callsCount: store.calls.length,
    activeVisit: store.activeVisit,
    activeCall: store.activeCall,
    isLoading: store.isLoading,
    authLoading: store.authLoading
  });
  return store;
}

// Watch store changes (logs every change)
function watchStoreChanges() {
  const store = (window as any).useStore;
  const unsubscribe = store.subscribe((state) => {
    console.log('🔄 Store Updated:', {
      user: { id: state.user.id, name: state.user.name },
      customers: state.customers.length,
      visits: state.visits.length,
      loading: state.isLoading
    });
  });
  console.log('👁️  Watching store changes. Call unsubscribe() to stop');
  return unsubscribe;
}

// ============================================================================
// 5. API DEBUGGING
// ============================================================================

// Test API function directly
async function testAPI(functionName, ...args) {
  try {
    const api = (window as any).api;
    if (!api[functionName]) return console.error(`❌ API function not found: ${functionName}`);
    
    const result = await api[functionName](...args);
    console.log(`✅ ${functionName} result:`, result);
    return result;
  } catch (error) {
    console.error(`❌ ${functionName} error:`, error);
    return null;
  }
}

// Test fetch customers
async function testFetchCustomers() {
  return testAPI('fetchCustomers');
}

// Test fetch user profile
async function testFetchProfile(userId?: string) {
  const id = userId || (await getCurrentUser())?.id;
  return testAPI('fetchUserProfile', id);
}

// ============================================================================
// 6. PERFORMANCE DEBUGGING
// ============================================================================

// Time how long an API call takes
async function timeAPICall(functionName, ...args) {
  console.time(`⏱️  ${functionName}`);
  try {
    const result = await testAPI(functionName, ...args);
    console.timeEnd(`⏱️  ${functionName}`);
    return result;
  } catch (e) {
    console.timeEnd(`⏱️  ${functionName}`);
    throw e;
  }
}

// ============================================================================
// 7. COMPREHENSIVE HEALTH CHECK
// ============================================================================

async function healthCheck() {
  console.log('🏥 RUNNING HEALTH CHECK...\n');
  
  const checks = {
  '✅ Supabase Client': (window as any).supabase ? 'OK' : 'MISSING',
  '✅ Store Available': (window as any).useStore ? 'OK' : 'MISSING',
  '✅ API Available': (window as any).api ? 'OK' : 'MISSING'
  };
  
  console.table(checks);
  
  console.log('\n📊 Auth Status:');
  const session = await checkAuth();
  
  if (session) {
    console.log('\n👤 Profile Status:');
    await checkProfile(session.user.id);
    
    console.log('\n📊 Data Access:');
    await testTableAccess();
    
    console.log('\n📦 Data Counts:');
    await checkVisits(session.user.id);
    await checkCalls(session.user.id);
  }
  
  console.log('\n🎯 Store State:');
  checkStoreState();
  
  console.log('\n✅ Health check complete!');
}

// ============================================================================
// 8. SETUP IN CONSOLE
// ============================================================================

// Make all functions available globally
if (typeof window !== 'undefined') {
  Object.assign(window, {
    // Auth
    checkAuth,
    getCurrentUser,
    checkProfile,
    
    // Data
    checkCustomers,
    checkVisits,
    checkCalls,
    
    // RLS
    testRLSInsert,
    testTableAccess,
    
    // Store
    checkStoreState,
    watchStoreChanges,
    
    // API
    testAPI,
    testFetchCustomers,
    testFetchProfile,
    timeAPICall,
    
    // Health
    healthCheck
  });
  
  console.log(`
🎯 Dhyafatech Management - Debugging Tools Ready!

Available commands:
  checkAuth()           - Check authentication status
  getCurrentUser()      - Get current user
  checkProfile(id?)     - Check user profile
  checkCustomers()      - Sample customers
  checkVisits(id?)      - User visits
  checkCalls(id?)       - User calls
  testTableAccess()     - Test which tables you can access
  checkStoreState()     - Check Zustand store
  watchStoreChanges()   - Watch for store updates
  testAPI(name, ...args) - Call any API function
  healthCheck()         - Run full health check

Try: await healthCheck()
  `);
}

export {
  checkAuth,
  getCurrentUser,
  checkProfile,
  checkCustomers,
  checkVisits,
  checkCalls,
  testRLSInsert,
  testTableAccess,
  checkStoreState,
  watchStoreChanges,
  testAPI,
  healthCheck
};

/**
 * Diagnostic utility to check Supabase connection and database health
 * Run this in the browser console: window.diagnoseSupabase()
 */

import { supabase } from '../lib/supabase';

const missingTableErrorCodes = new Set(['PGRST204', 'PGRST205', '42P01']);

const isMissingTableError = (error: any): boolean => {
  const message = String(error?.message || '').toLowerCase();
  return (
    missingTableErrorCodes.has(String(error?.code || '')) ||
    message.includes('does not exist') ||
    message.includes('could not find the table') ||
    /relation .* does not exist/.test(message)
  );
};

const getTableSetupSolution = (_tableName: string): string =>
'Run supabase_schema.sql in Supabase SQL Editor';

export async function diagnoseSupabase() {
  console.log('🔍 Starting Supabase Diagnostics...\n');
  
  const results: any = {
    connection: null,
    auth: null,
    tables: {},
    rls: {},
    errors: []
  };
  
  try {
    // 1. Check connection
    console.log('1️⃣ Checking Supabase connection...');
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    results.connection = {
      connected: !sessionError,
      hasSession: !!session,
      userId: session?.user?.id || null,
      email: session?.user?.email || null,
      error: sessionError
    };
    
    if (sessionError) {
      results.errors.push({ step: 'connection', error: sessionError });
      console.error('❌ Connection failed:', sessionError);
    } else {
      console.log('✅ Connection successful');
      console.log('   User ID:', session?.user?.id);
      console.log('   Email:', session?.user?.email);
    }
    
    if (!session?.user) {
      console.warn('⚠️  No active session. Some tests will be limited.');
      return results;
    }
    
    const userId = session.user.id;
    
    // 2. Check authentication
    console.log('\n2️⃣ Checking authentication...');
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    results.auth = {
      authenticated: !!user && !userError,
      userId: user?.id || null,
      error: userError
    };
    
    if (userError) {
      results.errors.push({ step: 'auth', error: userError });
      console.error('❌ Auth check failed:', userError);
    } else {
      console.log('✅ Authentication valid');
    }
    
    // 3. Check each table
    const tables = [
      { name: 'profiles', test: async () => {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, role')
          .eq('id', userId)
          .maybeSingle();
        return { data, error };
      }},
      { name: 'visits', test: async () => {
        const { data, error } = await supabase
          .from('visits')
          .select('id')
          .limit(1);
        return { data, error };
      }},
      { name: 'calls_submit', test: async () => {
        const { data, error } = await supabase
          .from('calls_submit')
          .select('id')
          .limit(1);
        return { data, error };
      }},
      { name: 'targets', test: async () => {
        const { data, error } = await supabase
          .from('targets')
          .select('email')
          .limit(1);
        return { data, error };
      }},
      { name: 'location_tracking', test: async () => {
        const { data, error } = await supabase
          .from('location_tracking')
          .select('id')
          .limit(1);
        return { data, error };
      }},
      { name: 'audit_logs', test: async () => {
        const { data, error } = await supabase
          .from('audit_logs')
          .select('id')
          .limit(1);
        return { data, error };
      }},
      { name: 'customers_import', test: async () => {
        const { data, error } = await supabase
          .from('customers_import')
          .select('customerid')
          .limit(1);
        return { data, error };
      }},
      { name: 'analytics_quotations', test: async () => {
        const { data, error } = await supabase
          .from('analytics_quotations')
          .select('id')
          .limit(1);
        return { data, error };
      }},
      { name: 'cscart_orders', test: async () => {
        const { data, error } = await supabase
          .from('cscart_orders')
          .select('order_id')
          .limit(1);
        return { data, error };
      }}
    ];
    
    console.log('\n3️⃣ Checking database tables...');
    for (const table of tables) {
      try {
        const result = await table.test();
        const hasError = !!result.error;
        const errorCode = result.error?.code;
        const errorMessage = result.error?.message;
        
        results.tables[table.name] = {
          exists: !isMissingTableError(result.error),
          accessible: !hasError,
          error: result.error,
          rowCount: Array.isArray(result.data) ? result.data.length : 0
        };
        
        if (hasError) {
          if (isMissingTableError(result.error)) {
            console.error(`❌ ${table.name}: Table does not exist`);
            results.errors.push({ 
              step: 'table_check', 
              table: table.name, 
              error: 'Table does not exist',
              solution: getTableSetupSolution(table.name)
            });
          } else if (errorCode === 'PGRST301' || errorMessage?.includes('permission denied')) {
            console.error(`🔒 ${table.name}: RLS policy blocking access`);
            results.errors.push({ 
              step: 'table_check', 
              table: table.name, 
              error: 'RLS policy blocking access',
              solution: 'Check RLS policies in Supabase Dashboard > Authentication > Policies'
            });
          } else {
            console.error(`❌ ${table.name}: Error - ${errorMessage} (${errorCode})`);
            results.errors.push({ 
              step: 'table_check', 
              table: table.name, 
              error: errorMessage,
              code: errorCode
            });
          }
        } else {
          console.log(`✅ ${table.name}: Accessible`);
        }
      } catch (e: any) {
        console.error(`❌ ${table.name}: Exception -`, e);
        results.tables[table.name] = {
          exists: false,
          accessible: false,
          error: e
        };
        results.errors.push({ step: 'table_check', table: table.name, error: e });
      }
    }
    
    // 4. Test profile access specifically
    console.log('\n4️⃣ Testing profile access...');
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      
      if (profileError) {
        console.error('❌ Profile access failed:', profileError);
        results.errors.push({ step: 'profile_access', error: profileError });
      } else if (!profile) {
        console.warn('⚠️  Profile does not exist for user');
        console.log('💡 This might be normal if the user just signed up and the trigger hasn\'t run yet');
      } else {
        console.log('✅ Profile accessible:', {
          id: profile.id,
          role: profile.role,
          full_name: profile.full_name
        });
      }
    } catch (e: any) {
      console.error('❌ Profile test exception:', e);
      results.errors.push({ step: 'profile_access', error: e });
    }
    
  } catch (e: any) {
    console.error('❌ Diagnostic failed:', e);
    results.errors.push({ step: 'diagnostic', error: e });
  }
  
  // Summary
  console.log('\n📊 Diagnostic Summary:');
  console.log('====================');
  console.log(`Connection: ${results.connection?.connected ? '✅' : '❌'}`);
  console.log(`Authentication: ${results.auth?.authenticated ? '✅' : '❌'}`);
  console.log(`Tables checked: ${Object.keys(results.tables).length}`);
  console.log(`Errors found: ${results.errors.length}`);
  
  if (results.errors.length > 0) {
    console.log('\n🔴 Issues Found:');
    results.errors.forEach((err: any, idx: number) => {
      console.log(`\n${idx + 1}. ${err.step}${err.table ? ` (${err.table})` : ''}`);
      console.log(`   Error: ${err.error?.message || err.error}`);
      console.log(`   Code: ${err.error?.code || err.code || 'N/A'}`);
      if (err.solution) {
        console.log(`   💡 Solution: ${err.solution}`);
      }
    });
  } else {
    console.log('\n✅ No issues found!');
  }
  
  return results;
}

// Make it available globally for console access
if (typeof window !== 'undefined') {
  (window as any).diagnoseSupabase = diagnoseSupabase;
  console.log('💡 Run diagnoseSupabase() in the console to check Supabase health');
}

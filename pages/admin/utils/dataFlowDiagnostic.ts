#!/usr/bin/env node

import { supabase } from '../../../lib/supabase';

interface DiagnosticReport {
  timestamp: Date;
  authentication: {
    isAuthenticated: boolean;
    userId?: string;
    email?: string;
    error?: string;
  };
  dataAccess: {
    visits: { count: number; sampleRecord?: any; error?: string; remark?: string };
    calls: { count: number; sampleRecord?: any; error?: string; remark?: string };
    orders: { count: number; sampleRecord?: any; error?: string; remark?: string };
    targets: { count: number; sampleRecord?: any; error?: string; remark?: string };
    quotations: { count: number; sampleRecord?: any; error?: string; remark?: string };
  };
  serviceTest: {
    performanceAnalyticsService: {
      success: boolean;
      dataReceived: boolean;
      error?: string;
      tables: {
        calls: number;
        visits: number;
        orders: number;
        targets: number;
        quotations: number;
      };
    };
    activityService: {
      success: boolean;
      dataReceived: boolean;
      error?: string;
      activitiesCount?: number;
    };
  };
  contractDiagnostics: {
    calls: {
      missingAdminUser: number;
      missingOutcome: number;
      unresolvedUsers: number;
      invalidTimestamps: number;
    };
    visits: {
      missingAssignee: number;
      missingSuccessStatus: number;
      unresolvedUsers: number;
      invalidTimestamps: number;
    };
    orders: {
      missingIssuer: number;
      unresolvedIssuer: number;
      invalidTimestamps: number;
      revenueEligibleCount: number;
    };
  };
  recommendations: string[];
  summary: string;
}

const testTableAccess = async (tableName: string): Promise<{ count: number; sample?: any; error?: string }> => {
  try {
    const { data, error, count } = await supabase
      .from(tableName as any)
      .select('*', { count: 'exact' })
      .limit(1);
    if (error) return { count: 0, error: `${error.code}: ${error.message}` };
    return { count: count || 0, sample: data && data.length > 0 ? data[0] : undefined };
  } catch (err) {
    return { count: 0, error: String(err) };
  }
};

const testAuthentication = async (): Promise<DiagnosticReport['authentication']> => {
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      return { isAuthenticated: false, error: `${error.message} - Make sure to login first` };
    }

    if (!user) {
      return { isAuthenticated: false, error: 'No user authenticated - Please login' };
    }

    return { isAuthenticated: true, userId: user.id, email: user.email };
  } catch (err) {
    return { isAuthenticated: false, error: String(err) };
  }
};

const testPerformanceAnalyticsService = async (): Promise<DiagnosticReport['serviceTest']['performanceAnalyticsService']> => {
  try {
    const { fetchPerformanceAnalyticsData } = await import('../services/performanceAnalyticsService');
    const result = await fetchPerformanceAnalyticsData({ forceRefresh: true });

    if (!result) {
      return {
        success: false,
        dataReceived: false,
        error: 'Service returned null - Check authentication or Supabase connection',
        tables: { calls: 0, visits: 0, orders: 0, targets: 0, quotations: 0 },
      };
    }

    return {
      success: true,
      dataReceived: true,
      tables: {
        calls: result.callsData?.length || 0,
        visits: result.visitsData?.length || 0,
        orders: result.ordersData?.length || 0,
        targets: result.targetsData?.length || 0,
        quotations: result.quotationsData?.length || 0,
      },
    };
  } catch (err) {
    return {
      success: false,
      dataReceived: false,
      error: String(err),
      tables: { calls: 0, visits: 0, orders: 0, targets: 0, quotations: 0 },
    };
  }
};

const testActivityService = async (): Promise<DiagnosticReport['serviceTest']['activityService']> => {
  try {
    const { fetchAllActivities } = await import('../services/activityService');
    const result = await fetchAllActivities();

    return {
      success: true,
      dataReceived: result.length > 0,
      activitiesCount: result.length,
    };
  } catch (err) {
    return {
      success: false,
      dataReceived: false,
      error: String(err),
    };
  }
};

const countInvalidDates = (rows: Array<{ timestamp?: unknown }>): number =>
  rows.filter((row) => !(row.timestamp instanceof Date) || Number.isNaN((row.timestamp as Date).getTime())).length;

const testContracts = async (): Promise<DiagnosticReport['contractDiagnostics']> => {
  try {
    const { fetchPerformanceAnalyticsData } = await import('../services/performanceAnalyticsService');
    const data = await fetchPerformanceAnalyticsData({ forceRefresh: true });

    if (!data) {
      return {
        calls: { missingAdminUser: 0, missingOutcome: 0, unresolvedUsers: 0, invalidTimestamps: 0 },
        visits: { missingAssignee: 0, missingSuccessStatus: 0, unresolvedUsers: 0, invalidTimestamps: 0 },
        orders: { missingIssuer: 0, unresolvedIssuer: 0, invalidTimestamps: 0, revenueEligibleCount: 0 },
      };
    }

    const calls = data.callsData || [];
    const visits = data.visitsData || [];
    const orders = data.ordersData || [];

    return {
      calls: {
        missingAdminUser: calls.filter((row: any) => !row.adminUser).length,
        missingOutcome: calls.filter((row: any) => !row.outcome).length,
        unresolvedUsers: calls.filter((row: any) => String(row.adminUser || '').startsWith('unknown:')).length,
        invalidTimestamps: countInvalidDates(calls as any),
      },
      visits: {
        missingAssignee: visits.filter((row: any) => !row.assignee).length,
        missingSuccessStatus: visits.filter((row: any) => !row.successStatus).length,
        unresolvedUsers: visits.filter((row: any) => String(row.assignee || '').startsWith('unknown:')).length,
        invalidTimestamps: countInvalidDates(visits as any),
      },
      orders: {
        missingIssuer: orders.filter((row: any) => !row.issuer).length,
        unresolvedIssuer: orders.filter((row: any) => String(row.issuer || '').startsWith('unknown:')).length,
        invalidTimestamps: countInvalidDates(orders as any),
        revenueEligibleCount: orders.filter((row: any) => row.statusCode === 'C' || row.statusCode === 'P').length,
      },
    };
  } catch {
    return {
      calls: { missingAdminUser: 0, missingOutcome: 0, unresolvedUsers: 0, invalidTimestamps: 0 },
      visits: { missingAssignee: 0, missingSuccessStatus: 0, unresolvedUsers: 0, invalidTimestamps: 0 },
      orders: { missingIssuer: 0, unresolvedIssuer: 0, invalidTimestamps: 0, revenueEligibleCount: 0 },
    };
  }
};

export const runDataFlowDiagnostic = async (): Promise<DiagnosticReport> => {
  const recommendations: string[] = [];

  const authResult = await testAuthentication();
  if (!authResult.isAuthenticated) {
    recommendations.push('ERROR: Not authenticated - login first');
  } else {
    recommendations.push(`OK: Authenticated as ${authResult.email}`);
  }

  const visitsResult = await testTableAccess('visits');
  const callsResult = await testTableAccess('calls_submit');
  const ordersResult = await testTableAccess('cscart_orders');
  const targetsResult = await testTableAccess('targets');
  const quotationsResult = await testTableAccess('analytics_quotations');

  const perfAnalyticsResult = await testPerformanceAnalyticsService();
  const activityServiceResult = await testActivityService();
  const contractResult = await testContracts();

  if (perfAnalyticsResult.success && perfAnalyticsResult.dataReceived) {
    recommendations.push(`OK: PerformanceAnalyticsService returned ${Object.values(perfAnalyticsResult.tables).reduce((a, b) => a + b, 0)} records`);
  } else {
    recommendations.push(`ERROR: PerformanceAnalyticsService failed: ${perfAnalyticsResult.error || 'Unknown error'}`);
  }

  if (activityServiceResult.success && activityServiceResult.dataReceived) {
    recommendations.push(`OK: ActivityService returned ${activityServiceResult.activitiesCount} activities`);
  } else {
    recommendations.push(`ERROR: ActivityService failed: ${activityServiceResult.error || 'Unknown error'}`);
  }

  if (contractResult.calls.invalidTimestamps > 0 || contractResult.visits.invalidTimestamps > 0 || contractResult.orders.invalidTimestamps > 0) {
    recommendations.push('ERROR: Timestamp policy mismatch (expected Date values from created_at)');
  } else {
    recommendations.push('OK: Timestamp policy passed');
  }

  if (
    contractResult.calls.missingAdminUser > 0 ||
    contractResult.calls.missingOutcome > 0 ||
    contractResult.visits.missingAssignee > 0 ||
    contractResult.visits.missingSuccessStatus > 0 ||
    contractResult.orders.missingIssuer > 0
  ) {
    recommendations.push('ERROR: Contract mapping mismatch found in normalized records');
  } else {
    recommendations.push('OK: Contract mapping fields present');
  }

  const errorCount = recommendations.filter((r) => r.startsWith('ERROR')).length;
  const summary = errorCount === 0 ? 'All core data-flow checks passed.' : `${errorCount} error(s) found in data-flow checks.`;

  return {
    timestamp: new Date(),
    authentication: authResult,
    dataAccess: {
      visits: visitsResult,
      calls: callsResult,
      orders: ordersResult,
      targets: targetsResult,
      quotations: quotationsResult,
    },
    serviceTest: {
      performanceAnalyticsService: perfAnalyticsResult,
      activityService: activityServiceResult,
    },
    contractDiagnostics: contractResult,
    recommendations,
    summary,
  };
};

export const displayDiagnosticReport = (report: DiagnosticReport) => {
  console.log('\n' + '='.repeat(80));
  console.log('DATA FLOW DIAGNOSTIC REPORT');
  console.log('='.repeat(80));
  console.log(`Timestamp: ${report.timestamp.toISOString()}`);

  console.log('\nAUTHENTICATION:');
  console.log(`  - Authenticated: ${report.authentication.isAuthenticated}`);
  if (report.authentication.isAuthenticated) {
    console.log(`  - User ID: ${report.authentication.userId}`);
    console.log(`  - Email: ${report.authentication.email}`);
  } else {
    console.log(`  - Error: ${report.authentication.error}`);
  }

  console.log('\nTABLE ACCESS:');
  console.log(`  - Visits: ${report.dataAccess.visits.count}`);
  console.log(`  - Calls: ${report.dataAccess.calls.count}`);
  console.log(`  - Orders: ${report.dataAccess.orders.count}`);
  console.log(`  - Targets: ${report.dataAccess.targets.count}`);
  console.log(`  - Quotations: ${report.dataAccess.quotations.count}`);

  console.log('\nCONTRACT DIAGNOSTICS:');
  console.log(`  - Calls unresolved users: ${report.contractDiagnostics.calls.unresolvedUsers}`);
  console.log(`  - Visits unresolved users: ${report.contractDiagnostics.visits.unresolvedUsers}`);
  console.log(`  - Orders unresolved issuer: ${report.contractDiagnostics.orders.unresolvedIssuer}`);
  console.log(
    `  - Invalid timestamps (calls/visits/orders): ${report.contractDiagnostics.calls.invalidTimestamps}/${report.contractDiagnostics.visits.invalidTimestamps}/${report.contractDiagnostics.orders.invalidTimestamps}`
  );

  console.log('\nRECOMMENDATIONS:');
  report.recommendations.forEach((rec) => console.log(`  - ${rec}`));

  console.log('\n' + '='.repeat(80));
  console.log(`SUMMARY: ${report.summary}`);
  console.log('='.repeat(80) + '\n');

  return report;
};

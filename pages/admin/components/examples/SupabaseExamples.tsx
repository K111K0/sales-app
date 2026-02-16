/**
 * Example: Using Supabase Metrics in Your Components
 * 
 * This file demonstrates how to integrate Supabase metrics queries
 * into your React components. Copy and adapt these patterns as needed.
 */

import React, { useState, useEffect } from 'react';
import {
  getTotalVisits,
  getTotalCalls,
  getDailyVisits,
  getDailyCalls,
  getTeamPerformance,
  getLatestVisits,
  getLatestCalls,
  getTargetVsActualPerformance,
  getDateRange,
  getAverageCallDuration,
  getAverageVisitDuration,
  getVisitInterestLevels,
  getCallsByStatus,
} from '../../services/supabaseMetricsService';
import { TrendingUp, Loader2, AlertCircle } from 'lucide-react';

/**
 * Example 1: Total Visits Card
 */
export const VisitsCard: React.FC<{ days?: number }> = ({ days = 30 }) => {
  const [visits, setVisits] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchVisits = async () => {
      try {
        setLoading(true);
        const dateRange = getDateRange(days);
        const { data, error } = await getTotalVisits(dateRange);

        if (error) {
          setError(error.message);
        } else if (data && data.length > 0) {
          setVisits(data[0].total_visits);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchVisits();
  }, [days]);

  if (loading) return <div className="p-4">Loading...</div>;
  if (error) return <div className="p-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm">Total Visits</p>
          <p className="text-3xl font-bold mt-2">
            {visits || '0'}
          </p>
          <p className="text-gray-400 text-xs mt-1">Last {days} days</p>
        </div>
        <TrendingUp className="w-12 h-12 text-green-500" />
      </div>
    </div>
  );
};

/**
 * Example 2: Daily Visits & Calls Trend (using recharts)
 */
export const ActivityTrendChart: React.FC<{ days?: number }> = ({ days = 30 }) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const dateRange = getDateRange(days);
        const [visitsRes, callsRes] = await Promise.all([
          getDailyVisits(dateRange),
          getDailyCalls(dateRange),
        ]);

        if (visitsRes.error) {
          setError(visitsRes.error.message);
        } else {
          // Merge visits and calls data
          const visitsMap = new Map(
            (visitsRes.data || []).map((v: any) => [v.day, v.visits])
          );
          const callsMap = new Map(
            (callsRes.data || []).map((c: any) => [c.day, c.calls])
          );
          
          const allDays = new Set([...visitsMap.keys(), ...callsMap.keys()]);
          const merged = Array.from(allDays)
            .sort()
            .map((day) => ({
              day,
              visits: visitsMap.get(day as string) || 0,
              calls: callsMap.get(day as string) || 0,
            }));
          
          setData(merged);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [days]);

  if (loading)
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  if (error)
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded flex items-center gap-2">
        <AlertCircle className="w-5 h-5" />
        {error}
      </div>
    );

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">Daily Activity Trend</h3>
      <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
};

/**
 * Example 3: Sales Team Dashboard
 */
export const SalesMetricsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAllMetrics = async () => {
      try {
        setLoading(true);
        const dateRange = getDateRange(30);

        // Fetch all metrics in parallel
        const [
          { data: visitsData },
          { data: callsData },
          { data: teamData },
          { data: latestVisits },
        ] = await Promise.all([
          getTotalVisits(dateRange),
          getTotalCalls(dateRange),
          getTeamPerformance(dateRange),
          getLatestVisits(5),
        ]);

        setMetrics({
          visits: visitsData?.[0]?.total_visits || 0,
          calls: callsData?.[0]?.total_calls || 0,
          teamPerformance: teamData || [],
          recentVisits: latestVisits || [],
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchAllMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center gap-2 text-red-700">
          <AlertCircle className="w-6 h-6" />
          <div>
            <h3 className="font-semibold">Error Loading Metrics</h3>
            <p className="text-sm mt-1">{error}</p>
            <p className="text-xs mt-2 text-strong">
              Make sure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env.local
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm font-medium">Total Visits</p>
          <p className="text-2xl font-bold mt-2">
            {metrics?.visits || '0'}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm font-medium">Total Calls</p>
          <p className="text-2xl font-bold mt-2">
            {metrics?.calls || '0'}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm font-medium">Team Members</p>
          <p className="text-2xl font-bold mt-2">
            {metrics?.teamPerformance?.length || 0}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-500 text-sm font-medium">Recent Visits</p>
          <p className="text-2xl font-bold mt-2">{metrics?.recentVisits?.length || 0}</p>
        </div>
      </div>

      {/* Team Performance Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold">Team Performance (Last 30 Days)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Team Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Visits
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Calls
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Total Activity
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {metrics?.teamPerformance?.map((member: any) => (
                <tr key={member.user_id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {member.user_name || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 text-sm text-strong">
                    {member.visits}
                  </td>
                  <td className="px-6 py-4 text-sm text-strong">
                    {member.calls}
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-blue-600">
                    {member.total_activity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Visits Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold">Recent Visits</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Team Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Interest Level
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Decision Maker
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {metrics?.recentVisits?.map((visit: any) => (
                <tr key={visit.id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {visit.customer_name}
                  </td>
                  <td className="px-6 py-4 text-sm text-strong">
                    {visit.user_name || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        visit.interest_level === 'High'
                          ? 'bg-green-100 text-green-800'
                          : visit.interest_level === 'Medium'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {visit.interest_level}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        visit.decision_maker_status === 'Yes'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {visit.decision_maker_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/**
 * Example Usage in your main component:
 * 
 * import { SalesMetricsDashboard, VisitsCard } from './examples/SupabaseExamples';
 * 
 * export default function Dashboard() {
 *   return (
 *     <div className="space-y-6 p-6">
 *       <VisitsCard days={30} />
 *       <ActivityTrendChart days={30} />
 *       <SalesMetricsDashboard />
 *     </div>
 *   );
 * }
 */


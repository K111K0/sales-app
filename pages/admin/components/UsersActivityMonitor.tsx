import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { Activity, RefreshCw } from 'lucide-react';

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  updated_at: string | null;
}

interface ActivityRow {
  id: string;
  name: string;
  email: string;
  role: string;
  lastProfileUpdate?: string | null;
  visitsToday: number;
  callsToday: number;
  quotationsToday: number;
  firstActivityToday?: Date | null;
  lastActivity?: Date | null;
  lastLocationAt?: Date | null;
  online: boolean;
  overridesToday: number;
}

const getTodayRange = (): { start: string; end: string } => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
};

const UsersActivityMonitor: React.FC = () => {
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [onlineWindowMinutes, setOnlineWindowMinutes] = useState(10);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const { start, end } = getTodayRange();

      const [profilesRes, visitsRes, callsRes, quotesRes, locationRes, overrideRes] = await Promise.all([
        supabase.from('profiles').select('id, full_name, email, role, updated_at').limit(5000),
        supabase.from('visits').select('id, user_id, created_at').gte('created_at', start).lt('created_at', end).limit(10000),
        supabase.from('calls_submit').select('id, user_id, created_at').gte('created_at', start).lt('created_at', end).limit(10000),
        supabase.from('analytics_quotations').select('id, created_by, user_email, created_at, timestamp').gte('timestamp', start).lt('timestamp', end).limit(10000),
        supabase.from('location_tracking').select('id, user_id, created_at').gte('created_at', start).lt('created_at', end).limit(20000),
        supabase
          .from('audit_logs')
          .select('id, user_id, created_at')
          .eq('action_type', 'geofence_override')
          .gte('created_at', start)
          .lt('created_at', end)
          .limit(5000),
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (visitsRes.error) throw visitsRes.error;
      if (callsRes.error) throw callsRes.error;
      if (quotesRes.error) throw quotesRes.error;
      if (locationRes.error) throw locationRes.error;
      if (overrideRes.error) throw overrideRes.error;

      const profiles = (profilesRes.data || []) as ProfileRow[];
      const visits = visitsRes.data || [];
      const calls = callsRes.data || [];
      const quotations = quotesRes.data || [];
      const locations = locationRes.data || [];
      const overrides = overrideRes.data || [];

      const emailToId = new Map<string, string>();
      profiles.forEach((profile) => {
        if (profile.email) {
          emailToId.set(profile.email.toLowerCase(), profile.id);
        }
      });

      const baseRows = new Map<string, ActivityRow>();
      profiles.forEach((profile) => {
        baseRows.set(profile.id, {
          id: profile.id,
          name: profile.full_name || profile.email || 'Unknown',
          email: profile.email || '',
          role: profile.role || 'user',
          lastProfileUpdate: profile.updated_at,
          visitsToday: 0,
          callsToday: 0,
          quotationsToday: 0,
          firstActivityToday: null,
          lastActivity: null,
          lastLocationAt: null,
          online: false,
          overridesToday: 0,
        });
      });

      const registerActivity = (userId: string | null | undefined, timestamp: string | null | undefined) => {
        if (!userId) return;
        const row = baseRows.get(userId);
        if (!row || !timestamp) return;
        const time = new Date(timestamp);
        if (!row.firstActivityToday || time < row.firstActivityToday) {
          row.firstActivityToday = time;
        }
        if (!row.lastActivity || time > row.lastActivity) {
          row.lastActivity = time;
        }
      };

      visits.forEach((visit: any) => {
        const row = baseRows.get(visit.user_id);
        if (!row) return;
        row.visitsToday += 1;
        registerActivity(visit.user_id, visit.created_at);
      });

      calls.forEach((call: any) => {
        const row = baseRows.get(call.user_id);
        if (!row) return;
        row.callsToday += 1;
        registerActivity(call.user_id, call.created_at);
      });

      quotations.forEach((quote: any) => {
        const quoteUserId = quote.created_by || emailToId.get(String(quote.user_email || '').toLowerCase());
        if (!quoteUserId) return;
        const row = baseRows.get(quoteUserId);
        if (!row) return;
        row.quotationsToday += 1;
        registerActivity(quoteUserId, quote.created_at || quote.timestamp);
      });

      locations.forEach((location: any) => {
        const row = baseRows.get(location.user_id);
        if (!row) return;
        const time = new Date(location.created_at);
        if (!row.lastLocationAt || time > row.lastLocationAt) {
          row.lastLocationAt = time;
        }
      });

      overrides.forEach((override: any) => {
        const row = baseRows.get(override.user_id);
        if (!row) return;
        row.overridesToday += 1;
      });

      const now = Date.now();
      const onlineThresholdMs = onlineWindowMinutes * 60 * 1000;

      baseRows.forEach((row) => {
        if (row.lastLocationAt) {
          row.online = now - row.lastLocationAt.getTime() <= onlineThresholdMs;
        } else {
          row.online = row.lastActivity ? now - row.lastActivity.getTime() <= onlineThresholdMs : false;
        }
      });

      setRows(Array.from(baseRows.values()));
    } catch (err) {
      console.error('Failed to load activity metrics:', err);
      setError(err instanceof Error ? err.message : 'Failed to load activity data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [onlineWindowMinutes]);

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      const aTime = a.lastActivity ? a.lastActivity.getTime() : 0;
      const bTime = b.lastActivity ? b.lastActivity.getTime() : 0;
      return bTime - aTime;
    });
  }, [rows]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="card-glass p-6 rounded-2xl border border-white/60">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Users Activity Monitor</h2>
            <p className="text-sm text-gray-600">Live daily metrics (visits, calls, quotations) with online status.</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-600">Online window (mins)</label>
            <input
              type="number"
              min={1}
              value={onlineWindowMinutes}
              onChange={(e) => setOnlineWindowMinutes(Number(e.target.value) || 10)}
              className="w-20 px-2 py-1 border rounded"
            />
            <button
              onClick={() => void loadData()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="card-glass p-4 rounded-xl border border-red-200 bg-red-50/70 text-red-700">
          {error}
        </div>
      )}

      <div className="card-glass p-4 rounded-xl border border-white/60">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600">
                <th className="p-2 text-left">User</th>
                <th className="p-2 text-left">Role</th>
                <th className="p-2 text-left">Online</th>
                <th className="p-2 text-left">Last Update</th>
                <th className="p-2 text-left">First Interaction</th>
                <th className="p-2 text-left">Visits</th>
                <th className="p-2 text-left">Calls</th>
                <th className="p-2 text-left">Quotes</th>
                <th className="p-2 text-left">Overrides</th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row) => (
                <tr key={row.id} className="border-b">
                  <td className="p-2">
                    <div className="font-semibold text-gray-900">{row.name}</div>
                    <div className="text-xs text-gray-500">{row.email}</div>
                  </td>
                  <td className="p-2">{row.role}</td>
                  <td className="p-2">
                    <span className={`inline-flex items-center gap-2 text-xs font-semibold ${row.online ? 'text-green-600' : 'text-gray-500'}`}>
                      <Activity size={12} /> {row.online ? 'Online' : 'Offline'}
                    </span>
                  </td>
                  <td className="p-2">
                    {row.lastActivity ? row.lastActivity.toLocaleString() : '-'}
                  </td>
                  <td className="p-2">
                    {row.firstActivityToday ? row.firstActivityToday.toLocaleString() : '-'}
                  </td>
                  <td className="p-2 font-semibold">{row.visitsToday}</td>
                  <td className="p-2 font-semibold">{row.callsToday}</td>
                  <td className="p-2 font-semibold">{row.quotationsToday}</td>
                  <td className="p-2 font-semibold">{row.overridesToday}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UsersActivityMonitor;


// Modern Admin Dashboard with improved UX/UI
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { api } from '../services/api';
import { DashboardStats, Visit, Call } from '../types';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

/**
 * Groups activities (visits and calls) by day for the last 7 days.
 * 
 * @param visits Array of visit records
 * @param calls Array of call records
 * @returns Array of daily activity data for charting
 */
function groupActivitiesByDay(visits: Visit[], calls: Call[]) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  
  // Generate array for last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(today.getDate() - (6 - i));
    return {
      date: d.toISOString().split('T')[0],
      name: days[d.getDay()],
      visits: 0,
      calls: 0
    };
  });

  // Count visits by day
  visits.forEach(visit => {
    if (visit.timestamp) {
      const dateKey = visit.timestamp.split('T')[0];
      const dayStat = last7Days.find(d => d.date === dateKey);
      if (dayStat) dayStat.visits++;
    }
  });

  // Count calls by day
  calls.forEach(call => {
    if (call.timestamp) {
      const dateKey = call.timestamp.split('T')[0];
      const dayStat = last7Days.find(d => d.date === dateKey);
      if (dayStat) dayStat.calls++;
    }
  });

  return last7Days;
}

const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [avgVisitDuration, setAvgVisitDuration] = useState(0);
    const [activityData, setActivityData] = useState<any[]>([]);
    const { user, auditLogs, fetchAuditLogs } = useStore();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user.isAuthenticated) {
            setLoading(false);
            return;
        }
        loadDashboardData();
    }, [user.isAuthenticated]);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            // Fetch real data in parallel
            const [visits, calls, adminDashboardStats] = await Promise.all([
                api.fetchVisits({ scope: 'all' }),
                api.fetchCalls({ scope: 'all' }),
                api.getAdminDashboardStats(),
                fetchAuditLogs()
            ]);

            // Generate real activity data from actual visits and calls
            const chartData = groupActivitiesByDay(visits || [], calls || []);
            setActivityData(chartData);
            setStats(adminDashboardStats);
            setAvgVisitDuration(calculateAverageVisitDuration(visits || []));
        } catch (e) {
            console.error("Failed to load dashboard", e);
            // Set defaults to prevent UI crashes
            setActivityData([]);
            setStats({
                totalVisits: 0,
                totalCalls: 0,
                totalOrders: 0,
                activeUsers: 0,
                targetCompletion: 0,
                callsCompletion: 0,
                nearbyCount: 0,
                targetVisits: 0,
                targetCalls: 0
            });
            setAvgVisitDuration(0);
        } finally {
            setLoading(false);
        }
    };

    /**
     * Calculates average visit duration in seconds.
     * Note: This requires visit records to have duration field or startTime/endTime.
     */
    function calculateAverageVisitDuration(visits: Visit[]): number {
        if (!visits || visits.length === 0) return 0;
        
        const durations = visits
            .map(v => v.durationSeconds)
            .filter((duration): duration is number => typeof duration === 'number');

        if (durations.length === 0) return 0;
        return Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
    }

    const criticalActions = new Set(['geofence_override', 'login', 'complete_visit']);
    const recentCriticalLogs = auditLogs.filter(l =>
        criticalActions.has(String(l.action_type || '').toLowerCase())
    ).slice(0, 5);

    // Use real data from database, not calculated percentages
    // activityData is now populated from real visits/calls grouped by day
    const pieData = [
        { name: 'Completed', value: stats?.totalVisits || 0, color: '#10b981' },
        { name: 'Pending', value: Math.max(0, (stats?.targetVisits || 0) - (stats?.totalVisits || 0)), color: '#6366f1' },
    ];

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="relative">
                    <div className="w-16 h-16 border-4 border-brand-500/30 border-t-brand-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-r-purple-500/30 border-b-purple-500 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <header className="mb-8">
                <h1 className="text-5xl font-black tracking-tight bg-gradient-to-r from-white via-brand-200 to-purple-200 bg-clip-text text-transparent mb-3">
                    Management Overview
                </h1>
                <p className="text-glass-muted text-lg">Real-time performance metrics and comprehensive insights</p>
            </header>

            {/* Modern Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { 
                        label: 'Total Visits Today', 
                        value: stats?.totalVisits || 0, 
                        sub: 'All Reps', 
                        change: '+12%',
                        icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h10M7 11h10M7 15h10"/></svg>,
                        gradient: 'from-emerald-500/20 to-emerald-600/10',
                        borderColor: 'border-emerald-500/30',
                        iconBg: 'bg-emerald-500/20',
                        iconColor: 'text-emerald-400',
                        onClick: () => navigate('/admin/analytics')
                    },
                    { 
                        label: 'Total Calls Today', 
                        value: stats?.totalCalls || 0, 
                        sub: 'All Reps', 
                        change: '+8%',
                        icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
                        gradient: 'from-blue-500/20 to-blue-600/10',
                        borderColor: 'border-blue-500/30',
                        iconBg: 'bg-blue-500/20',
                        iconColor: 'text-blue-400',
                        onClick: () => navigate('/admin/analytics')
                    },
                    { 
                        label: 'Total Orders', 
                        value: stats?.totalOrders || 0, 
                        sub: 'All Orders', 
                        change: '+3%',
                        icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3.05h16.94a2 2 0 0 0 1.71-3.05L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
                        gradient: 'from-amber-500/20 to-amber-600/10',
                        borderColor: 'border-amber-500/30',
                        iconBg: 'bg-amber-500/20',
                        iconColor: 'text-amber-400',
                        onClick: () => navigate('/admin/analytics')
                    },
                    { 
                        label: 'Active Team', 
                        value: stats?.activeUsers || 0, 
                        sub: 'Currently Online', 
                        change: '+5%',
                        icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
                        gradient: 'from-purple-500/20 to-purple-600/10',
                        borderColor: 'border-purple-500/30',
                        iconBg: 'bg-purple-500/20',
                        iconColor: 'text-purple-400',
                        onClick: () => navigate('/admin/team')
                    }
                ].map((s, i) => (
                    <button
                        key={i}
                        onClick={s.onClick}
                        className={`group relative bg-gradient-to-br ${s.gradient} backdrop-blur-xl border ${s.borderColor} p-6 rounded-2xl hover:scale-[1.02] hover:shadow-2xl hover:shadow-${s.iconColor.split('-')[1]}-500/20 transition-all duration-300 text-left overflow-hidden`}
                    >
                        {/* Animated background gradient */}
                        <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
                        
                        <div className="relative z-10">
                            <div className={`w-12 h-12 ${s.iconBg} ${s.iconColor} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                                {s.icon}
                            </div>
                            <div className="flex items-baseline justify-between mb-2">
                                <div className="text-4xl font-black text-strong">{s.value}</div>
                                <span className={`text-xs font-bold px-2 py-1 rounded-lg ${s.change.startsWith('+') ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                                    {s.change}
                                </span>
                            </div>
                            <div className="font-semibold text-glass-muted text-sm mb-1">{s.label}</div>
                            <div className="text-[10px] text-brand-400 uppercase font-bold tracking-wider">{s.sub}</div>
                        </div>
                    </button>
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Activity Chart */}
                <div className="lg:col-span-2 bg-gradient-to-br from-glass-100/50 to-glass-200/30 backdrop-blur-xl border border-border-glass/50 rounded-2xl p-6 shadow-xl">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-strong mb-1">Weekly Activity</h2>
                            <p className="text-sm text-glass-muted">Visits vs Calls trend</p>
                        </div>
                        <button 
                            onClick={() => navigate('/admin/analytics')}
                            className="text-brand-400 text-sm font-semibold hover:text-brand-300 transition-colors"
                        >
                            View Details →
                        </button>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={activityData}>
                            <defs>
                                <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="name" stroke="rgba(255,255,255,0.6)" style={{ fontSize: '12px' }} />
                            <YAxis stroke="rgba(255,255,255,0.6)" style={{ fontSize: '12px' }} />
                            <Tooltip 
                                contentStyle={{ 
                                    backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    borderRadius: '12px',
                                    color: 'white'
                                }} 
                            />
                            <Area type="monotone" dataKey="visits" stroke="#10b981" fillOpacity={1} fill="url(#colorVisits)" />
                            <Area type="monotone" dataKey="calls" stroke="#6366f1" fillOpacity={1} fill="url(#colorCalls)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Completion Pie Chart */}
                <div className="bg-gradient-to-br from-glass-100/50 to-glass-200/30 backdrop-blur-xl border border-border-glass/50 rounded-2xl p-6 shadow-xl">
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-strong mb-1">Visit Completion</h2>
                        <p className="text-sm text-glass-muted">Overall progress</p>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {pieData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip 
                                contentStyle={{ 
                                    backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    borderRadius: '12px',
                                    color: 'white'
                                }} 
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-6 mt-4">
                        {pieData.map((item, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                                <span className="text-xs text-glass-muted">{item.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Quick Actions */}
            <div>
                <h2 className="text-2xl font-bold text-strong mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                        { title: 'View Analytics', desc: 'Comprehensive performance reports', icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6"><line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>, path: '/admin/analytics', color: 'from-blue-500/20 to-cyan-500/20' },
                        { title: 'Manage Team', desc: 'Team members, roles, and targets', icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>, path: '/admin/team', color: 'from-purple-500/20 to-pink-500/20' },
                        { title: 'Live Monitoring', desc: 'Real-time team activities', icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>, path: '/admin/monitoring', color: 'from-emerald-500/20 to-teal-500/20' },
                        { title: 'Customer Database', desc: 'View and manage customers', icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="15" x2="15" y2="15"/></svg>, path: '/admin/customers', color: 'from-orange-500/20 to-amber-500/20' },
                        { title: 'Audit Logs', desc: 'Activity and security telemetry', icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="13" x2="8" y2="13"/><line x1="12" y1="17" x2="8" y2="17"/></svg>, path: '/admin/logs', color: 'from-red-500/20 to-rose-500/20' },
                        { title: 'Settings', desc: 'System configuration', icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6"><circle cx="12" cy="12" r="3"/><path d="M12 1v6m0 6v6m9-9h-6m-6 0H3m15.364 6.364l-4.243-4.243m-4.242 0L5.636 18.364m12.728 0l-4.243-4.243m-4.242 0L5.636 5.636"/></svg>, path: '/admin/settings', color: 'from-gray-500/20 to-slate-500/20' }
                    ].map((action, i) => (
                        <button
                            key={i}
                            onClick={() => navigate(action.path)}
                            className={`group relative bg-gradient-to-br ${action.color} backdrop-blur-xl border border-border-glass/50 rounded-xl p-6 hover:scale-[1.02] hover:shadow-xl transition-all duration-300 text-left overflow-hidden`}
                        >
                            <div className="relative z-10">
                                <div className="w-12 h-12  rounded-xl flex items-center justify-center mb-4 text-strong group-hover:scale-110 transition-transform duration-300">
                                    {action.icon}
                                </div>
                                <h3 className="text-lg font-bold text-strong mb-1 group-hover:text-brand-300 transition-colors">{action.title}</h3>
                                <p className="text-sm text-glass-muted">{action.desc}</p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Bottom Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Security Feed */}
                <div className="bg-gradient-to-br from-glass-100/50 to-glass-200/30 backdrop-blur-xl border border-border-glass/50 rounded-2xl p-6 shadow-xl">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-strong mb-1">Critical Telemetry</h2>
                            <p className="text-sm text-glass-muted">Recent security events</p>
                        </div>
                        <button 
                            onClick={() => navigate('/admin/logs')}
                            className="text-brand-400 text-sm font-semibold hover:text-brand-300 transition-colors"
                        >
                            View All →
                        </button>
                    </div>
                    <div className="space-y-4">
                        {recentCriticalLogs.length > 0 ? recentCriticalLogs.map((log, i) => (
                            <div key={log.id} className="flex gap-4 items-start p-4 rounded-xl hover: transition-colors">
                                <div className={`w-1.5 h-full rounded-full shrink-0 ${
                                    log.action_type === 'GEOFENCE_OVERRIDE' ? 'bg-red-500' : 'bg-brand-500'
                                }`}></div>
                                <div className="flex-1 min-w-0">
                                    <div className="text-strong font-semibold mb-1">{log.action_type.replace(/_/g, ' ')}</div>
                                    <div className="text-xs text-glass-muted">User: {log.user_name} • {new Date(log.created_at).toLocaleTimeString()}</div>
                                </div>
                            </div>
                        )) : (
                            <div className="text-center py-12 text-glass-muted rounded-xl">
                                <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p>No critical events in the last hour</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Performance Summary */}
                <div className="bg-gradient-to-br from-glass-100/50 to-glass-200/30 backdrop-blur-xl border border-border-glass/50 rounded-2xl p-6 shadow-xl">
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-strong mb-1">Performance Summary</h2>
                        <p className="text-sm text-glass-muted">Today's key metrics</p>
                    </div>
                    <div className="space-y-6">
                        <div>
                            <div className="flex justify-between text-sm mb-3">
                                <span className="font-semibold text-strong">Average Visit Duration</span>
                                <span className="text-glass-muted font-bold">
                                    {avgVisitDuration 
                                        ? `${Math.floor(avgVisitDuration / 60)}m ${avgVisitDuration % 60}s`
                                        : 'N/A'}
                                </span>
                            </div>
                            <div className="h-3 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500" 
                                    style={{ width: `${Math.min(100, (avgVisitDuration || 0) / 60 * 100)}%` }}
                                ></div>
                            </div>
                        </div>
                        <div className="pt-4 border-t border-border-glass/50">
                            <div className="text-sm text-glass-muted mb-4 font-semibold uppercase tracking-wider">Today's Activity</div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl">
                                    <div className="text-3xl font-black text-strong mb-1">{stats?.totalVisits || 0}</div>
                                    <div className="text-xs text-glass-muted uppercase font-bold">Visits</div>
                                </div>
                                <div className="p-4 rounded-xl">
                                    <div className="text-3xl font-black text-strong mb-1">{stats?.totalCalls || 0}</div>
                                    <div className="text-xs text-glass-muted uppercase font-bold">Calls</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;


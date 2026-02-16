// Copied from DhyafaTech-Management (1) - AuditLogs
import React, { useEffect, useState } from 'react';
import { useStore } from '../store';

const AuditLogs: React.FC = () => {
    const { auditLogs, fetchAuditLogs } = useStore();
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchAuditLogs();
    }, []);

    const filteredLogs = auditLogs.filter(l => 
        l.user_name.toLowerCase().includes(search.toLowerCase()) || 
        l.action_type.toLowerCase().includes(search.toLowerCase()) ||
        l.component.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-12 animate-in fade-in duration-500">
            <header className="flex justify-between items-end">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-strong mb-2">Audit Telemetry</h1>
                    <p className="text-glass-muted text-lg">Complete record of enterprise activities.</p>
                </div>
                <div className="relative w-80">
                    <input 
                        type="text" 
                        placeholder="Search logs..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-glass-100 border border-border-glass rounded-xl py-3 pl-11 pr-4 text-strong focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    />
                    <svg className="absolute left-4 top-3.5 text-glass-muted" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                </div>
            </header>

            <div className="bg-[#0f172a] border border-border-glass rounded-[32px] overflow-hidden shadow-2xl">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-glass-100 border-b border-border-glass">
                        <tr>
                            <th className="px-8 py-5 font-bold text-xs uppercase tracking-widest text-glass-muted">Timestamp</th>
                            <th className="px-8 py-5 font-bold text-xs uppercase tracking-widest text-glass-muted">User</th>
                            <th className="px-8 py-5 font-bold text-xs uppercase tracking-widest text-glass-muted">Action</th>
                            <th className="px-8 py-5 font-bold text-xs uppercase tracking-widest text-glass-muted">Component</th>
                            <th className="px-8 py-5 font-bold text-xs uppercase tracking-widest text-glass-muted">Metadata</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-glass">
                        {filteredLogs.map(log => (
                            <tr key={log.id} className="hover:bg-glass-100 transition-colors group">
                                <td className="px-8 py-4 text-sm text-glass-muted font-mono">
                                    {new Date(log.created_at).toLocaleString()}
                                </td>
                                <td className="px-8 py-4">
                                    <div className="flex items-center gap-2">
                                        <div className="font-bold text-strong">{log.user_name}</div>
                                        <div className="text-[10px] bg-brand-500/10 text-brand-400 px-2 py-0.5 rounded uppercase font-black">{log.user_role}</div>
                                    </div>
                                </td>
                                <td className="px-8 py-4">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                        log.action_type.includes('OVERRIDE') ? 'bg-red-500/20 text-red-400' :
                                        log.action_type.includes('COMPLETE') ? 'bg-emerald-500/20 text-emerald-400' :
                                      'bg-blue-500/20 text-blue-400'
                                    }`}>
                                        {log.action_type}
                                    </span>
                                </td>
                                <td className="px-8 py-4 text-sm text-glass-muted">
                                    {log.component}
                                </td>
                                <td className="px-8 py-4 max-w-xs">
                                    <div className="text-[10px] text-glass-muted truncate font-mono bg-black/30 p-2 rounded border border-border-glass group-hover:bg-black/50 transition-colors">
                                        {JSON.stringify(log.payload)}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredLogs.length === 0 && (
                    <div className="p-20 text-center text-glass-muted">No telemetry data matching criteria.</div>
                )}
            </div>
        </div>
    );
};

export default AuditLogs;


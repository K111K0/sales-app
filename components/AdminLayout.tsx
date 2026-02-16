
// Modern Admin Layout with improved UX/UI
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../store';

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useStore();
    const [sidebarOpen, setSidebarOpen] = useState(true);

    const navItems = [
        { label: 'Overview', path: '/admin', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg> },
        { label: 'Executive Dashboard', path: '/admin/executive', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg> },
        { label: 'Analytics', path: '/admin/analytics', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
        { label: 'Team Management', path: '/admin/team', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
        { label: 'User Roles', path: '/admin/roles', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a4 4 0 110-8 4 4 0 010 8zm0 0a6 6 0 110-12 6 6 0 010 12z"/></svg> },
        { label: 'Customers', path: '/admin/customers', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
        { label: 'Live Monitoring', path: '/admin/monitoring', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
        { label: 'Audit Logs', path: '/admin/logs', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg> },
        { label: 'Settings', path: '/admin/settings', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v6m0 6v6m9-9h-6m-6 0H3m15.364 6.364l-4.243-4.243m-4.242 0L5.636 18.364m12.728 0l-4.243-4.243m-4.242 0L5.636 5.636"/></svg> }
    ];

    const isActive = (path: string) => location.pathname === path;

    return (
        <div className="min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-[#0a0f1c] via-[#0f172a] to-[#1a1f3a] text-on-accent">
            {/* Modern Sidebar */}
            <aside className={`
                ${sidebarOpen ? 'lg:w-72 w-full' : 'w-20'} 
                bg-gradient-to-b from-[#0f172a]/98 to-[#1a1f3a]/98 
                backdrop-blur-xl border-r border-b lg:border-b-0 
                border-border-glass/60 
                flex flex-col 
                transition-all duration-300 ease-in-out
                shadow-2xl shadow-black/50 
                relative z-10
            `}>
                {/* Logo Section */}
                <div className="px-3 lg:px-4 py-5 lg:py-6 flex items-center gap-3 border-b border-border-glass/40">
                    <div className="w-11 h-11 lg:w-12 lg:h-12 bg-gradient-to-br from-brand-500 to-purple-600 rounded-2xl flex items-center justify-center text-on-accent font-black text-lg lg:text-xl shadow-lg shadow-brand-500/40 flex-shrink-0 group hover:shadow-xl hover:shadow-brand-500/50 transition-all">
                        SP
                    </div>
                    {sidebarOpen && (
                        <div className="flex-1 min-w-0">
                            <div className="font-black text-lg lg:text-xl bg-gradient-to-r from-white via-gray-100 to-glass-muted bg-clip-text text-transparent leading-tight">SalesPro</div>
                            <div className="text-[9px] lg:text-[10px] text-brand-400 font-bold uppercase tracking-widest mt-0.5">Admin Panel</div>
                        </div>
                    )}
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="p-2 hover:bg-glass-100/60 active:bg-glass-100/80 rounded-lg transition-all duration-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                        title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-glass-muted hover:text-strong transition-colors">
                            {sidebarOpen ? (
                                <path d="M18 6L6 18M6 6l12 12"/>
                            ) : (
                                <path d="M3 12h18M3 6h18M3 18h18"/>
                            )}
                        </svg>
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-2.5 lg:px-3.5 py-4 lg:py-6 space-y-1.5 overflow-y-auto scrollbar-thin scrollbar-thumb-glass-300 scrollbar-track-transparent">
                    {navItems.map(item => {
                        const active = isActive(item.path);
                        return (
                            <button
                                key={item.path}
                                onClick={() => navigate(item.path)}
                                className={`
                                    w-full flex items-center gap-3 px-3 lg:px-3.5 py-3 lg:py-3.5 rounded-xl
                                    transition-all duration-250 relative group cursor-pointer
                                    focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:ring-offset-0
                                    ${active 
                                        ? 'bg-gradient-to-r from-brand-500/25 to-purple-500/15 text-brand-300 border border-brand-500/50 shadow-md shadow-brand-500/15' 
                                        : 'text-glass-muted hover:text-strong hover:bg-glass-100/40 border border-transparent hover:border-border-glass/30'
                                    }
                                `}
                                title={!sidebarOpen ? item.label : undefined}
                            >
                                {/* Icon Container */}
                                <div className={`
                                    flex-shrink-0 w-5 h-5 flex items-center justify-center
                                    transition-all duration-250
                                    ${active ? 'text-brand-300 scale-110' : 'text-glass-muted group-hover:text-strong group-hover:scale-110'}
                                `}>
                                    {item.icon}
                                </div>

                                {/* Label */}
                                {sidebarOpen && (
                                    <span className={`
                                        flex-1 text-left font-medium text-sm lg:text-sm truncate
                                        transition-colors duration-250
                                        ${active ? 'text-brand-300 font-semibold' : 'text-glass-muted group-hover:text-strong'}
                                    `}>
                                        {item.label}
                                    </span>
                                )}

                                {/* Active Indicator Line */}
                                {active && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-7 bg-gradient-to-b from-brand-400 to-purple-500 rounded-r-full shadow-lg shadow-brand-500/50"></div>
                                )}

                                {/* Hover Effect Ring (collapsed state) */}
                                {!sidebarOpen && (
                                    <div className={`
                                        absolute inset-0 rounded-xl
                                        ${active ? 'bg-brand-500/20' : 'group-hover:bg-brand-500/10'}
                                        pointer-events-none
                                    `}></div>
                                )}
                            </button>
                        );
                    })}
                </nav>

                {/* User Profile Section */}
                <div className={`
                    px-3 lg:px-4 py-4 lg:py-5 mt-auto border-t border-border-glass/40
                    bg-gradient-to-b from-transparent to-glass-200/30 backdrop-blur-sm
                    transition-all duration-300
                `}>
                    <div className={`
                        p-[2px] 
                        backdrop-blur-md rounded-xl border border-border-glass/50
                        shadow-lg hover:shadow-xl hover:from-glass-100/60 hover:to-glass-200/40
                        transition-all duration-300
                    `}>
                        <div className="flex items-center gap-3">
                            <div className={`
                                flex-shrink-0 rounded-lg bg-gradient-to-br from-brand-500 to-purple-600
                                flex items-center justify-center text-on-accent font-bold shadow-lg
                                shadow-brand-500/30 hover:shadow-brand-500/50
                                transition-all duration-300
                                ${sidebarOpen ? 'w-11 h-11 lg:w-12 lg:h-12 text-lg lg:text-xl' : 'w-10 h-10 text-base'}
                            `}>
                                {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'A'}
                            </div>
                            {sidebarOpen && (
                                <div className="flex-1 min-w-0">
                                    <div className="font-bold truncate text-sm lg:text-base text-strong leading-tight">
                                        {user?.name || user?.email?.split('@')[0] || 'Admin User'}
                                    </div>
                                    <div className="text-[10px] lg:text-xs text-brand-300 uppercase font-bold tracking-widest mt-0.5">
                                        {user?.role || 'Administrator'}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    {sidebarOpen && (
                        <button 
                            onClick={() => navigate('/')}
                            className={`
                                w-full mt-3 flex items-center justify-center gap-2.5 py-2.5 text-sm
                                text-glass-muted hover:text-strong hover:bg-glass-100/60 active:bg-glass-100/80
                                rounded-lg transition-all duration-200 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40
                            `}
                            title="Return to dashboard"
                        >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="flex-shrink-0">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                <polyline points="16 17 21 12 16 7"/>
                                <line x1="21" y1="12" x2="9" y2="12"/>
                            </svg>
                            <span>Exit Admin</span>
                        </button>
                    )}
                </div>
            </aside>

            {/* Main Content Area with Top Bar */}
            <main className="flex-1 flex flex-col overflow-hidden w-full">
                {/* Top Bar */}
                <div className="h-16 bg-gradient-to-r from-[#0f172a]/80 to-[#1a1f3a]/80 backdrop-blur-xl border-b border-border-glass/30 flex items-center justify-between px-4 lg:px-6 shadow-lg gap-2 lg:gap-4">
                    <div className="flex items-center gap-2 lg:gap-4 min-w-0 flex-1">
                        <button
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className="lg:hidden p-2 hover:bg-glass-100 rounded-lg transition-colors flex-shrink-0"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 12h18M3 6h18M3 18h18"/>
                            </svg>
                        </button>
                        <h2 className="text-base lg:text-lg font-bold text-strong truncate">
                            {navItems.find(item => isActive(item.path))?.label || 'Admin Dashboard'}
                        </h2>
                    </div>
                    <div className="flex items-center gap-2 lg:gap-3 flex-shrink-0">
                        <div className="px-3 lg:px-4 py-2 rounded-lg hidden sm:block">
                            <div className="text-xs text-glass-muted uppercase font-bold">Last Updated</div>
                            <div className="text-xs lg:text-sm font-semibold text-strong">{new Date().toLocaleTimeString()}</div>
                        </div>
                    </div>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto w-full">
                    <div className="max-w-[1600px] mx-auto p-4 lg:p-8 w-full">
                        {children}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminLayout;



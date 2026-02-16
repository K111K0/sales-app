// Copied from DhyafaTech-Management (1) - Admin Gateway implementation
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { UserRole } from '../types';
import { ADMIN_PRIVILEGED_ROLE_VALUES } from '../constants/roles';
import marketplaceLogo from './admin/marketplace.png';

const ADMIN_PORTAL_ROLES = new Set<UserRole>(
  ADMIN_PRIVILEGED_ROLE_VALUES as readonly UserRole[]
);
const canAccessAdminPortal = (role?: string) => ADMIN_PORTAL_ROLES.has(role as UserRole);

const Gateway: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useStore();
    const canAccessAdmin = canAccessAdminPortal(user.role);

    const handleSelect = (path: 'sales' | 'admin') => {
        if (path === 'admin' && !canAccessAdmin) {
            return;
        }
        navigate(path === 'admin' ? '/admin' : '/dashboard');
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-800 relative overflow-hidden">
            {/* Background elements */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-30">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-brand-500 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600 rounded-full blur-[120px]"></div>
            </div>

            <div className="max-w-4xl w-full z-10 animate-in fade-in zoom-in duration-700">
                <div className="text-center mb-16">
                         <div className="flex items-center justify-center mb-2">
              <img src={marketplaceLogo} alt="Dhyafa Tech Logo" />
            </div>                    
                    <div className="flex flex-col items-center gap-2">
                        <div className="flex items-center justify-center gap-3">
                            <div className="px-4 py-1.5 bg-glass-100 border border-border-glass rounded-full text-xs font-bold text-white uppercase tracking-widest">
                                {user.name}
                            </div>
                            <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border transition-all duration-500 ${
                              'bg-brand-500/20 text-purple-400 border-brand-500/30'
                            }`}>
                                Role: {user.role?.replace('_', ' ') || 'GUEST'}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Sales Team Card */}
                    <button 
                        onClick={() => handleSelect('sales')}
                        className="group relative bg-gray-800 backdrop-blur-xl border border-border-glass p-10 rounded-[40px] text-center hover:bg-gray-950 transition-all duration-500 hover:scale-[1.03] hover:shadow-[0_0_80px_rgba(99,102,241,0.2)]"
                    >
                        <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-6 text-purple-400 group-hover:bg-gray-900 group-hover:text-on-accent transition-all duration-500">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m12 14 7.4 7.4c.8.8.8 2.1 0 2.8l-.6.6c-.8.8-2.1.8-2.8 0L8.5 17.5c-3.4-3.4-3.4-9 0-12.4L10 3.6c.8-.8 2.1-.8 2.8 0l.6.6c.8.8.8 2.1 0 2.8L6 14.4V14"/></svg>
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Sales Team</h2>
                        <p className="text-white leading-relaxed">Field optimized interface with geolocation tracking and client sync.</p>
                        <div className="mt-8 flex items-center justify-center gap-2 text-purple-400 font-bold group-hover:gap-4 transition-all">
                            <span>Launch Mobile App</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                        </div>
                    </button>

                    {/* Admin Card */}
                    <button 
                        onClick={() => handleSelect('admin')}
                        disabled={!canAccessAdmin}
                        className={`group relative bg-gray-800 backdrop-blur-xl border border-border-glass p-10 rounded-[40px] text-center transition-all duration-500 ${
                            canAccessAdmin
                                ? 'hover:bg-gray-950 hover:scale-[1.03] hover:shadow-[0_0_80px_rgba(168,85,247,0.2)]'
                                : 'opacity-60 cursor-not-allowed'
                        }`}
                    >
                        <div className="w-16 h-16 bg-purple-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-purple-400 group-hover:bg-gray-900 group-hover:text-on-accent transition-all duration-500">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="3" x2="21" y1="9" y2="9"/><line x1="9" x2="9" y1="21" y2="9"/></svg>
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Admin Portal</h2>
                        <p className="text-white leading-relaxed">Desktop-first management suite with full telemetry and audit logs.</p>
                        {!canAccessAdmin && (
                            <p className="mt-2 text-xs text-amber-300 font-semibold">Access requires admin/manager/supervisor role</p>
                        )}
                        <div className="mt-8 flex items-center justify-center gap-2 font-bold transition-all text-purple-400 group-hover:gap-4">
                            <span>Open Dashboard</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                        </div>
                    </button>
                </div>
            </div>


        </div>
    );
};

export default Gateway;


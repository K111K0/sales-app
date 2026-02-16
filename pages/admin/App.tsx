import React, { useState, createContext, useContext, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { SectionId, UserRole } from './types';
import NavBar from './components/NavBar';
import SectionRenderer from './components/SectionRenderer';
import GeminiAssistant from './components/GeminiAssistant';
import { ChatProvider } from './context/ChatContext';
import { X, CheckCircle, AlertTriangle, Info, LogOut, Shield } from 'lucide-react';
import { useAdminStore } from './store.ts';
import marketplaceLogo from './assets/marketplace.png';

/**
 * Admin Dashboard - Main App
 * 
 * RBAC INTEGRATION:
 * - User authentication via Supabase (profiles table)
 * - Permissions loaded from admin.role_modules + admin.user_modules
 * - Use <ProtectedModule> or useModuleAccess hook to gate sections
 * - All changes logged to audit_logs + admin.permission_audit
 * 
 * @example
 * <ProtectedModule moduleCode="orders">
 *   <OrdersSection />
 * </ProtectedModule>
 */

// --- Toast System Implementation ---
interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface ToastContextType {
  addToast: (message: string, type: Toast['type']) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};

const App: React.FC = () => {
  const navigate = useNavigate();
  const { user, permissions, initializeAuth, logout: storeLogout } = useAdminStore();
  const [activeSection, setActiveSection] = useState<SectionId>(SectionId.DASHBOARD);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isInitializingAuth, setIsInitializingAuth] = useState(true);

  // Initialize authentication on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        await initializeAuth();
      } catch (error) {
        console.error('Auth initialization failed:', error);
      } finally {
        setIsInitializingAuth(false);
      }
    };
    initAuth();
  }, [initializeAuth]);

  // Log permission state changes (for debugging)
  useEffect(() => {
    if (permissions && user.isAuthenticated) {
      console.log('[RBAC] User permissions loaded:', {
        userId: user.id,
        email: user.email,
        modules: Array.from(permissions.modules.keys()),
        hierarchyLevel: permissions.hierarchyLevel,
        roles: permissions.roles.map(r => r.name)
      });
    }
  }, [permissions, user.id, user.email, user.isAuthenticated]);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isInitializingAuth && !user.isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [user.isAuthenticated, isInitializingAuth, navigate]);

  // Only render dashboard if authenticated
  if (!user.isAuthenticated || isInitializingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500 mb-4"></div>
          <p className="text-glass-muted">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Cache avatar URL to prevent re-fetching
  const avatarUrl = useMemo(() => 
    `https://ui-avatars.com/api/?name=${user.email || 'User'}&background=0D8ABC&color=fff`,
    [user.email]
  );

  const addToast = (message: string, type: Toast['type'] = 'info') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Background decoration elements
  const BackgroundDecor = () => (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-125 h-125 bg-blue-400/20 rounded-full blur-2xl animate-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-150 h-150 bg-purple-400/20 rounded-full blur-[50px] animate-none" />
      <div className="absolute top-[40%] left-[60%] w-75 h-75 bg-green-400/15 rounded-full blur-[30px] animate-none" />
    </div>
  );

  return (
    <ChatProvider>
      <ToastContext.Provider value={{ addToast }}>
        <div className="min-h-screen font-sans text-gray-800 relative">
          <BackgroundDecor />
          
          {/* Top Header */}
        <header className="px-6 py-4 flex justify-between items-center glass-panel m-4 rounded-2xl mb-0">
          <div className="flex items-center gap-3">
            <img src={marketplaceLogo} alt="ضيافتك Logo" className="w-36 mt-1" />
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm px-3 py-1.5 rounded-full border border-white">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Online
            </div>
            
            {/* RBAC Status Indicator */}
            {permissions && (
              <div className="hidden lg:flex items-center gap-1 text-xs px-2 py-1.5 rounded-full border border-blue-200 bg-blue-50">
                <Shield size={14} className="text-blue-600" />
                <span className="text-blue-700">{permissions.modules.size} modules</span>
              </div>
            )}
            
            <div className="flex items-center gap-3 pl-2 border-l border-gray-200">
              <div className="text-left hidden sm:block">
                  <p className="text-l uppercase font-bold">{user?.email?.split('@')[0]}</p>
              </div>
              <img 
                  src={avatarUrl}
                  alt="User" 
                  loading="lazy"
                  className="w-10 h-10 rounded-full border-2 border-white shadow-sm cursor-pointer hover:scale-105 transition-transform"
              />
              <button 
                  onClick={storeLogout} 
                  className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                  title="تسجيل الخروج"
              >
                  <LogOut size={18} />
              </button>
            </div>
          </div>
        </header>

          {/* Navigation */}
          <NavBar activeSection={activeSection} onNavigate={setActiveSection} />

          {/* Main Content Area */}
          <main className="transition-all duration-500 ease-in-out">
            <React.Suspense fallback={<div>Loading...</div>}>
              <SectionRenderer sectionId={activeSection} />
            </React.Suspense>
          </main>

          {/* AI Assistant Floating Widget */}
          <React.Suspense fallback={null}>
            <GeminiAssistant />
          </React.Suspense>

          {/* Toast Container */}
          <div className="fixed top-24 left-6 z-60 flex flex-col gap-2 w-80 pointer-events-none">
            {toasts.map(toast => (
              <div 
                key={toast.id}
                className={`pointer-events-auto p-4 rounded-xl shadow-xl flex items-start gap-3 transform transition-all animate-fadeIn border backdrop-blur-md
                  ${toast.type === 'success' ? 'bg-green-50/90 border-green-200 text-green-800' :
                    toast.type === 'error' ? 'bg-red-50/90 border-red-200 text-red-800' :
                    toast.type === 'warning' ? 'bg-amber-50/90 border-amber-200 text-amber-800' :
                    'bg-blue-50/90 border-blue-200 text-blue-800'
                  }
                `}
              >
                <div className="mt-0.5">
                  {toast.type === 'success' && <CheckCircle size={18} />}
                  {toast.type === 'error' && <AlertTriangle size={18} />}
                  {toast.type === 'warning' && <AlertTriangle size={18} />}
                  {toast.type === 'info' && <Info size={18} />}
                </div>
                <p className="text-sm font-medium flex-1">{toast.message}</p>
                <button onClick={() => removeToast(toast.id)} className="opacity-50 hover:opacity-100">
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
          
          <style>{`
            @keyframes fadeIn {
              from { opacity: 0; transform: translateY(10px); }
              to { opacity: 1; transform: translateY(0); }
            }
            .animate-fadeIn {
              animation: fadeIn 0.4s ease-out forwards;
            }
            .no-scrollbar::-webkit-scrollbar {
              display: none;
            }
            .no-scrollbar {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>
        </div>
      </ToastContext.Provider>
    </ChatProvider>
  );
};

export default App;

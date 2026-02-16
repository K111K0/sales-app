import React, { useState, createContext, useContext, useEffect, useMemo } from 'react';
import { SectionId } from './admin/types';
import { useStore } from '../store';
import { useNavigate } from 'react-router-dom';
import NavBar from './admin/components/NavBar';
import SectionRenderer from './admin/components/SectionRenderer';
import GeminiAssistant from './admin/components/GeminiAssistant';
import { ChatProvider } from './admin/context/ChatContext';
import { X, CheckCircle, AlertTriangle, Info, LogOut } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { useTheme } from '../hooks/useTheme';
import { usePwaInstall } from '../hooks/usePwaInstall';
import crmLogo from './admin/assets/crm.png';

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

const AdminPortal: React.FC = () => {
  const [activeSection, setActiveSection] = useState<SectionId>(SectionId.DASHBOARD);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showAdminInstallPrompt, setShowAdminInstallPrompt] = useState(false);
  const { user, logout } = useStore();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { isInstalled } = usePwaInstall('admin');
  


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

  const handleInstallAdminApp = async () => {
    setShowAdminInstallPrompt(false);
    addToast('Initiating admin app installation...', 'info');
  };
  const dismissAdminInstallPrompt = () => {
    setShowAdminInstallPrompt(false);
    localStorage.setItem('admin-db-install-dismissed', '1');
  };

  const handleInstallSalesApp = () => {
    navigate('/dashboard');
  };

  const isSalesAppInstalled = localStorage.getItem('sales-app-installed') === '1';


  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // Background decoration elements
  const BackgroundDecor = () => (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
      <div className={`absolute top-[-10%] left-[-10%] w-[31rem] h-[31rem] rounded-full blur-3xl animate-none ${theme === 'dark' ? 'bg-blue-500/25' : 'bg-blue-200/40'}`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[36rem] h-[36rem] rounded-full blur-[60px] animate-none ${theme === 'dark' ? 'bg-purple-500/20' : 'bg-purple-200/35'}`} />
      <div className={`absolute top-[40%] left-[60%] w-[19rem] h-[19rem] rounded-full blur-[40px] animate-none ${theme === 'dark' ? 'bg-emerald-500/20' : 'bg-emerald-200/35'}`} />
    </div>
  );

  return (
    <ChatProvider>
      <ToastContext.Provider value={{ addToast }}>
        <div className={`admin-db theme-${theme} min-h-screen font-sans text-gray-800 relative`}>
          <BackgroundDecor />
          
          {/* Top Header */}
          <header className="px-6 py-4 flex justify-between items-center glass-panel m-4 rounded-2xl mb-0">
            <div className="flex items-center gap-3">
              <img src={crmLogo} alt="DhyafaTech Management Logo" className="w-8 mt-1 filter brightness-110" />
              <button type="button" className="bg-transparent text-xl font-bold text-gray-900 cursor-pointer" onClick={() => navigate('/')}>Dhyafatech</button>
            </div>
            
            <div className="flex items-center gap-4">
              <ThemeToggle />
              <div className="hidden md:flex items-center gap-2 text-sm px-3 py-1.5 rounded-full ">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Online
              </div>
              
              <div className="flex items-center gap-3 pl-2 border-l border-gray-200/70">
                <div className="text-left hidden sm:block">
                  <p className="text-lg uppercase font-bold">{user.name || user.email?.split('@')[0]}</p>
                </div>
               
                <button 
                  onClick={handleLogout} 
                  className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </div>
            </div>
          </header>

          {/* Navigation */}
          <NavBar
            activeSection={activeSection}
            onNavigate={setActiveSection}
            onInstallSalesApp={handleInstallSalesApp}
            canInstallSalesApp={!isInstalled}
          />

          {/* Main Content Area */}
          <main className="transition-all duration-500 ease-in-out">
            <React.Suspense fallback={<div className="flex items-center justify-center h-96">Loading...</div>}>
              <SectionRenderer sectionId={activeSection} />
            </React.Suspense>
          </main>

          {/* AI Assistant Floating Widget */}
          <React.Suspense fallback={null}>
            <GeminiAssistant />
          </React.Suspense>

          {/* Toast Container */}
          <div className="fixed top-24 left-6 z-[60] flex flex-col gap-2 w-80 pointer-events-none">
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

export default AdminPortal;

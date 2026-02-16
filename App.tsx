import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import Layout from './components/Layout';
import AdminGuard from './components/AdminGuard';
import { useTranslation } from './i18n/useTranslation';
import Gateway from './pages/Gateway';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerHistory from './pages/CustomerHistory';
import CheckIn from './pages/CheckIn';
import Visits from './pages/Visits';
import Login from './pages/Login';
import AdminPortal from './pages/AdminPortal';
import Settings from './pages/Settings';
import Chat from './pages/Chat';
import GeminiChat from './pages/GeminiChat';
import Calls from './pages/Calls';
import { useStore } from './store';
import { UserRole } from './types';
import { ADMIN_PRIVILEGED_ROLE_VALUES } from './constants/roles';
import { useTheme } from './hooks/useTheme';
import { getSupabaseConfigError } from './lib/supabase';
import PwaExperienceBanner from './components/PwaExperienceBanner';
import {
  applyPwaManifest,
  getInstalledAppMode,
  getPwaTargetFromPath,
  getPwaTargetFromSearch
} from './utils/pwaManifest';

const ADMIN_PORTAL_ROLES = new Set<UserRole>(
  ADMIN_PRIVILEGED_ROLE_VALUES as readonly UserRole[]
);
const isAdminPortalRole = (role?: string): role is UserRole => {
  return role !== undefined && ADMIN_PORTAL_ROLES.has(role as UserRole);
};

const PrivateRoute: React.FC<{
  children: React.ReactNode;
  roles?: UserRole[];
  allowRole?: (role: string | undefined) => boolean;
  fallbackPath?: string;
}> = ({ children, roles, allowRole, fallbackPath = '/' }) => {
  const { user } = useStore();
  if (!user.isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={fallbackPath} replace />;
  if (allowRole && !allowRole(user.role)) return <Navigate to={fallbackPath} replace />;
  return <>{children}</>;
};

const LayoutRouter: React.FC = () => {
    const location = useLocation();
    const { user } = useStore();
    const isAdminPath = location.pathname.startsWith('/admin');
    const isGatewayPath = location.pathname === '/';
    const isLoginPath = location.pathname === '/login';
    const appMode = getInstalledAppMode(window.location.search);

    if (appMode === 'sales') {
      if (isAdminPath) return <Navigate to="/dashboard" replace />;
      if (isGatewayPath) return <Navigate to="/dashboard" replace />;
    }

    if (appMode === 'admin') {
      const canUseAdminMode = !user.isAuthenticated || isAdminPortalRole(user.role);

      if (!canUseAdminMode) {
        if (isAdminPath || isGatewayPath || isLoginPath) return <Navigate to="/dashboard" replace />;
      } else {
        if (!isAdminPath && !isLoginPath) return <Navigate to="/admin" replace />;
        if (isGatewayPath) return <Navigate to="/admin" replace />;
      }
    }

    if (isLoginPath) {
        if (user.isAuthenticated) {
          return <Navigate to="/" replace />;
        }

        return (
            <Routes>
                <Route path="/login" element={<Login />} />
            </Routes>
        );
    }

    if (isGatewayPath) {
        if (!user.isAuthenticated) {
          return <Navigate to="/login" replace />;
        }

        return (
            <Routes>
                <Route path="/" element={<Gateway />} />
            </Routes>
        );
    }

    if (isAdminPath) {
        return (
            <AdminGuard>
                <Routes>
                    <Route path="/admin/*" element={<AdminPortal />} />
                </Routes>
            </AdminGuard>
        );
    }

    return (
        <PrivateRoute>
            <Layout>
                <Routes>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/calls/:id" element={<Calls />} />
                    <Route path="/customers" element={<Customers />} />
                    <Route path="/customer/:id" element={<CustomerHistory />} />
                    <Route path="/checkin/:id" element={<CheckIn />} />
                    <Route path="/visits" element={<Visits />} />
                    <Route path="/chat" element={<GeminiChat />} />
                    <Route path="/notifications" element={<Chat />} />
                    <Route path="/settings" element={<Settings />} />
                </Routes>
            </Layout>
        </PrivateRoute>
    );
};

const ManifestSync: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const explicitTarget = getPwaTargetFromSearch(window.location.search);
    applyPwaManifest(explicitTarget || getPwaTargetFromPath(location.pathname));
  }, [location.pathname, location.search]);

  return null;
};

const App: React.FC = () => {
  const { initializeAuth, authLoading } = useStore();
  const { isArabic } = useTranslation();
  const supabaseConfigError = getSupabaseConfigError();
  const isRtl = isArabic();
  useTheme(); // Initialize and sync theme on app boot
  const [, setLanguageChange] = useState(0);

  useEffect(() => {
    if (supabaseConfigError) {
      return;
    }

    // Initialize auth only once on app mount, not on dependency changes
    // This prevents unnecessary re-initialization on every render
    initializeAuth();
    // Empty deps - run only once on component mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for language changes
  useEffect(() => {
    const handleLanguageChange = () => {
      setLanguageChange(prev => prev + 1);
      // Apply RTL/LTR to document
      document.documentElement.dir = isArabic() ? 'rtl' : 'ltr';
      document.documentElement.lang = isArabic() ? 'ar' : 'en';
    };
    
    window.addEventListener('language-change', handleLanguageChange);
    
    // Set initial direction
    document.documentElement.dir = isArabic() ? 'rtl' : 'ltr';
    document.documentElement.lang = isArabic() ? 'ar' : 'en';
    
    return () => window.removeEventListener('language-change', handleLanguageChange);
  }, []);

  if (supabaseConfigError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-premium-md w-full max-w-xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-strong">
            {isRtl ? 'إعدادات التطبيق ناقصة' : 'App configuration is incomplete'}
          </h1>
          <p className="text-sm text-glass-muted leading-relaxed">
            {supabaseConfigError}
          </p>
          <p className="text-xs text-glass-muted">
            {isRtl
              ? 'أضف القيم المطلوبة في ملف البيئة ثم أعد تشغيل التطبيق.'
              : 'Add the required environment values and restart the app.'}
          </p>
        </div>
      </div>
    );
  }

  // Show loading screen while checking auth state to prevent premature logout on hard refresh
  if (authLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-6">
        <div className="glass-premium-sm w-full max-w-xs p-6 text-center space-y-4" aria-live="polite">
          <div className="spinner mx-auto" aria-hidden="true"></div>
          <p className="text-sm text-glass-muted">
            {isRtl ? 'جاري تحميل التطبيق...' : 'Loading SalesPro...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      <Toaster position="top-center" richColors closeButton />
      <ManifestSync />
      <PwaExperienceBanner />
      <LayoutRouter />
    </HashRouter>
  );
};

export default App;

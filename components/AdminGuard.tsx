import React from 'react';
import { Navigate } from 'react-router-dom';
import { useStore } from '../store';
import { ADMIN_PRIVILEGED_ROLE_VALUES } from '../constants/roles';
import { UserRole } from '../types';

/**
 * AdminGuard Component
 * 
 * Protects admin routes from unauthorized access. This prevents:
 * - Sales users from accessing admin URLs
 * - Unauthenticated users from viewing admin pages
 * - Bypass of client-side security checks
 * 
 * @example
 * <AdminGuard>
 *   <AdminLayout />
 * </AdminGuard>
 */

const ADMIN_PORTAL_ROLES = new Set<UserRole>(
  ADMIN_PRIVILEGED_ROLE_VALUES as readonly UserRole[]
);

interface AdminGuardProps {
  children: React.ReactNode;
  fallbackPath?: string;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ 
  children, 
  fallbackPath = '/login' 
}) => {
  const { user, authLoading } = useStore();

  // Show loading state while auth is initializing
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 to-gray-800">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-brand-500/30 border-t-brand-500 rounded-full animate-spin"></div>
          <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-r-purple-500/30 border-b-purple-500 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
        </div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!user.isAuthenticated) {
    return <Navigate to={fallbackPath} replace />;
  }

  // Redirect if user doesn't have admin privileges
  if (!ADMIN_PORTAL_ROLES.has(user.role)) {
    console.warn(`[AdminGuard] User ${user.name} (${user.role}) attempted to access admin portal`);
    return <Navigate to="/dashboard" replace />;
  }

  // User is authenticated and has admin privileges
  return <>{children}</>;
};

export default AdminGuard;

/**
 * ProtectedModule Component
 * 
 * Wraps admin dashboard sections with permission checks.
 * Only renders if user has permission to view the module.
 * 
 * Uses the new RBAC system from admin.modules and admin.role_modules
 */

import React from 'react';
import { useAdminStore } from '../store';
import { Lock } from 'lucide-react';

interface ProtectedModuleProps {
  moduleCode: string;
  requiredAction?: 'can_view' | 'can_create' | 'can_edit' | 'can_delete' | 'can_approve';
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Permission-protected component wrapper
 * 
 * @example
 * <ProtectedModule moduleCode="orders" requiredAction="can_view">
 *   <OrdersSection />
 * </ProtectedModule>
 */
export const ProtectedModule: React.FC<ProtectedModuleProps> = ({
  moduleCode,
  requiredAction = 'can_view',
  fallback,
  children
}) => {
  const { canPerform, user } = useAdminStore();

  // Still loading permissions
  if (user.isAuthenticated && !canPerform) {
    return (
      <div className="p-4 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-brand-500"></div>
        <p className="text-glass-muted mt-2">Loading permissions...</p>
      </div>
    );
  }

  // Check permission
  const hasAccess = canPerform(moduleCode, requiredAction);

  if (!hasAccess) {
    return fallback || <PermissionDeniedFallback moduleCode={moduleCode} action={requiredAction} />;
  }

  return <>{children}</>;
};

/**
 * Default fallback UI when user lacks permission
 */
const PermissionDeniedFallback: React.FC<{ moduleCode: string; action: string }> = ({
  moduleCode,
  action
}) => (
  <div className="flex flex-col items-center justify-center p-8 rounded-lg border border-red-200 bg-red-50">
    <Lock className="w-12 h-12 text-red-500 mb-3" />
    <h3 className="text-lg font-semibold text-red-900 mb-1">Access Denied</h3>
    <p className="text-sm text-red-700 text-center">
      You don't have permission to {action.replace('can_', '')} in the <strong>{moduleCode}</strong> module.
    </p>
    <p className="text-xs text-red-600 mt-3">Contact your administrator if you believe this is an error.</p>
  </div>
);

interface ProtectedActionProps {
  moduleCode: string;
  action: 'can_view' | 'can_create' | 'can_edit' | 'can_delete' | 'can_approve';
  children: React.ReactNode;
  fallback?: React.ReactNode;
  className?: string;
}

/**
 * Higher-order component for permission-gated actions (buttons, menus, etc.)
 * 
 * @example
 * <ProtectedAction moduleCode="orders" action="can_create">
 *   <button>Create Order</button>
 * </ProtectedAction>
 */
export const ProtectedAction: React.FC<ProtectedActionProps> = ({
  moduleCode,
  action,
  children,
  fallback = null,
  className
}) => {
  const { canPerform } = useAdminStore();

  if (!canPerform(moduleCode, action)) {
    return fallback;
  }

  return <div className={className}>{children}</div>;
};

/**
 * Utility hook to check module access
 * 
 * @example
 * const canViewOrders = useModuleAccess('orders', 'can_view');
 * const canCreateOrders = useModuleAccess('orders', 'can_create');
 */
export const useModuleAccess = (
  moduleCode: string,
  action: 'can_view' | 'can_create' | 'can_edit' | 'can_delete' | 'can_approve' = 'can_view'
): boolean => {
  const { canPerform } = useAdminStore();
  return canPerform(moduleCode, action);
};

/**
 * Get all modules user can access
 * 
 * @example
 * const modules = useAccessibleModules();
 * modules.forEach(moduleCode => {
 *   // user can view this module
 * });
 */
export const useAccessibleModules = (): string[] => {
  const { getAccessibleModules } = useAdminStore();
  return getAccessibleModules();
};

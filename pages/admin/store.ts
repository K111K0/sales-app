import { useStore } from '../../store';
import { AdminRole, PermissionSet, UserPermissions, UserRole } from '../../types';

type PermissionAction = 'can_view' | 'can_create' | 'can_edit' | 'can_delete' | 'can_approve';

const PRIVILEGED_ROLES = new Set<UserRole>([
  UserRole.ADMIN,
  UserRole.FULL_ADMIN,
  UserRole.MANAGER,
  UserRole.SUPERVISOR,
]);

export const useAdminStore = () => {
  const state = useStore();

  const canPerform = (_moduleCode: string, action: PermissionAction = 'can_view'): boolean => {
    if (!state.user.isAuthenticated) return false;
    if (PRIVILEGED_ROLES.has(state.user.role)) return true;
    return action === 'can_view';
  };

  const getAccessibleModules = (): string[] => {
    if (!state.user.isAuthenticated) return [];
    if (PRIVILEGED_ROLES.has(state.user.role)) return ['*'];
    return [];
  };

  const permissions: UserPermissions | null = (() => {
    if (!state.user.isAuthenticated || !state.user.id) return null;

    const fullAccess: PermissionSet = {
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: true,
      canApprove: true,
      isExpired: false,
    };

    const modules = new Map<string, PermissionSet>();
    getAccessibleModules().forEach((moduleCode) => {
      modules.set(moduleCode, fullAccess);
    });

    const role: AdminRole = {
      id: `role-${state.user.role}`,
      code: String(state.user.role),
      name: String(state.user.role),
      description: `Derived role from profile (${state.user.role})`,
      is_system_role: true,
      hierarchy_level: PRIVILEGED_ROLES.has(state.user.role) ? 10 : 100,
      is_active: true,
      created_at: new Date(0).toISOString(),
      created_by: state.user.id,
    };

    return {
      userId: state.user.id,
      modules,
      roles: [role],
      hierarchyLevel: role.hierarchy_level,
    };
  })();

  return {
    ...state,
    permissions,
    canPerform,
    getAccessibleModules,
  };
};

export { useStore };

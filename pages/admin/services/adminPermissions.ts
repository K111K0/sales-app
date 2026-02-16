/**
 * Admin Permissions Service
 * 
 * Integrates with the new admin schema to check user permissions.
 * Supports:
 * - Role-based permissions (admin.roles + admin.role_modules)
 * - Direct user permissions (admin.user_modules) - overrides role permissions
 * - Permission expiration
 * - Hierarchical access control
 * 
 * SINGLE SOURCE OF TRUTH: admin schema tables
 */

import { supabase } from '../../../lib/supabase';
import {
  AdminRole,
  AdminModule,
  UserModulePermission,
  UserPermissions,
  PermissionSet,
  PermissionAction
} from '../types';

class AdminPermissionsService {
  /**
   * Load all user permissions (roles + modules)
   * Fetches:
   * 1. User's roles (admin.user_roles)
   * 2. Role-based module permissions (admin.role_modules)
   * 3. Direct user module permissions (admin.user_modules) - overrides
   */
  async loadUserPermissions(userId: string): Promise<UserPermissions> {
    try {
      // 1. Fetch user's roles
      const { data: userRoles, error: rolesError } = await supabase
        .schema('admin').from('user_roles')
        .select('role_id')
        .eq('user_id', userId);

      if (rolesError) {
        console.error('Failed to fetch user roles:', rolesError);
        throw rolesError;
      }

      const roleIds = userRoles?.map(ur => ur.role_id) || [];

      // 2. Fetch role details
      const roles: AdminRole[] = [];
      if (roleIds.length > 0) {
        const { data: roleData, error: roleDetailsError } = await supabase
          .schema('admin').from('roles')
          .select('*')
          .in('id', roleIds);

        if (roleDetailsError) {
          console.warn('Failed to fetch role details:', roleDetailsError);
        } else {
          roles.push(...(roleData || []));
        }
      }

      // Get max hierarchy level
      const hierarchyLevel = Math.max(...roles.map(r => r.hierarchy_level), 0);

      // 3. Fetch role-based module permissions
      const roleModulePermissions = new Map<string, PermissionSet>();

      if (roleIds.length > 0) {
        const { data: roleModules, error: roleModError } = await supabase
          .schema('admin').from('role_modules')
          .select('module_id, can_view, can_create, can_edit, can_delete, can_approve')
          .in('role_id', roleIds);

        if (roleModError) {
          console.error('Failed to fetch role module permissions:', roleModError);
        } else if (roleModules && roleModules.length > 0) {
          // Fetch module details
          const moduleIds = roleModules.map(rm => rm.module_id);
          const { data: modules, error: modError } = await supabase
            .schema('admin').from('modules')
            .select('id, code')
            .in('id', moduleIds);

          if (!modError && modules) {
            const moduleMap = new Map(modules.map(m => [m.id, m.code]));

            roleModules.forEach(rm => {
              const moduleCode = moduleMap.get(rm.module_id);
              if (moduleCode) {
                roleModulePermissions.set(moduleCode, {
                  canView: rm.can_view || false,
                  canCreate: rm.can_create || false,
                  canEdit: rm.can_edit || false,
                  canDelete: rm.can_delete || false,
                  canApprove: rm.can_approve || false,
                  isExpired: false
                });
              }
            });
          }
        }
      }

      // 4. Fetch direct user module permissions (overrides roles)
      const { data: userModules, error: userModError } = await supabase
        .schema('admin').from('user_modules')
        .select('module_id, can_view, can_create, can_edit, can_delete, can_approve, expires_at')
        .eq('user_id', userId);

      if (userModError) {
        console.error('Failed to fetch user module permissions:', userModError);
      } else if (userModules && userModules.length > 0) {
        // Fetch module details
        const moduleIds = userModules.map(um => um.module_id);
        const { data: modules, error: modError } = await supabase
          .schema('admin').from('modules')
          .select('id, code')
          .in('id', moduleIds);

        if (!modError && modules) {
          const moduleMap = new Map(modules.map(m => [m.id, m.code]));

          userModules.forEach(um => {
            const moduleCode = moduleMap.get(um.module_id);
            if (moduleCode) {
              const expiresAt = um.expires_at ? new Date(um.expires_at) : undefined;
              const isExpired = expiresAt ? new Date() > expiresAt : false;

              roleModulePermissions.set(moduleCode, {
                canView: um.can_view !== false,
                canCreate: um.can_create !== false,
                canEdit: um.can_edit !== false,
                canDelete: um.can_delete !== false,
                canApprove: um.can_approve !== false,
                expiresAt,
                isExpired
              });
            }
          });
        }
      }

      return {
        userId,
        modules: roleModulePermissions,
        roles,
        hierarchyLevel
      };
    } catch (error) {
      console.error('Error loading user permissions:', error);
      throw error;
    }
  }

  /**
   * Check if user can perform an action on a module
   */
  canPerformAction(
    permissions: UserPermissions,
    moduleCode: string,
    action: PermissionAction
  ): boolean {
    const modulePerms = permissions.modules.get(moduleCode);
    if (!modulePerms) return false;
    if (modulePerms.isExpired) return false;

    switch (action) {
      case PermissionAction.VIEW:
        return modulePerms.canView;
      case PermissionAction.CREATE:
        return modulePerms.canCreate;
      case PermissionAction.EDIT:
        return modulePerms.canEdit;
      case PermissionAction.DELETE:
        return modulePerms.canDelete;
      case PermissionAction.APPROVE:
        return modulePerms.canApprove;
      default:
        return false;
    }
  }

  /**
   * Check if user can view a module
   */
  canViewModule(permissions: UserPermissions, moduleCode: string): boolean {
    return this.canPerformAction(permissions, moduleCode, PermissionAction.VIEW);
  }

  /**
   * Check if user can create in a module
   */
  canCreateIn(permissions: UserPermissions, moduleCode: string): boolean {
    return this.canPerformAction(permissions, moduleCode, PermissionAction.CREATE);
  }

  /**
   * Check if user can edit in a module
   */
  canEditIn(permissions: UserPermissions, moduleCode: string): boolean {
    return this.canPerformAction(permissions, moduleCode, PermissionAction.EDIT);
  }

  /**
   * Check if user can delete in a module
   */
  canDeleteFrom(permissions: UserPermissions, moduleCode: string): boolean {
    return this.canPerformAction(permissions, moduleCode, PermissionAction.DELETE);
  }

  /**
   * Check if user can approve in a module
   */
  canApproveIn(permissions: UserPermissions, moduleCode: string): boolean {
    return this.canPerformAction(permissions, moduleCode, PermissionAction.APPROVE);
  }

  /**
   * Get all accessible modules for user
   */
  getAccessibleModules(permissions: UserPermissions): string[] {
    return Array.from(permissions.modules.keys()).filter(moduleCode => {
      const perms = permissions.modules.get(moduleCode);
      return perms && !perms.isExpired && perms.canView;
    });
  }

  /**
   * Check if user has given hierarchy level or higher
   * Lower numbers = higher authority (10 is highest, 100 is lowest)
   */
  hasMinHierarchyLevel(permissions: UserPermissions, requiredLevel: number): boolean {
    return permissions.hierarchyLevel <= requiredLevel;
  }

  /**
   * Grant permission to user for a module (requires admin access)
   */
  async grantPermission(
    grantedById: string,
    userId: string,
    moduleCode: string,
    permissions: Partial<PermissionSet>,
    reason?: string,
    expiresAt?: Date
  ): Promise<UserModulePermission | null> {
    try {
      // Get module ID
      const { data: module, error: modError } = await supabase
        .schema('admin').from('modules')
        .select('id')
        .eq('code', moduleCode)
        .single();

      if (modError || !module) {
        console.error('Module not found:', moduleCode);
        return null;
      }

      // Check if permission exists
      const { data: existing } = await supabase
        .schema('admin').from('user_modules')
        .select('id')
        .eq('user_id', userId)
        .eq('module_id', module.id)
        .single();

      const updatePayload = {
        can_view: permissions.canView ?? true,
        can_create: permissions.canCreate ?? false,
        can_edit: permissions.canEdit ?? false,
        can_delete: permissions.canDelete ?? false,
        can_approve: permissions.canApprove ?? false,
        reason: reason || null,
        granted_by: grantedById,
        expires_at: expiresAt?.toISOString() || null,
        updated_at: new Date().toISOString()
      };

      const insertPayload = {
        ...updatePayload,
        user_id: userId,
        module_id: module.id,
        created_at: new Date().toISOString()
      };

      const { data, error } = existing
        ? // Update existing
          await supabase
            .schema('admin').from('user_modules')
            .update(updatePayload)
            .eq('user_id', userId)
            .eq('module_id', module.id)
            .select()
            .single()
        : // Insert new
          await supabase
            .schema('admin').from('user_modules')
            .insert(insertPayload)
            .select()
            .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to grant permission:', error);
      return null;
    }
  }

  /**
   * Revoke permission from user for a module
   */
  async revokePermission(
    userId: string,
    moduleCode: string
  ): Promise<boolean> {
    try {
      const { data: module, error: modError } = await supabase
        .schema('admin').from('modules')
        .select('id')
        .eq('code', moduleCode)
        .single();

      if (modError || !module) return false;

      const { error } = await supabase
        .schema('admin').from('user_modules')
        .delete()
        .eq('user_id', userId)
        .eq('module_id', module.id);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Failed to revoke permission:', error);
      return false;
    }
  }

  /**
   * Fetch all modules in system
   */
  async fetchAllModules(categoryFilter?: AdminModule['category']): Promise<AdminModule[]> {
    try {
      let query = supabase
        .schema('admin').from('modules')
        .select('*')
        .eq('is_active', true);

      if (categoryFilter) {
        query = query.eq('category', categoryFilter);
      }

      const { data, error } = await query.order('name');

      if (error) throw error;
      return (data || []).map((module) => ({
        ...module,
        category: module.category as AdminModule['category']
      }));
    } catch (error) {
      console.error('Failed to fetch modules:', error);
      return [];
    }
  }

  /**
   * Fetch all roles in system
   */
  async fetchAllRoles(): Promise<AdminRole[]> {
    try {
      const { data, error } = await supabase
        .schema('admin').from('roles')
        .select('*')
        .eq('is_active', true)
        .order('hierarchy_level');

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Failed to fetch roles:', error);
      return [];
    }
  }
}

export const adminPermissions = new AdminPermissionsService();


/**
 * Admin Audit Logging Service
 * 
 * Logs all admin actions to admin.permission_audit table.
 * Tracks: grant, revoke, modify, expire actions on permissions.
 * 
 * SINGLE SOURCE OF TRUTH: admin.permission_audit table
 */

import { supabase } from '../../../lib/supabase';
import { PermissionAuditLog, UserState } from '../types';

type AuditActionType = 'grant' | 'revoke' | 'modify' | 'expire';

class AdminAuditService {
  /**
   * Log permission grant action
   */
  async logGrant(
    userId: string,
    userName: string,
    userRole: string,
    targetUserId: string,
    moduleId: string,
    expiresAt?: Date
  ): Promise<void> {
    await this.log('grant', userId, userName, userRole, {
      targetUserId,
      moduleId,
      expiresAt
    });
  }

  /**
   * Log permission revoke action
   */
  async logRevoke(
    userId: string,
    userName: string,
    userRole: string,
    targetUserId: string,
    moduleId: string
  ): Promise<void> {
    await this.log('revoke', userId, userName, userRole, {
      targetUserId,
      moduleId
    });
  }

  /**
   * Generic audit log
   */
  private async log(
    action: AuditActionType,
    userId: string,
    userName: string,
    userRole: string,
    details: Record<string, any>
  ): Promise<void> {
    try {
      const { error } = await supabase
        .schema('admin')
        .from('permission_audit')
        .insert([
          {
            action_type: action,
            target_type: details.target_type || 'user_module',
            target_id: details.targetUserId || details.moduleId || userId,
            user_id: details.targetUserId || null,
            module_id: details.moduleId || null,
            role_id: details.roleId || null,
            old_value: details.oldValue || null,
            new_value: details.newValue || details,
            modified_by: userId,
            reason: details.reason || `Action: ${action} by ${userName} (${userRole})`
          }
        ]);

      if (error) {
        console.error('[AdminAuditService] Log failed:', error);
      }
    } catch (e) {
      console.error('[AdminAuditService] Exception:', e);
    }
  }

  /**
   * Fetch recent audit logs
   */
  async fetchAuditLogs(
    limit: number = 50,
    filters?: { startDate?: Date; userId?: string }
  ): Promise<PermissionAuditLog[]> {
    let query = supabase
      .schema('admin')
      .from('permission_audit')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (filters?.startDate) {
      const hours = Math.floor((Date.now() - filters.startDate.getTime()) / (1000 * 60 * 60));
      const startDate = new Date();
      startDate.setHours(startDate.getHours() - hours);

      return this.fetchAuditLogs(limit, { 
        startDate 
      });
    }

    const { data, error } = await query;

    if (error) {
      console.error('[AdminAuditService] Fetch failed:', error);
      return [];
    }

    return data || [];
  }
}

export const adminAudit = new AdminAuditService();


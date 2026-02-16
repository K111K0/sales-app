import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { Save, Plus, Trash2, RefreshCw } from 'lucide-react';
import { adminAudit } from '../services/adminAudit';
import { useStore } from '../../../store';

interface RoleRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  hierarchy_level: number;
  is_active: boolean | null;
}

interface ModuleRow {
  id: string;
  code: string;
  name: string;
  category: string;
  route: string | null;
  requires_approval: boolean | null;
  is_active: boolean | null;
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
}

interface RoleModuleRow {
  id?: string;
  role_id: string;
  module_id: string;
  can_view: boolean | null;
  can_create: boolean | null;
  can_edit: boolean | null;
  can_delete: boolean | null;
  can_approve: boolean | null;
}

interface UserModuleRow {
  id?: string;
  user_id: string;
  module_id: string;
  can_view: boolean | null;
  can_create: boolean | null;
  can_edit: boolean | null;
  can_delete: boolean | null;
  can_approve: boolean | null;
  expires_at: string | null;
}

const RolesPermissionsManager: React.FC = () => {
  const { user } = useStore();
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');

  const [roleModules, setRoleModules] = useState<Record<string, RoleModuleRow>>({});
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [userModules, setUserModules] = useState<Record<string, UserModuleRow>>({});

  const [newRole, setNewRole] = useState({ code: '', name: '', hierarchy_level: 50 });
  const [newModule, setNewModule] = useState({ code: '', name: '', category: 'admin', route: '' });

  const [overrideModuleId, setOverrideModuleId] = useState('');
  const [overridePerms, setOverridePerms] = useState({
    can_view: true,
    can_create: false,
    can_edit: false,
    can_delete: false,
    can_approve: false,
    expires_at: ''
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const [rolesRes, modulesRes, profilesRes] = await Promise.all([
        supabase.schema('admin').from('roles').select('*').order('hierarchy_level'),
        supabase.schema('admin').from('modules').select('*').order('name'),
        supabase.from('profiles').select('id, full_name, email').limit(5000)
      ]);

      if (rolesRes.error) throw rolesRes.error;
      if (modulesRes.error) throw modulesRes.error;
      if (profilesRes.error) throw profilesRes.error;

      setRoles(rolesRes.data || []);
      setModules(modulesRes.data || []);
      setProfiles((profilesRes.data || []).filter((profile: any) => profile.email));
    } catch (err) {
      console.error('Failed to load RBAC data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load RBAC data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const loadRoleModules = async (roleId: string) => {
    if (!roleId) return;
    const { data, error: roleModError } = await supabase
      .schema('admin')
      .from('role_modules')
      .select('*')
      .eq('role_id', roleId);

    if (roleModError) {
      setError(roleModError.message);
      return;
    }

    const next: Record<string, RoleModuleRow> = {};
    (data || []).forEach((row) => {
      next[row.module_id] = row as RoleModuleRow;
    });
    setRoleModules(next);
  };

  const loadUserAssignments = async (userId: string) => {
    if (!userId) return;

    const [userRolesRes, userModulesRes] = await Promise.all([
      supabase.schema('admin').from('user_roles').select('role_id').eq('user_id', userId),
      supabase.schema('admin').from('user_modules').select('*').eq('user_id', userId)
    ]);

    if (userRolesRes.error) {
      setError(userRolesRes.error.message);
      return;
    }
    if (userModulesRes.error) {
      setError(userModulesRes.error.message);
      return;
    }

    setUserRoles((userRolesRes.data || []).map((row) => row.role_id));

    const nextModules: Record<string, UserModuleRow> = {};
    (userModulesRes.data || []).forEach((row) => {
      nextModules[row.module_id] = row as UserModuleRow;
    });
    setUserModules(nextModules);
  };

  useEffect(() => {
    if (selectedRoleId) void loadRoleModules(selectedRoleId);
  }, [selectedRoleId]);

  useEffect(() => {
    if (selectedUserId) void loadUserAssignments(selectedUserId);
  }, [selectedUserId]);

  const saveRoleModulePermissions = async () => {
    if (!selectedRoleId) return;
    setSaving(true);

    try {
      const payload = modules.map((module) => {
        const row = roleModules[module.id] || {
          role_id: selectedRoleId,
          module_id: module.id,
          can_view: false,
          can_create: false,
          can_edit: false,
          can_delete: false,
          can_approve: false,
        };

        return {
          role_id: selectedRoleId,
          module_id: module.id,
          can_view: row.can_view ?? false,
          can_create: row.can_create ?? false,
          can_edit: row.can_edit ?? false,
          can_delete: row.can_delete ?? false,
          can_approve: row.can_approve ?? false,
        };
      });

      const { error: upsertError } = await supabase
        .schema('admin')
        .from('role_modules')
        .upsert(payload, { onConflict: 'role_id,module_id' });

      if (upsertError) throw upsertError;
    } catch (err) {
      console.error('Failed to update role permissions:', err);
      setError(err instanceof Error ? err.message : 'Failed to update role permissions');
    } finally {
      setSaving(false);
    }
  };

  const addRole = async () => {
    if (!newRole.code || !newRole.name) return;
    setSaving(true);
    try {
      const { data, error: insertError } = await supabase
        .schema('admin')
        .from('roles')
        .insert({
          code: newRole.code,
          name: newRole.name,
          hierarchy_level: newRole.hierarchy_level,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (insertError) throw insertError;
      if (data) setRoles((prev) => [...prev, data as RoleRow]);
      setNewRole({ code: '', name: '', hierarchy_level: 50 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add role');
    } finally {
      setSaving(false);
    }
  };

  const addModule = async () => {
    if (!newModule.code || !newModule.name) return;
    setSaving(true);
    try {
      const { data, error: insertError } = await supabase
        .schema('admin')
        .from('modules')
        .insert({
          code: newModule.code,
          name: newModule.name,
          category: newModule.category,
          route: newModule.route || null,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (insertError) throw insertError;
      if (data) setModules((prev) => [...prev, data as ModuleRow]);
      setNewModule({ code: '', name: '', category: 'admin', route: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add module');
    } finally {
      setSaving(false);
    }
  };

  const updateRole = async (role: RoleRow) => {
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .schema('admin')
        .from('roles')
        .update({
          name: role.name,
          description: role.description,
          hierarchy_level: role.hierarchy_level,
          is_active: role.is_active ?? true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', role.id);

      if (updateError) throw updateError;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    } finally {
      setSaving(false);
    }
  };

  const deactivateRole = async (roleId: string) => {
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .schema('admin')
        .from('roles')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', roleId);

      if (updateError) throw updateError;
      setRoles((prev) => prev.map((role) => (role.id === roleId ? { ...role, is_active: false } : role)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate role');
    } finally {
      setSaving(false);
    }
  };

  const updateModule = async (module: ModuleRow) => {
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .schema('admin')
        .from('modules')
        .update({
          name: module.name,
          category: (module.category as any) as 'admin' | 'sales' | 'monitoring' | 'settings',
          route: module.route,
          requires_approval: module.requires_approval ?? false,
          is_active: module.is_active ?? true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', module.id);

      if (updateError) throw updateError;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update module');
    } finally {
      setSaving(false);
    }
  };

  const deactivateModule = async (moduleId: string) => {
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .schema('admin')
        .from('modules')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', moduleId);

      if (updateError) throw updateError;
      setModules((prev) => prev.map((module) => (module.id === moduleId ? { ...module, is_active: false } : module)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate module');
    } finally {
      setSaving(false);
    }
  };

  const toggleRolePermission = (moduleId: string, field: keyof RoleModuleRow) => {
    setRoleModules((prev) => {
      const current = prev[moduleId] || {
        role_id: selectedRoleId,
        module_id: moduleId,
        can_view: false,
        can_create: false,
        can_edit: false,
        can_delete: false,
        can_approve: false,
      };
      return {
        ...prev,
        [moduleId]: {
          ...current,
          [field]: !current[field],
        } as RoleModuleRow,
      };
    });
  };

  const addUserRole = async (roleId: string) => {
    if (!selectedUserId) return;
    setSaving(true);
    try {
      const { error: insertError } = await supabase
        .schema('admin')
        .from('user_roles')
        .insert({
          user_id: selectedUserId,
          role_id: roleId,
          created_at: new Date().toISOString(),
        });

      if (insertError) throw insertError;
      setUserRoles((prev) => [...prev, roleId]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign role');
    } finally {
      setSaving(false);
    }
  };

  const removeUserRole = async (roleId: string) => {
    if (!selectedUserId) return;
    setSaving(true);
    try {
      const { error: deleteError } = await supabase
        .schema('admin')
        .from('user_roles')
        .delete()
        .eq('user_id', selectedUserId)
        .eq('role_id', roleId);

      if (deleteError) throw deleteError;
      setUserRoles((prev) => prev.filter((id) => id !== roleId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove role');
    } finally {
      setSaving(false);
    }
  };

  const grantUserOverride = async () => {
    if (!selectedUserId || !overrideModuleId) return;
    setSaving(true);

    try {
      const payload = {
        user_id: selectedUserId,
        module_id: overrideModuleId,
        can_view: overridePerms.can_view,
        can_create: overridePerms.can_create,
        can_edit: overridePerms.can_edit,
        can_delete: overridePerms.can_delete,
        can_approve: overridePerms.can_approve,
        expires_at: overridePerms.expires_at ? new Date(overridePerms.expires_at).toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      const { error: upsertError } = await supabase
        .schema('admin')
        .from('user_modules')
        .upsert(payload, { onConflict: 'user_id,module_id' });

      if (upsertError) throw upsertError;

      if (user.id) {
        await adminAudit.logGrant(user.id, user.name, user.role, selectedUserId, overrideModuleId);
      }

      await loadUserAssignments(selectedUserId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to grant override');
    } finally {
      setSaving(false);
    }
  };

  const revokeUserOverride = async (moduleId: string) => {
    if (!selectedUserId) return;
    setSaving(true);

    try {
      const { error: deleteError } = await supabase
        .schema('admin')
        .from('user_modules')
        .delete()
        .eq('user_id', selectedUserId)
        .eq('module_id', moduleId);

      if (deleteError) throw deleteError;

      if (user.id) {
        await adminAudit.logRevoke(user.id, user.name, user.role, selectedUserId, moduleId);
      }

      await loadUserAssignments(selectedUserId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke override');
    } finally {
      setSaving(false);
    }
  };

  const activeUser = useMemo(() => profiles.find((profile) => profile.id === selectedUserId), [profiles, selectedUserId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="card-glass p-6 rounded-2xl border border-white/60">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Roles & Permissions</h2>
            <p className="text-sm text-gray-600">Manage admin modules, roles, and per-user overrides.</p>
          </div>
          <button
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="card-glass p-4 rounded-xl border border-red-200 bg-red-50/70 text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-glass p-4 rounded-xl border border-white/60">
          <h3 className="font-semibold text-gray-800 mb-3">Roles</h3>
          <div className="space-y-3">
            {roles.map((role) => (
              <div key={role.id} className="border-b pb-3">
                <div className="text-xs text-gray-500 mb-1">{role.code}</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    value={role.name}
                    onChange={(e) => setRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, name: e.target.value } : r)))}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <input
                    type="number"
                    value={role.hierarchy_level}
                    onChange={(e) => setRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, hierarchy_level: Number(e.target.value) } : r)))}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => void updateRole(role)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg"
                    >
                      <Save size={14} />
                      Save
                    </button>
                    <button
                      onClick={() => void deactivateRole(role.id)}
                      disabled={saving || role.is_active === false}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-red-600 text-white rounded-lg disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      Deactivate
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-2">
            <input
              placeholder="Role code"
              value={newRole.code}
              onChange={(e) => setNewRole((prev) => ({ ...prev, code: e.target.value }))}
              className="px-3 py-2 border rounded-lg"
            />
            <input
              placeholder="Role name"
              value={newRole.name}
              onChange={(e) => setNewRole((prev) => ({ ...prev, name: e.target.value }))}
              className="px-3 py-2 border rounded-lg"
            />
            <input
              type="number"
              placeholder="Level"
              value={newRole.hierarchy_level}
              onChange={(e) => setNewRole((prev) => ({ ...prev, hierarchy_level: Number(e.target.value) }))}
              className="px-3 py-2 border rounded-lg"
            />
            <button
              onClick={addRole}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg"
            >
              <Plus size={14} />
              Add Role
            </button>
          </div>
        </div>

        <div className="card-glass p-4 rounded-xl border border-white/60">
          <h3 className="font-semibold text-gray-800 mb-3">Modules</h3>
          <div className="space-y-3">
            {modules.map((module) => (
              <div key={module.id} className="border-b pb-3">
                <div className="text-xs text-gray-500 mb-1">{module.code}</div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input
                    value={module.name}
                    onChange={(e) => setModules((prev) => prev.map((m) => (m.id === module.id ? { ...m, name: e.target.value } : m)))}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <select
                    value={module.category}
                    onChange={(e) => setModules((prev) => prev.map((m) => (m.id === module.id ? { ...m, category: e.target.value } : m)))}
                    className="px-3 py-2 border rounded-lg"
                  >
                    <option value="admin">admin</option>
                    <option value="sales">sales</option>
                    <option value="monitoring">monitoring</option>
                    <option value="settings">settings</option>
                  </select>
                  <input
                    value={module.route || ''}
                    onChange={(e) => setModules((prev) => prev.map((m) => (m.id === module.id ? { ...m, route: e.target.value } : m)))}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => void updateModule(module)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg"
                    >
                      <Save size={14} />
                      Save
                    </button>
                    <button
                      onClick={() => void deactivateModule(module.id)}
                      disabled={saving || module.is_active === false}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-red-600 text-white rounded-lg disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      Deactivate
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-2">
            <input
              placeholder="Module code"
              value={newModule.code}
              onChange={(e) => setNewModule((prev) => ({ ...prev, code: e.target.value }))}
              className="px-3 py-2 border rounded-lg"
            />
            <input
              placeholder="Module name"
              value={newModule.name}
              onChange={(e) => setNewModule((prev) => ({ ...prev, name: e.target.value }))}
              className="px-3 py-2 border rounded-lg"
            />
            <select
              value={newModule.category}
              onChange={(e) => setNewModule((prev) => ({ ...prev, category: e.target.value }))}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="admin">admin</option>
              <option value="sales">sales</option>
              <option value="monitoring">monitoring</option>
              <option value="settings">settings</option>
            </select>
            <input
              placeholder="Route"
              value={newModule.route}
              onChange={(e) => setNewModule((prev) => ({ ...prev, route: e.target.value }))}
              className="px-3 py-2 border rounded-lg"
            />
            <button
              onClick={addModule}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg"
            >
              <Plus size={14} />
              Add Module
            </button>
          </div>
        </div>
      </div>

      <div className="card-glass p-4 rounded-xl border border-white/60">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-800">Role Module Permissions</h3>
          <div className="flex items-center gap-2">
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            >
              <option value="">Select role</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
            <button
              onClick={saveRoleModulePermissions}
              disabled={!selectedRoleId || saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg"
            >
              <Save size={14} />
              Save Permissions
            </button>
          </div>
        </div>

        {selectedRoleId && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="p-2 text-left">Module</th>
                  <th className="p-2">View</th>
                  <th className="p-2">Create</th>
                  <th className="p-2">Edit</th>
                  <th className="p-2">Delete</th>
                  <th className="p-2">Approve</th>
                </tr>
              </thead>
              <tbody>
                {modules.map((module) => {
                  const perms = roleModules[module.id] || {
                    role_id: selectedRoleId,
                    module_id: module.id,
                    can_view: false,
                    can_create: false,
                    can_edit: false,
                    can_delete: false,
                    can_approve: false,
                  };

                  return (
                    <tr key={module.id} className="border-b">
                      <td className="p-2 text-left">
                        <div className="font-semibold text-gray-900">{module.name}</div>
                        <div className="text-xs text-gray-500">{module.code}</div>
                      </td>
                      {(['can_view', 'can_create', 'can_edit', 'can_delete', 'can_approve'] as Array<keyof RoleModuleRow>).map((field) => (
                        <td key={field} className="p-2 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(perms[field])}
                            onChange={() => toggleRolePermission(module.id, field)}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-glass p-4 rounded-xl border border-white/60">
          <h3 className="font-semibold text-gray-800 mb-3">User Roles</h3>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg mb-3"
          >
            <option value="">Select user</option>
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.full_name || profile.email}
              </option>
            ))}
          </select>

          {selectedUserId && (
            <div className="space-y-2">
              {roles.map((role) => {
                const assigned = userRoles.includes(role.id);
                return (
                  <div key={role.id} className="flex items-center justify-between border-b pb-2">
                    <div>
                      <div className="font-semibold text-gray-900">{role.name}</div>
                      <div className="text-xs text-gray-500">{role.code}</div>
                    </div>
                    {assigned ? (
                      <button
                        onClick={() => void removeUserRole(role.id)}
                        disabled={saving}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600 text-white"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    ) : (
                      <button
                        onClick={() => void addUserRole(role.id)}
                        disabled={saving}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-green-600 text-white"
                      >
                        <Plus size={14} />
                        Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card-glass p-4 rounded-xl border border-white/60">
          <h3 className="font-semibold text-gray-800 mb-3">User Module Overrides</h3>
          <div className="space-y-3">
            <select
              value={overrideModuleId}
              onChange={(e) => setOverrideModuleId(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">Select module</option>
              {modules.map((module) => (
                <option key={module.id} value={module.id}>
                  {module.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {(['can_view', 'can_create', 'can_edit', 'can_delete', 'can_approve'] as Array<keyof typeof overridePerms>).map((perm) => (
                <label key={perm} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(overridePerms[perm])}
                    onChange={() => setOverridePerms((prev) => ({ ...prev, [perm]: !prev[perm] }))}
                  />
                  {String(perm).replace('can_', '')}
                </label>
              ))}
            </div>
            <input
              type="datetime-local"
              value={overridePerms.expires_at}
              onChange={(e) => setOverridePerms((prev) => ({ ...prev, expires_at: e.target.value }))}
              className="w-full px-3 py-2 border rounded-lg"
            />
            <button
              onClick={grantUserOverride}
              disabled={!selectedUserId || !overrideModuleId || saving}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg"
            >
              Grant Override
            </button>
          </div>

          {selectedUserId && (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-gray-500">Overrides for {activeUser?.full_name || activeUser?.email}</p>
              {Object.values(userModules).map((moduleOverride: any) => {
                const override = moduleOverride as { module_id: string; expires_at?: string };
                const module = modules.find((m) => m.id === override.module_id);
                return (
                  <div key={override.module_id} className="flex items-center justify-between border-b pb-2">
                    <div>
                      <div className="font-semibold text-gray-900">{module?.name || override.module_id}</div>
                      <div className="text-xs text-gray-500">Expires: {override.expires_at || 'Never'}</div>
                    </div>
                    <button
                      onClick={() => void revokeUserOverride(override.module_id)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600 text-white"
                    >
                      <Trash2 size={14} />
                      Revoke
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RolesPermissionsManager;

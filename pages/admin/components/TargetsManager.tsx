import React, { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { Plus, Save, Trash2, RefreshCw } from 'lucide-react';

interface TargetRow {
  id: string;
  email: string;
  Name: string | null;
  target_visits: number | null;
  target_calls: number | null;
  target_reachability: number | null;
  target_gmv: number | null;
  target_quotations: number | null;
  working_days: number | null;
}

const TargetsManager: React.FC = () => {
  const [targets, setTargets] = useState<TargetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newTarget, setNewTarget] = useState<Omit<TargetRow, 'id'>>({
    email: '',
    Name: '',
    target_visits: 0,
    target_calls: 0,
    target_reachability: 0,
    target_gmv: 0,
    target_quotations: 0,
    working_days: 22,
  });

  const loadTargets = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('targets')
        .select('id, email, Name, target_visits, target_calls, target_reachability, target_gmv, target_quotations, working_days')
        .order('email');

      if (fetchError) throw fetchError;
      setTargets(data || []);
    } catch (err) {
      console.error('Failed to load targets:', err);
      setError(err instanceof Error ? err.message : 'Failed to load targets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTargets();
  }, []);

  const updateTarget = async (row: TargetRow) => {
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from('targets')
        .update({
          email: row.email,
          Name: row.Name,
          target_visits: row.target_visits,
          target_calls: row.target_calls,
          target_reachability: row.target_reachability,
          target_gmv: row.target_gmv,
          target_quotations: row.target_quotations,
          working_days: row.working_days,
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id);

      if (updateError) throw updateError;
    } catch (err) {
      console.error('Failed to update target:', err);
      setError(err instanceof Error ? err.message : 'Failed to update target');
    } finally {
      setSaving(false);
    }
  };

  const createTarget = async () => {
    if (!newTarget.email) {
      setError('Email is required');
      return;
    }

    setSaving(true);
    try {
      const { data, error: insertError } = await supabase
        .from('targets')
        .insert({
          ...newTarget,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (insertError) throw insertError;
      if (data) {
        setTargets((prev) => [...prev, data as TargetRow]);
        setNewTarget({
          email: '',
          Name: '',
          target_visits: 0,
          target_calls: 0,
          target_reachability: 0,
          target_gmv: 0,
          target_quotations: 0,
          working_days: 22,
        });
      }
    } catch (err) {
      console.error('Failed to create target:', err);
      setError(err instanceof Error ? err.message : 'Failed to create target');
    } finally {
      setSaving(false);
    }
  };

  const deleteTarget = async (targetId: string) => {
    setSaving(true);
    try {
      const { error: deleteError } = await supabase
        .from('targets')
        .delete()
        .eq('id', targetId);

      if (deleteError) throw deleteError;
      setTargets((prev) => prev.filter((target) => target.id !== targetId));
    } catch (err) {
      console.error('Failed to delete target:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete target');
    } finally {
      setSaving(false);
    }
  };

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
            <h2 className="text-2xl font-bold text-gray-900">Targets Manager</h2>
            <p className="text-sm text-gray-600">Manage daily KPI targets for visits, calls, and quotations.</p>
          </div>
          <button
            onClick={() => void loadTargets()}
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

      <div className="card-glass p-4 rounded-xl border border-white/60">
        <h3 className="font-semibold text-gray-800 mb-3">Add New Target</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="email"
            placeholder="Email"
            value={newTarget.email}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, email: e.target.value }))}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            placeholder="Name"
            value={newTarget.Name || ''}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, Name: e.target.value }))}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="number"
            placeholder="Visits"
            value={newTarget.target_visits || 0}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, target_visits: Number(e.target.value) }))}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="number"
            placeholder="Calls"
            value={newTarget.target_calls || 0}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, target_calls: Number(e.target.value) }))}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="number"
            placeholder="Quotations"
            value={newTarget.target_quotations || 0}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, target_quotations: Number(e.target.value) }))}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="number"
            placeholder="Reachability"
            value={newTarget.target_reachability || 0}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, target_reachability: Number(e.target.value) }))}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="number"
            placeholder="GMV"
            value={newTarget.target_gmv || 0}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, target_gmv: Number(e.target.value) }))}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="number"
            placeholder="Working days"
            value={newTarget.working_days || 22}
            onChange={(e) => setNewTarget((prev) => ({ ...prev, working_days: Number(e.target.value) }))}
            className="px-3 py-2 border rounded-lg"
          />
          <button
            onClick={createTarget}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white"
          >
            <Plus size={14} />
            Add
          </button>
        </div>
      </div>

      <div className="card-glass p-4 rounded-xl border border-white/60">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600">
                <th className="p-2 text-left">Email</th>
                <th className="p-2 text-left">Name</th>
                <th className="p-2 text-left">Visits</th>
                <th className="p-2 text-left">Calls</th>
                <th className="p-2 text-left">Quotes</th>
                <th className="p-2 text-left">Reachability</th>
                <th className="p-2 text-left">GMV</th>
                <th className="p-2 text-left">Working Days</th>
                <th className="p-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {targets.map((row) => (
                <tr key={row.id} className="border-b">
                  <td className="p-2">
                    <input
                      value={row.email}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, email: e.target.value } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      value={row.Name || ''}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, Name: e.target.value } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      value={row.target_visits || 0}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, target_visits: Number(e.target.value) } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      value={row.target_calls || 0}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, target_calls: Number(e.target.value) } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      value={row.target_quotations || 0}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, target_quotations: Number(e.target.value) } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      value={row.target_reachability || 0}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, target_reachability: Number(e.target.value) } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      value={row.target_gmv || 0}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, target_gmv: Number(e.target.value) } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      value={row.working_days || 0}
                      onChange={(e) =>
                        setTargets((prev) =>
                          prev.map((target) =>
                            target.id === row.id ? { ...target, working_days: Number(e.target.value) } : target
                          )
                        )
                      }
                      className="w-full px-2 py-1 border rounded"
                    />
                  </td>
                  <td className="p-2 flex gap-2">
                    <button
                      onClick={() => void updateTarget(row)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-600 text-white"
                    >
                      <Save size={14} />
                      Save
                    </button>
                    <button
                      onClick={() => void deleteTarget(row.id)}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-600 text-white"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TargetsManager;


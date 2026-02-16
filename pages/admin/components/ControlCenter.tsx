import React, { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { Eye, Users, Shield, Target } from 'lucide-react';

interface OverviewMetric {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

const ControlCenter: React.FC = () => {
  const [metrics, setMetrics] = useState<OverviewMetric[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [customersRes, usersRes, targetsRes, rolesRes, modulesRes] = await Promise.all([
        supabase.from('customers_import').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('targets').select('*', { count: 'exact', head: true }),
        supabase.schema('admin').from('roles').select('*', { count: 'exact', head: true }),
        supabase.schema('admin').from('modules').select('*', { count: 'exact', head: true })
      ]);

      setMetrics([
        {
          label: 'Customers',
          value: customersRes.count || 0,
          icon: <Users size={20} />,
          color: 'bg-blue-50 text-blue-700 border-blue-200'
        },
        {
          label: 'Users',
          value: usersRes.count || 0,
          icon: <Eye size={20} />,
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200'
        },
        {
          label: 'Targets',
          value: targetsRes.count || 0,
          icon: <Target size={20} />,
          color: 'bg-orange-50 text-orange-700 border-orange-200'
        },
        {
          label: 'Roles',
          value: rolesRes.count || 0,
          icon: <Shield size={20} />,
          color: 'bg-purple-50 text-purple-700 border-purple-200'
        },
        {
          label: 'Modules',
          value: modulesRes.count || 0,
          icon: <Shield size={20} />,
          color: 'bg-slate-50 text-slate-700 border-slate-200'
        }
      ]);

      setLoading(false);
    };

    void load();
  }, []);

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
        <h2 className="text-2xl font-bold text-gray-900">Control Center</h2>
        <p className="text-sm text-gray-600">Bird-eye view of system controls, roles, and daily oversight.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <div key={metric.label} className={`p-4 rounded-xl border ${metric.color}`}>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white/70">{metric.icon}</div>
              <div>
                <p className="text-xs uppercase tracking-wide">{metric.label}</p>
                <p className="text-2xl font-bold">{metric.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card-glass p-6 rounded-2xl border border-white/60">
        <h3 className="font-semibold text-gray-800 mb-2">Control Checklist</h3>
        <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
          <li>Confirm every user has an assigned role and module permissions.</li>
          <li>Review targets daily and adjust KPI values as needed.</li>
          <li>Audit overrides and activity logs for compliance.</li>
          <li>Keep customer assignments aligned with district + city coverage.</li>
        </ul>
      </div>
    </div>
  );
};

export default ControlCenter;


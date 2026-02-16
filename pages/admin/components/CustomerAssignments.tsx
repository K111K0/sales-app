import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { RefreshCw, Save } from 'lucide-react';

interface CustomerRow {
  customerid: string;
  customer_name: string | null;
  district: string | null;
  city: string | null;
  assignee: string | null;
  call_assignee: string | null;
}

interface UserOption {
  id: string;
  email: string;
  name: string;
}

const CustomerAssignments: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [pendingEdits, setPendingEdits] = useState<Record<string, Partial<CustomerRow>>>({});

  const [bulkMode, setBulkMode] = useState<'district' | 'city'>('district');
  const [bulkValue, setBulkValue] = useState('');
  const [bulkUser, setBulkUser] = useState('');
  const [bulkField, setBulkField] = useState<'assignee' | 'call_assignee'>('assignee');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: customerData, error: customerError }, { data: profileData, error: profileError }] = await Promise.all([
        supabase
          .from('customers_import')
          .select('customerid, customer_name, district, city, assignee, call_assignee')
          .limit(5000),
        supabase
          .from('profiles')
          .select('id, full_name, email')
          .limit(5000),
      ]);

      if (customerError) throw customerError;
      if (profileError) throw profileError;

      setCustomers(customerData || []);
      setUsers(
        (profileData || [])
          .filter((profile: any) => profile.email)
          .map((profile: any) => ({
            id: profile.id,
            email: String(profile.email),
            name: String(profile.full_name || profile.email),
          }))
      );
    } catch (err) {
      console.error('Failed to load assignments:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const districts = useMemo(() => {
    return Array.from(new Set(customers.map((c) => c.district).filter(Boolean))) as string[];
  }, [customers]);

  const cities = useMemo(() => {
    return Array.from(new Set(customers.map((c) => c.city).filter(Boolean))) as string[];
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((customer) => {
      return (
        String(customer.customer_name || '').toLowerCase().includes(query) ||
        String(customer.customerid || '').toLowerCase().includes(query) ||
        String(customer.district || '').toLowerCase().includes(query) ||
        String(customer.city || '').toLowerCase().includes(query)
      );
    });
  }, [customers, search]);

  const updatePending = (customerId: string, field: 'assignee' | 'call_assignee', value: string) => {
    setPendingEdits((prev) => ({
      ...prev,
      [customerId]: {
        ...prev[customerId],
        [field]: value || null,
      },
    }));
  };

  const saveCustomer = async (customerId: string) => {
    const updates = pendingEdits[customerId];
    if (!updates) return;

    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from('customers_import')
        .update({
          assignee: updates.assignee ?? undefined,
          call_assignee: updates.call_assignee ?? undefined,
        })
        .eq('customerid', customerId);

      if (updateError) throw updateError;

      setCustomers((prev) =>
        prev.map((customer) =>
          customer.customerid === customerId
            ? {
                ...customer,
                assignee: updates.assignee ?? customer.assignee,
                call_assignee: updates.call_assignee ?? customer.call_assignee,
              }
            : customer
        )
      );

      setPendingEdits((prev) => {
        const next = { ...prev };
        delete next[customerId];
        return next;
      });
    } catch (err) {
      console.error('Failed to update customer assignment:', err);
      setError(err instanceof Error ? err.message : 'Failed to update assignment');
    } finally {
      setSaving(false);
    }
  };

  const applyBulkUpdate = async () => {
    if (!bulkValue || !bulkUser) return;

    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from('customers_import')
        .update({ [bulkField]: bulkUser })
        .eq(bulkMode === 'district' ? 'district' : 'city', bulkValue);

      if (updateError) throw updateError;

      setCustomers((prev) =>
        prev.map((customer) => {
          if ((bulkMode === 'district' ? customer.district : customer.city) === bulkValue) {
            return {
              ...customer,
              [bulkField]: bulkUser,
            } as CustomerRow;
          }
          return customer;
        })
      );
    } catch (err) {
      console.error('Bulk assignment failed:', err);
      setError(err instanceof Error ? err.message : 'Bulk assignment failed');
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
            <h2 className="text-2xl font-bold text-gray-900">Customer Assignments</h2>
            <p className="text-sm text-gray-600">Assign visit + call owners using the official `customers_import` fields.</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card-glass p-4 rounded-xl border border-white/60">
          <h3 className="font-semibold text-gray-800 mb-3">Bulk Assignment</h3>
          <div className="space-y-3">
            <div className="flex gap-2">
              <select
                value={bulkMode}
                onChange={(e) => setBulkMode(e.target.value as 'district' | 'city')}
                className="flex-1 px-3 py-2 border rounded-lg"
              >
                <option value="district">By district</option>
                <option value="city">By city</option>
              </select>
              <select
                value={bulkField}
                onChange={(e) => setBulkField(e.target.value as 'assignee' | 'call_assignee')}
                className="flex-1 px-3 py-2 border rounded-lg"
              >
                <option value="assignee">Visit assignee</option>
                <option value="call_assignee">Call assignee</option>
              </select>
            </div>
            <select
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">Select {bulkMode}</option>
              {(bulkMode === 'district' ? districts : cities).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <select
              value={bulkUser}
              onChange={(e) => setBulkUser(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">Select user</option>
              {users.map((user) => (
                <option key={user.email} value={user.email}>
                  {user.name}
                </option>
              ))}
            </select>
            <button
              onClick={applyBulkUpdate}
              disabled={!bulkValue || !bulkUser || saving}
              className="w-full px-4 py-2 bg-brand-500 text-white rounded-lg disabled:opacity-50"
            >
              Apply Bulk Update
            </button>
          </div>
        </div>
      </div>

      <div className="card-glass p-4 rounded-xl border border-white/60">
        <div className="flex items-center justify-between gap-4 mb-4">
          <input
            type="text"
            placeholder="Search by name, district, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg"
          />
          <span className="text-sm text-gray-500">{filteredCustomers.length} customers</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600">
                <th className="p-2 text-left">Customer</th>
                <th className="p-2 text-left">District</th>
                <th className="p-2 text-left">City</th>
                <th className="p-2 text-left">Visit Assignee</th>
                <th className="p-2 text-left">Call Assignee</th>
                <th className="p-2 text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => {
                const pending = pendingEdits[customer.customerid] || {};
                const assigneeValue = pending.assignee ?? customer.assignee ?? '';
                const callAssigneeValue = pending.call_assignee ?? customer.call_assignee ?? '';

                return (
                  <tr key={customer.customerid} className="border-b">
                    <td className="p-2">
                      <div className="font-semibold text-gray-900">{customer.customer_name || 'Unnamed'}</div>
                      <div className="text-xs text-gray-500">{customer.customerid}</div>
                    </td>
                    <td className="p-2">{customer.district || '-'}</td>
                    <td className="p-2">{customer.city || '-'}</td>
                    <td className="p-2">
                      <select
                        value={assigneeValue}
                        onChange={(e) => updatePending(customer.customerid, 'assignee', e.target.value)}
                        className="w-full px-2 py-1 border rounded"
                      >
                        <option value="">Unassigned</option>
                        {users.map((user) => (
                          <option key={user.email} value={user.email}>
                            {user.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <select
                        value={callAssigneeValue}
                        onChange={(e) => updatePending(customer.customerid, 'call_assignee', e.target.value)}
                        className="w-full px-2 py-1 border rounded"
                      >
                        <option value="">Unassigned</option>
                        {users.map((user) => (
                          <option key={user.email} value={user.email}>
                            {user.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <button
                        onClick={() => void saveCustomer(customer.customerid)}
                        disabled={!pendingEdits[customer.customerid] || saving}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white disabled:opacity-50"
                      >
                        <Save size={14} />
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CustomerAssignments;


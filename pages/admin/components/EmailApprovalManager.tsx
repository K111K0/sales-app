import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import {
  addApprovedEmail,
  removeApprovedEmail,
  getAllApprovedEmails,
} from '../services/emailApprovalService';

const EmailApprovalManager: React.FC = () => {
  const [emails, setEmails] = useState<any[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Load approved emails
  useEffect(() => {
    loadEmails();
  }, []);

  const loadEmails = async () => {
    try {
      setLoading(true);
      const data = await getAllApprovedEmails();
      setEmails(data);
    } catch (err) {
      setError('فشل تحميل البريد الإلكتروني المعتمد');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail) {
      setError('يرجى إدخال بريد إلكتروني');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await addApprovedEmail(newEmail, newName);
      setSuccess('تمت إضافة البريد الإلكتروني بنجاح');
      setNewEmail('');
      setNewName('');
      await loadEmails();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'فشل في إضافة البريد الإلكتروني');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveEmail = async (email: string) => {
    if (!confirm(`هل تريد إزالة ${email}؟`)) return;

    try {
      setLoading(true);
      setError(null);
      await removeApprovedEmail(email);
      setSuccess('تم حذف البريد الإلكتروني بنجاح');
      await loadEmails();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError('فشل حذف البريد الإلكتروني');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-6">إدارة البريد الإلكتروني المصرح به</h2>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-green-600 text-sm">
          {success}
        </div>
      )}

      {/* Add Email Form */}
      <form onSubmit={handleAddEmail} className="mb-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold mb-4">إضافة بريد إلكتروني جديد</h3>
        <div className="grid grid-cols-1 gap-4">
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="البريد الإلكتروني"
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            dir="ltr"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="الاسم (اختياري)"
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-on-accent rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Plus size={18} />}
            إضافة
          </button>
        </div>
      </form>

      {/* Emails List */}
      <div>
        <h3 className="text-lg font-semibold mb-4">البريد الإلكتروني المعتمد ({emails.length})</h3>
        {emails.length === 0 ? (
          <p className="text-gray-500 text-center py-4">لا توجد رسائل بريد إلكترونية معتمدة</p>
        ) : (
          <div className="space-y-2">
            {emails.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <div>
                  <p className="font-medium" dir="ltr">
                    {item.email}
                  </p>
                  {item.name && <p className="text-sm text-gray-500">{item.name}</p>}
                </div>
                <button
                  onClick={() => handleRemoveEmail(item.email)}
                  disabled={loading}
                  className="p-2 text-red-600 hover:bg-red-100 rounded transition disabled:opacity-50"
                  title="حذف"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmailApprovalManager;



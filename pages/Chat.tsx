import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { api } from '../services/api';
import { Notification } from '../types';
import { ADMIN_PRIVILEGED_ROLE_VALUES } from '../constants/roles';

const Chat: React.FC = () => {
  const { user } = useStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [level, setLevel] = useState<Notification['level']>('info');
  const canCreateNotification = ADMIN_PRIVILEGED_ROLE_VALUES.includes(user.role as typeof ADMIN_PRIVILEGED_ROLE_VALUES[number]);

  const load = async () => {
    setIsLoading(true);
    try {
      const data = await api.fetchNotifications();
      setNotifications(data);
    } catch (e) {
      console.error('Failed to load notifications', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!title.trim() || !message.trim()) return;
    try {
      const created = await api.createNotification({ title, message, level });
      if (created) {
        setNotifications(prev => [created as Notification, ...prev]);
      }
      setShowCreate(false);
      setTitle(''); setMessage(''); setLevel('info');
    } catch (e) {
      console.error('Create failed', e);
      alert('Failed to create notification');
    }
  };

  const handleMarkAsRead = async (notifId: string) => {
    if (!user.id) return;

    try {
      await api.markNotificationRead(notifId, user.id);
      // Update local state to reflect read status
      setNotifications(prev => prev.map(n => 
        n.id === notifId 
          ? { ...n, readBy: [...(n.readBy || []), user.id] }
          : n
      ));
    } catch (e) {
      console.error('Mark as read failed', e);
    }
  };

  const hasRead = (notif: Notification) => notif.readBy?.includes(user.id) || false;

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-strong">Updates & Notifications</h1>
          <div className="flex items-center gap-3">
            {canCreateNotification && (
              <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-on-accent rounded-lg">
                Create Notification
              </button>
            )}
            <button onClick={load} className="px-3 py-2 bg-glass-100 border border-border-glass rounded-lg text-glass-muted">Refresh</button>
          </div>
        </div>

        {showCreate && canCreateNotification && (
          <div className="mb-6 bg-glass-100 border border-border-glass rounded-2xl p-4">
            <div className="grid grid-cols-3 gap-3">
              <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Title" className="col-span-3 px-3 py-2 bg-transparent border border-glass-200 rounded text-strong placeholder-glass-muted" />
              <textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Message" className="col-span-3 px-3 py-2 bg-transparent border border-glass-200 rounded text-strong placeholder-glass-muted" />
              <select value={level} onChange={e=>setLevel(e.target.value as Notification['level'])} className="px-3 py-2 border border-glass-200 rounded text-strong bg-transparent">
                <option value="info" className="bg-glass-900">Info</option>
                <option value="success" className="bg-glass-900">Success</option>
                <option value="warning" className="bg-glass-900">Warning</option>
                <option value="error" className="bg-glass-900">Error</option>
              </select>
              <div className="col-span-2 flex gap-2 justify-end">
                <button onClick={()=>setShowCreate(false)} className="px-4 py-2 bg-glass-200 rounded text-strong hover:bg-glass-300">Cancel</button>
                <button onClick={handleCreate} className="px-4 py-2 bg-brand-600 text-on-accent rounded hover:bg-brand-700">Send</button>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {isLoading ? (
            <div className="text-glass-muted">Loading...</div>
          ) : notifications.length === 0 ? (
            <div className="text-center text-glass-muted">No notifications</div>
          ) : (
            notifications.map(n => {
              const isRead = hasRead(n);
              return (
                <div key={n.id} className={`p-4 rounded-2xl border transition-all ${n.level==='error' ?'ring-2 ring-red-500/20':''}${isRead ? 'bg-glass-200 border-border-glass' : 'bg-glass-100 border-border-glass/60'}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className={`font-semibold ${isRead ? 'text-glass-muted' : 'text-strong'}`}>{n.title}</h3>
                      <p className="text-xs text-glass-muted">{n.createdByName || 'System'} • {new Date(n.created_at).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-1 rounded text-xs ${n.level==='error' ?'bg-red-500 text-on-accent':'bg-white/10 text-glass-muted'}`}>{n.level}</span>
                      {!isRead && (
                        <button onClick={() => handleMarkAsRead(n.id)} className="px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded text-xs transition-colors">
                          Mark Read
                        </button>
                      )}
                      {isRead && (
                        <span className="text-xs text-glass-muted">✓ Read</span>
                      )}
                    </div>
                  </div>
                  <p className={`mt-3 text-sm ${isRead ? 'text-glass-muted' : 'text-strong'}`}>{n.message}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;



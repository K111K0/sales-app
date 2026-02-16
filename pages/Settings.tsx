import React, { useState } from 'react';
import { useStore } from '../store';
import { api } from '../services/api';

const Settings: React.FC = () => {
  const { user, setUser } = useStore();
  const [fullName, setFullName] = useState(user.name || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSaveProfile = async () => {
    if (!user.id) return;
    
    setSaving(true);
    setMessage(null);
    
    try {
      await api.updateUserProfile(user.id, {
        full_name: fullName
      });
      
      setUser({ name: fullName });
      setMessage({ type: 'success', text: 'Profile updated successfully' });
      setTimeout(() => setMessage(null), 3000);
    } catch (e) {
      console.error('Failed to update profile', e);
      setMessage({ type: 'error', text: 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const isProfileChanged = fullName !== user.name;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-glass-200 bg-clip-text text-transparent mb-2">Settings</h1>
        <p className="text-glass-muted">Manage your account and preferences</p>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border backdrop-blur-sm transition-all ${
          message.type === 'success' 
            ? 'bg-green-500/20 text-green-300 border-green-500/30' 
            : 'bg-red-500/20 text-red-300 border-red-500/30'
        }`}>
          {message.text}
        </div>
      )}

      {/* Profile Section */}
      <div className="bg-gradient-to-br from-glass-100 to-glass-100/50 border border-border-glass p-8 rounded-2xl shadow-lg shadow-black/10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center shadow-lg">
            <svg className="w-6 h-6 text-strong" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-strong">Profile Information</h2>
            <p className="text-sm text-glass-muted">Update your personal details</p>
          </div>
        </div>
        
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-strong mb-2">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3  border border-border-glass rounded-lg text-strong placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-strong mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={user.email || ''}
              disabled
              className="w-full px-4 py-3  border border-border-glass rounded-lg text-glass-muted cursor-not-allowed opacity-60"
            />
            <p className="text-xs text-glass-muted mt-1.5">Email address cannot be changed</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-strong mb-2">
              Role
            </label>
            <div className="w-full px-4 py-3  border border-border-glass rounded-lg text-glass-muted cursor-not-allowed opacity-60 flex items-center capitalize">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L9 5.414V18a1 1 0 102 0V5.414l6.293 6.293a1 1 0 001.414-1.414l-7-7z" />
              </svg>
              {user.role}
            </div>
          </div>

          <button
            onClick={handleSaveProfile}
            disabled={saving || !isProfileChanged}
            className="w-full px-6 py-3 bg-gradient-to-r from-brand-500 to-purple-600 hover:from-brand-600 hover:to-purple-700 disabled:from-glass-300 disabled:to-glass-300 text-on-accent font-semibold rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-brand-500/20 hover:shadow-lg hover:shadow-brand-500/40"
          >
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Saving...
              </span>
            ) : (
            'Save Changes'
            )}
          </button>
        </div>
      </div>

      {/* Geofence Overrides Section */}
      <div className="bg-gradient-to-br from-glass-100 to-glass-100/50 border border-border-glass p-8 rounded-2xl shadow-lg shadow-black/10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg">
            <svg className="w-6 h-6 text-strong" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m7.538-4.3a2.534 2.534 0 00-3.6-3.6l-.3.3m0 0a2.534 2.534 0 003.6 3.6l.3-.3" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-strong">Geofence Overrides</h2>
            <p className="text-sm text-glass-muted">Your daily override usage</p>
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="flex justify-between items-center p-4  rounded-lg border border-border-glass">
            <span className="text-glass-muted font-medium">Used Today</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-strong">{user.dailyOverridesUsed}</span>
              <span className="text-glass-muted">/ 3</span>
            </div>
          </div>

          <div className="flex justify-between items-center p-4  rounded-lg border border-border-glass">
            <span className="text-glass-muted font-medium">Last Override</span>
            <span className="text-strong font-medium">
              {user.lastOverrideDate ? new Date(user.lastOverrideDate).toLocaleDateString() : 'Never used'}
            </span>
          </div>

          <p className="text-sm text-glass-muted  p-4 rounded-lg border border-border-glass/50 leading-relaxed">
            You can override geofence restrictions up to <span className="font-semibold text-strong">3 times per day</span> when checking in outside the allowed radius. This feature helps you stay flexible during your sales visits.
          </p>
        </div>
      </div>

      {/* Account Information Section */}
      <div className="bg-gradient-to-br from-glass-100 to-glass-100/50 border border-border-glass p-8 rounded-2xl shadow-lg shadow-black/10">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg">
            <svg className="w-6 h-6 text-strong" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-strong">Account Information</h2>
            <p className="text-sm text-glass-muted">Your account details</p>
          </div>
        </div>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center p-4  rounded-lg border border-border-glass">
            <span className="text-glass-muted font-medium">User ID</span>
            <span className="text-strong font-mono text-sm">{user.id?.substring(0, 12)}...</span>
          </div>
          
          <div className="flex justify-between items-center p-4  rounded-lg border border-border-glass">
            <span className="text-glass-muted font-medium">Status</span>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-green-400 font-semibold">{user.isAuthenticated ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;




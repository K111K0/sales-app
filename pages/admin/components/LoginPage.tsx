import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useAdminStore as useStore } from '../store.ts';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useStore();

  // Redirect if already authenticated
  useEffect(() => {
    if (user.isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [user.isAuthenticated, navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Sign in with Supabase Auth
      const result = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (result.error) throw result.error;

      // Wait for auth state listener to process before navigating
      if (result.data.user) {
        // Give Supabase time to persist session and listeners to fire
        await new Promise(resolve => setTimeout(resolve, 500));
        navigate('/', { replace: true });
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="bg-glass-100 border border-border-glass p-8 rounded-3xl w-full max-w-md shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        
        <div className="relative z-10">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-linear-to-br from-brand-500 to-purple-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-on-accent mx-auto mb-4 shadow-lg shadow-brand-500/30">
              SP
            </div>
            <h1 className="text-2xl font-bold text-strong">Dhyafatech Management</h1>
            <p className="text-glass-muted">Sign in to access your dashboard</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-500/20 border border-red-500/30 text-red-200 rounded-xl text-sm">
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-sm font-bold text-glass-muted mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full bg-glass-200 border border-border-glass rounded-xl p-3 text-strong placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="you@company.com"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-bold text-glass-muted mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full bg-glass-200 border border-border-glass rounded-xl p-3 text-strong placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-linear-to-r from-brand-600 to-indigo-600 rounded-xl font-bold text-on-accent shadow-lg shadow-brand-500/30 hover:shadow-brand-500/50 hover:scale-[1.02] transition-all disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-glass-muted">
            <p>Contact your administrator for account access</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;



import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import marketplaceLogo from './admin/marketplace.png';

const Login: React.FC = () => {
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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-200 p-4">
      <div className="bg-gray-300 border border-border-glass p-8 rounded-3xl w-full max-w-xl shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0  bg-purple-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        
        <div className="relative z-10">
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
            </div>
             <div className="flex items-center justify-center mb-2">
              <img src={marketplaceLogo} alt="Dhyafa Tech Logo" />
            </div>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-500/20 border border-red-500/30 text-red-200 rounded-xl text-sm">
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-md font-bold  text-gray-800 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full bg-glass-200 border border-border-glass rounded-xl p-3 text-strong placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-purple-900"
                placeholder="you@company.com"
                required
              />
            </div>
            
            <div>
              <label className="block text-md font-bold  text-gray-800 mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full bg-glass-200 border border-border-glass rounded-xl p-3 text-strong placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-purple-900"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#634e9b] rounded-xl font-bold text-on-accent shadow-lg shadow-purple-300 hover:shadow-purple-300/50 hover:scale-[1.02] transition-all duration-200 disabled:opacity-70 disabled:cursor-progress"
            >
              {loading ? 'Processing...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm  text-gray-800">
            <p>Contact your administrator for account access</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;


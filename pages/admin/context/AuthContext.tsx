import React, { createContext, useContext, useState } from 'react';
import { useStore } from '../../../store';
import { Loader2 } from 'lucide-react';

interface AuthContextType {
  currentUser: { uid: string; email?: string } | null;
  loading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  loading: false,
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout: storeLogout } = useStore();
  const [loading] = useState(false);

  // Use Supabase auth state from Zustand store
  const currentUser = user.isAuthenticated ? { uid: user.id, email: user.name } : null;

  const logout = () => {
    storeLogout();
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-blue-50">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ currentUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
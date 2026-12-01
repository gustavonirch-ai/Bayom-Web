import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setInMemoryAuthToken } from '../lib/api';
import type { UserProfile } from '../types/bayom';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ user: UserProfile | null; confirmationRequired?: boolean }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<UserProfile | null>;
  setUserDirect: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const data = await apiRequest<{ user: UserProfile }>('/api/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setInMemoryAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const data = await apiRequest<{
      token?: string;
      user?: UserProfile;
      confirmationRequired?: boolean;
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (data.confirmationRequired) {
      setInMemoryAuthToken(null);
      setUser(null);
      return {user:null,confirmationRequired:true};
    }
    if (!data.token || !data.user) throw new Error('Não foi possível concluir o cadastro.');
    setInMemoryAuthToken(data.token);
    setUser(data.user);
    return {user:data.user,confirmationRequired:false};
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setInMemoryAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        setUserDirect: setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}

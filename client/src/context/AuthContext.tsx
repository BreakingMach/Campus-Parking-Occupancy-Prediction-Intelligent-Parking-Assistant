import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { fetchMe, loginUser, logoutUser, registerAuthIssueHandler } from '../api/client';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  hasPermission: (perm: string) => boolean;
  login: (username: string, password: string) => Promise<{ user: User; redirect: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await fetchMe();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    registerAuthIssueHandler((status) => {
      if (status === 401) {
        setUser(null);
      } else if (status === 403) {
        refreshUser();
      }
    });
    return () => registerAuthIssueHandler(null);
  }, [refreshUser]);

  const login = async (username: string, password: string) => {
    const res = await loginUser(username, password);
    setUser(res.user);
    return res;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  };

  const hasPermission = useCallback(
    (perm: string) => Boolean(user && Array.isArray(user.permissions) && user.permissions.includes(perm)),
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, hasPermission, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, DemoAccount } from '../types';
import { DEMO_ACCOUNTS } from '../api/mockData';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => void;
  availableDemoAccounts: DemoAccount[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check saved session or check /api/auth/me
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
          setLoading(false);
          return;
        }
      } catch (err) {
        // server offline, fallback to cached or default
      }

      const cached = localStorage.getItem('lpu_parking_user');
      if (cached) {
        try {
          setUser(JSON.parse(cached));
        } catch {
          // parse error
        }
      } else {
        // Default to faculty demo user so the app is immediately navigable
        const defaultDemo = DEMO_ACCOUNTS[0];
        const defaultUser: User = {
          id: 1,
          username: defaultDemo.username,
          role: defaultDemo.role,
          role_label: defaultDemo.role_label,
          full_name: defaultDemo.name,
          home_block: defaultDemo.home_block,
          permissions: ['view_occupancy', 'view_analytics', 'camera_control', 'manage_users', 'view_audit'],
          landing_page: '/admin'
        };
        setUser(defaultUser);
        localStorage.setItem('lpu_parking_user', JSON.stringify(defaultUser));
      }
      setLoading(false);
    }

    checkAuth();
  }, []);

  const login = async (username: string, password: string = 'DemoPassword123!'): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password })
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        localStorage.setItem('lpu_parking_user', JSON.stringify(data.user));
        return true;
      }
    } catch {
      // offline or backend not running
    }

    // Match demo accounts
    const match = DEMO_ACCOUNTS.find(a => a.username.toLowerCase() === username.toLowerCase());
    if (match) {
      const perms = match.role === 'admin'
        ? ['view_occupancy', 'view_analytics', 'camera_control', 'manage_users', 'view_audit']
        : match.role === 'warden' || match.role === 'guard'
        ? ['view_occupancy', 'view_analytics', 'camera_control']
        : ['view_occupancy'];

      const fallbackUser: User = {
        id: match.role === 'admin' ? 1 : 2,
        username: match.username,
        role: match.role,
        role_label: match.role_label,
        full_name: match.name,
        home_block: match.home_block,
        permissions: perms,
        landing_page: match.role === 'admin' || match.role === 'warden' ? '/admin' : '/'
      };
      setUser(fallbackUser);
      localStorage.setItem('lpu_parking_user', JSON.stringify(fallbackUser));
      return true;
    }

    return false;
  };

  const switchRole = (role: UserRole) => {
    const target = DEMO_ACCOUNTS.find(a => a.role === role) || DEMO_ACCOUNTS[0];
    login(target.username, target.password);
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore
    }
    setUser(null);
    localStorage.removeItem('lpu_parking_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        switchRole,
        availableDemoAccounts: DEMO_ACCOUNTS
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

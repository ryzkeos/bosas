import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { User } from '../lib/types';

interface AuthValue {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  update_user: (user: User) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user] = useState<User | null>(null);
  const [ready, set_ready] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((result) => {
        if (active) set_user(result.user);
      })
      .catch(() => {
        if (active) set_user(null);
      })
      .finally(() => {
        if (active) set_ready(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password);
    set_user(result.user);
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const result = await api.signup(name, email, password);
    set_user(result.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      set_user(null);
    }
  }, []);

  const value = useMemo(() => ({ user, ready, login, signup, logout, update_user: set_user }), [user, ready, login, signup, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('use_auth needs an AuthProvider');
  return value;
}

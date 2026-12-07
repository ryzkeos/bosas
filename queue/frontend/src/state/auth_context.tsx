import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { auth_service } from '../services/data_services';
import { set_unauthorized_handler } from '../services/api_service';
import type { AuthUser } from '../types';

interface AuthApi {
  user: AuthUser | null;
  ready: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh_user: () => Promise<void>;
}

const AuthContext = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, set_user] = useState<AuthUser | null>(null);
  const [ready, set_ready] = useState(false);

  useEffect(() => {
    set_unauthorized_handler(() => set_user(null));
    auth_service
      .me()
      .then((result) => set_user(result.user))
      .catch(() => set_user(null))
      .finally(() => set_ready(true));
    return () => set_unauthorized_handler(null);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const result = await auth_service.login({ username, password });
    set_user(result.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await auth_service.logout();
    } finally {
      set_user(null);
    }
  }, []);

  const refresh_user = useCallback(async () => {
    const result = await auth_service.me();
    set_user(result.user);
  }, []);

  const api = useMemo(() => ({ user, ready, login, logout, refresh_user }), [user, ready, login, logout, refresh_user]);
  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthApi {
  const context = useContext(AuthContext);
  if (!context) throw new Error('use_auth needs AuthProvider');
  return context;
}

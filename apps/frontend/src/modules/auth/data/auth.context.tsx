'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { deleteCookie, getCookie, setCookie } from '@/shared/lib/cookie.util';

/** Sessão expira em 7 dias — mesma duração já configurada para o JWT no backend (`JwtModule`). */
const SESSION_DAYS = 7;
const TOKEN_COOKIE_KEY = 'poupig.token';
const USER_COOKIE_KEY = 'poupig.user';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
};

type AuthState = {
  user: AuthUser | null;
  token: string | null;
};

type AuthContextValue = AuthState & {
  isAuthenticated: boolean;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
};

/**
 * Lê a sessão (token + usuário) diretamente dos cookies. Usada como
 * inicializador SÍNCRONO do `useState` no `AuthProvider` — nunca deve ser
 * chamada dentro de um `useEffect`, senão o primeiro render aconteceria com
 * `user = null` e o `AuthGuard` redirecionaria incorretamente no reload.
 */
export function readAuthFromCookies(): AuthState {
  if (typeof document === 'undefined') {
    return { user: null, token: null };
  }

  const token = getCookie(TOKEN_COOKIE_KEY);
  const rawUser = getCookie(USER_COOKIE_KEY);

  if (!token || !rawUser) {
    return { user: null, token: null };
  }

  try {
    return { user: JSON.parse(rawUser) as AuthUser, token };
  } catch {
    return { user: null, token: null };
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(readAuthFromCookies);

  const login = useCallback((user: AuthUser, token: string) => {
    setCookie(TOKEN_COOKIE_KEY, token, SESSION_DAYS);
    setCookie(USER_COOKIE_KEY, JSON.stringify(user), SESSION_DAYS);
    setState({ user, token });
  }, []);

  const logout = useCallback(() => {
    deleteCookie(TOKEN_COOKIE_KEY);
    deleteCookie(USER_COOKIE_KEY);
    setState({ user: null, token: null });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: state.user,
      token: state.token,
      isAuthenticated: state.user !== null,
      login,
      logout,
    }),
    [state, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  }

  return context;
}

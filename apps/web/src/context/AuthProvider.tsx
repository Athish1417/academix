import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AuthContext } from './auth-context';
import { authService } from '@/modules/auth/auth.service';
import { tokenStore } from '@/services/token-store';
import type { AuthStatus, AuthContextValue } from '@/types/auth';
import type { User } from '@/types/api';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('idle');
  const hydratedRef = useRef(false);

  // Hydrate the session from a persisted access token on first mount.
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const token = tokenStore.getAccess();
    if (!token) {
      setStatus('unauthenticated');
      return;
    }
    setStatus('loading');
    authService
      .me()
      .then((me) => {
        setUser(me);
        setStatus('authenticated');
      })
      .catch(() => {
        tokenStore.clear();
        setUser(null);
        setStatus('unauthenticated');
      });
  }, []);

  // React to token clears triggered elsewhere (e.g. failed refresh in axios).
  useEffect(() => {
    return tokenStore.subscribe((tokens) => {
      if (!tokens) {
        setUser(null);
        setStatus('unauthenticated');
      }
    });
  }, []);

  const login = useCallback<AuthContextValue['login']>(
    async (email, password) => {
      setStatus('loading');
      try {
        const bundle = await authService.login({ email, password });
        tokenStore.set({
          accessToken: bundle.access_token,
          refreshToken: bundle.refresh_token,
        });
        setUser(bundle.user);
        setStatus('authenticated');
        return bundle.user;
      } catch (err) {
        setStatus('unauthenticated');
        throw err;
      }
    },
    [],
  );

  const logout = useCallback<AuthContextValue['logout']>(async () => {
    const refresh = tokenStore.getRefresh();
    await authService.logout(refresh);
    tokenStore.clear();
    setUser(null);
    setStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient]);

  const refreshMe = useCallback<AuthContextValue['refreshMe']>(async () => {
    const me = await authService.me();
    setUser(me);
    setStatus('authenticated');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated' && user !== null,
      login,
      logout,
      refreshMe,
    }),
    [user, status, login, logout, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

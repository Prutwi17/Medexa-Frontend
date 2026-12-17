import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi } from '@/features/auth/authApi';
import { getAccessToken, getCookieValue, registerAuthBridge, setAccessToken } from '@/lib/apiClient';
import { queryClient } from '@/lib/queryClient';
import type { AuthTokenResponse, AuthUser } from '@/types/auth';

const AUTH_SYNC_CHANNEL = 'medexa-auth-sync';
const AUTH_SYNC_STORAGE_KEY = 'medexa-auth-sync-event';
const AUTH_SIGNED_OUT_KEY = 'medexa-session-signed-out';

function markExplicitLogout(): void {
  try {
    window.localStorage.setItem(AUTH_SIGNED_OUT_KEY, String(Date.now()));
  } catch {
    // Ignore storage restrictions in private contexts
  }
}

function clearExplicitLogout(): void {
  try {
    window.localStorage.removeItem(AUTH_SIGNED_OUT_KEY);
  } catch {
    // Ignore
  }
}

function isExplicitlyLoggedOut(): boolean {
  try {
    return Boolean(window.localStorage.getItem(AUTH_SIGNED_OUT_KEY));
  } catch {
    return false;
  }
}

function broadcastLogoutEvent(): void {
  const payload = JSON.stringify({ type: 'LOGOUT', at: Date.now() });
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      channel.postMessage(payload);
      channel.close();
    }
  } catch {
    // Ignore unsupported BroadcastChannel contexts
  }
  try {
    window.localStorage.setItem(AUTH_SYNC_STORAGE_KEY, payload);
  } catch {
    // Ignore storage errors
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  setSession: (session: AuthTokenResponse) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setTokenState] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const setSession = useCallback((session: AuthTokenResponse) => {
    clearExplicitLogout();
    setAccessToken(session.accessToken);
    setTokenState(session.accessToken);
    setUser(session.user);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setTokenState(null);
    setUser(null);
    queryClient.clear();
  }, []);

  useEffect(() => {
    registerAuthBridge({
      onRefreshed: setSession,
      onExpired: clearSession,
    });
  }, [setSession, clearSession]);

  useEffect(() => {
    const handleLogoutMessage = (raw: unknown) => {
      if (typeof raw !== 'string') return;
      try {
        const parsed = JSON.parse(raw) as { type?: string };
        if (parsed.type === 'LOGOUT') {
          clearSession();
        }
      } catch {
        // Ignore malformed events
      }
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
        channel.onmessage = (event) => handleLogoutMessage(event.data);
      }
    } catch {
      channel = null;
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_SYNC_STORAGE_KEY && event.newValue) {
        handleLogoutMessage(event.newValue);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      try {
        channel?.close();
      } catch {
        // Ignore
      }
    };
  }, [clearSession]);

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      if (isExplicitlyLoggedOut()) {
        clearSession();
        if (active) {
          setIsInitializing(false);
        }
        return;
      }

      try {
        // Ensure CSRF cookie/token exists if a refresh cookie is already present from an earlier session
        if (!getCookieValue('XSRF-TOKEN')) {
          await authApi.initCsrf();
        }
        const session = await authApi.refresh();
        if (active && !isExplicitlyLoggedOut()) {
          setSession(session);
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, [setSession, clearSession]);

  const logout = useCallback(async () => {
    markExplicitLogout();
    const tokenSnapshot = getAccessToken();
    clearSession();
    broadcastLogoutEvent();

    try {
      if (!getCookieValue('XSRF-TOKEN')) {
        await authApi.initCsrf();
      }
      await authApi.logout();
    } catch {
      try {
        await authApi.initCsrf();
        await authApi.logout();
      } catch {
        if (tokenSnapshot) {
          try {
            await authApi.logoutAllWithToken(tokenSnapshot);
          } catch {
            // Backend unreachable; explicit logout marker keeps new tabs signed out
          }
        }
      }
    }
  }, [clearSession]);

  const logoutAll = useCallback(async () => {
    markExplicitLogout();
    const tokenSnapshot = getAccessToken();
    clearSession();
    broadcastLogoutEvent();

    try {
      if (tokenSnapshot) {
        await authApi.logoutAllWithToken(tokenSnapshot);
      } else {
        await authApi.logoutAll();
      }
    } catch {
      // Ignore network failure during logout cleanup
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: Boolean(user && accessToken),
        isInitializing,
        setSession,
        clearSession,
        logout,
        logoutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

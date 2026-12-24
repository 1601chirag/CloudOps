import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onSessionEnd } from '../services/apiClient.js';
import * as authService from '../services/authService.js';
import { clearToken, getToken, saveToken, TOKEN_KEY } from '../services/tokenStorage.js';

const AuthContext = createContext(null);

const initialSession = () => ({ status: getToken() ? 'loading' : 'signedOut', user: null });

export function AuthProvider({ children }) {
  const [session, setSession] = useState(initialSession);

  const logOut = useCallback(() => {
    clearToken();
    setSession((current) => ({ status: 'signedOut', user: null, lastUserId: current.user?.id }));
  }, []);

  useEffect(() => {
    onSessionEnd(logOut);
    const handleStorage = (event) => {
      if (event.key === TOKEN_KEY) setSession(initialSession());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [logOut]);

  useEffect(() => {
    if (session.status !== 'loading') return undefined;
    const controller = new AbortController();
    authService
      .getCurrentUser(controller.signal)
      .then((user) => setSession({ status: 'signedIn', user }))
      .catch((error) => {
        if (controller.signal.aborted || error.status === 401) return;
        setSession({ status: 'unreachable', user: null });
      });
    return () => controller.abort();
  }, [session.status]);

  const value = useMemo(() => {
    const startSession = ({ user, token }) => {
      saveToken(token);
      setSession({ status: 'signedIn', user });
    };
    return {
      ...session,
      logOut,
      logIn: async (credentials) => startSession(await authService.logIn(credentials)),
      register: async (details) => startSession(await authService.register(details)),
      retry: () => setSession(initialSession()),
    };
  }, [session, logOut]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export const useAuth = () => useContext(AuthContext);

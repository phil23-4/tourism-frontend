import { useEffect, useState } from 'react';
import {
  AUTH_EVENT,
  getSessionUser,
  getTokens,
  logout,
} from '../lib/auth';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const sync = () => {
      const { accessToken, refreshToken } = getTokens();
      setUser(getSessionUser());
      setAuthenticated(Boolean(accessToken || refreshToken));
    };

    sync();

    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener('storage', sync);

    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const signOut = async () => {
    await logout();
    setUser(null);
    setAuthenticated(false);
  };

  return { user, isAuthenticated: authenticated, signOut };
}

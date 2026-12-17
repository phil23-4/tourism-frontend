import { useEffect, useState } from 'react';
import { AUTH_EVENT, getSessionUser, logout } from '../lib/auth';

// Session state is derived from the non-sensitive `user` cookie that the BFF
// writes on sign-in. Access/refresh tokens are HttpOnly and never read here.
export function useAuth() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setUser(getSessionUser());
      setReady(true);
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
  };

  return { user, ready, isAuthenticated: Boolean(user), signOut };
}

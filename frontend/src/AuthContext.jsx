import { createContext, useContext, useState } from 'react';
import { api } from './lib/api';

const KEY = 'yorkstore_user';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
  });

  const setUser = u => {
    setUserState(u);
    if (u) localStorage.setItem(KEY, JSON.stringify(u)); else localStorage.removeItem(KEY);
  };

  // POST /api/auth/login returns the Customer (without password).
  const login = async (email, password) => {
    const u = await api('/api/auth/login', { method: 'POST', body: { email: email.trim(), password } });
    setUser(u);
    return u;
  };
  const logout = () => setUser(null);

  return <AuthContext.Provider value={{ user, setUser, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('axisToken');
    if (!token) return setLoading(false);
    api.get('/auth/me').then((res) => setUser(res.data.user)).catch(() => localStorage.removeItem('axisToken')).finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('axisToken', res.data.token);
    setUser(res.data.user);
  };

  const signup = async (name, email, password) => {
    const res = await api.post('/auth/signup', { name, email, password });
    localStorage.setItem('axisToken', res.data.token);
    setUser(res.data.user);
  };

  const logout = () => {
    localStorage.removeItem('axisToken');
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const res = await api.patch('/auth/profile', payload);
    setUser(res.data.user);
  };

  return <AuthContext.Provider value={{ user, loading, login, signup, logout, updateProfile }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

// Axios base config
axios.defaults.baseURL = import.meta.env.VITE_API_URL || '/api';

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [loading, setLoading] = useState(true);

  // Set auth token in headers
  const setToken = (token) => {
    if (token) {
      localStorage.setItem('mm_token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      localStorage.removeItem('mm_token');
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  // Restore session on mount
  useEffect(() => {
    const token = localStorage.getItem('mm_token');
    if (token) {
      setToken(token);
      axios.get('/auth/me')
        .then(res => setUser(res.data.user))
        .catch(() => setToken(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (username, password) => {
    const res = await axios.post('/auth/login', { username, password });
    setToken(res.data.token);
    setUser(res.data.user);
    toast.success(`Welcome back, ${res.data.user.name}!`);
    return res.data.user;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    toast('Logged out successfully.');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

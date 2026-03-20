import { useCallback, useEffect, useMemo, useState } from 'react';
import io from 'socket.io-client';

const API_BASE = 'http://localhost:5000';

function getToken() {
  return localStorage.getItem('token') || '';
}

export default function useAuth() {
  const [token, setToken] = useState(getToken());
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const socket = useMemo(() => {
    if (!token) return null;
    return io(API_BASE, {
      auth: { token },
    });
  }, [token]);

  useEffect(() => {
    return () => {
      socket?.disconnect();
    };
  }, [socket]);

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem('user', JSON.stringify(user));
    else localStorage.removeItem('user');
  }, [user]);

  const fetchMe = useCallback(async () => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to load profile');
    const data = await res.json();
    setUser(data.user);
  }, [token]);

  useEffect(() => {
    // If we have a token but no user cached, fetch it.
    if (token && !user) {
      fetchMe().catch(() => {
        setToken('');
        setUser(null);
      });
    }
  }, [token, user, fetchMe]);

  const login = useCallback(async (username, password) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Login failed');
    setToken(data.token);
    setUser(data.user);
  }, []);

  const register = useCallback(async (username, password, profileImage) => {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, profileImage: profileImage || '' }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Register failed');
    setToken(data.token);
    setUser(data.user);
  }, []);

  const logout = useCallback(() => {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    socket?.disconnect();
  }, [socket]);

  return {
    API_BASE,
    token,
    user,
    socket,
    login,
    register,
    logout,
    refetchMe: fetchMe,
  };
}


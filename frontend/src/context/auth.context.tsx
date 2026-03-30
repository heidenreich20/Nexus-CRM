import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../services/api'; // Import your existing Axios instance
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Standardize your storage keys to match your Axios interceptors
const TOKEN_KEY = 'crm_token';
const USER_KEY = 'crm_user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize state from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedUser = localStorage.getItem(USER_KEY);

    if (storedToken && storedUser) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Failed to parse stored user:", error);
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // 1. Use the Axios instance (api) which already uses port 4000
      // 2. Based on your authApi.login type: { success: boolean, data: { token, agent } }
      const response = await api.post('/auth/login', { email, password });
      
      // Axios interceptor returns res.data.data (or res.data depending on your tweak)
      // Assuming it returns the full response object here for safety:
      const { token: newToken, agent } = response.data.data;

      // Update State
      setToken(newToken);
      setUser(agent);

      // Persist to LocalStorage
      localStorage.setItem(TOKEN_KEY, newToken);
      localStorage.setItem(USER_KEY, JSON.stringify(agent));
      
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      // Extract the message from the backend error response
      const message = error.response?.data?.message || 'Login failed. Please check your credentials.';
      throw new Error(message);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    // Optional: redirecting is handled by ProtectedRoute, but you can force it:
    // window.location.href = '/login';
  };

  return (
  <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
    {!isLoading ? children : <div className="flex h-screen items-center justify-center">Loading Nexus CRM...</div>}
  </AuthContext.Provider>
);
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
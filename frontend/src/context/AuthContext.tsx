import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiGetMe, apiLogin, apiRegister, setAuthToken, removeAuthToken, getAuthToken } from '../services/api';

export type EnvironmentType = 'academic' | 'business' | 'it_operations' | 'network_protection';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  organizationId: string;
  organizationName: string;
  organizationType: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  activeEnv: EnvironmentType;
  setActiveEnv: (env: EnvironmentType) => void;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (userData: {
    fullName: string;
    email: string;
    password: string;
    roleName?: string;
    department?: string;
    rollNumber?: string;
    regNo?: string;
    semester?: number;
    course?: string;
  }) => Promise<void>;
  logout: () => void;
  realtimeAlert: any | null;
  clearRealtimeAlert: () => void;
  wsConnected: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeEnv, setActiveEnv] = useState<EnvironmentType>('academic');
  const [realtimeAlert, setRealtimeAlert] = useState<any | null>(null);
  const [wsConnected, setWsConnected] = useState(false);

  // Initialize session
  useEffect(() => {
    const initAuth = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          const res = await apiGetMe();
          setUser(res.user);
          // Set initial environment based on user role
          if (res.user.role === 'Examiner' || res.user.role === 'College Administrator' || res.user.role === 'College IT Administrator' || res.user.role === 'Student') {
            setActiveEnv('academic');
          } else if (res.user.role === 'Business Owner') {
            setActiveEnv('business');
          } else {
            setActiveEnv('it_operations');
          }
        } catch (e) {
          removeAuthToken();
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // WebSocket Connection for Real-Time Alert Distribution
  useEffect(() => {
    if (!user) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/alerts`;
    let ws: WebSocket;

    try {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'SECURITY_ALERT') {
            setRealtimeAlert(data);
          }
        } catch (e) {}
      };

      ws.onclose = () => {
        setWsConnected(false);
      };
    } catch (e) {}

    return () => {
      if (ws) ws.close();
    };
  }, [user]);

  const login = async (credentials: { email: string; password: string }) => {
    const res = await apiLogin(credentials);
    setAuthToken(res.token);
    setUser(res.user);

    if (res.user.role === 'Examiner' || res.user.role === 'College Administrator' || res.user.role === 'College IT Administrator' || res.user.role === 'Student') {
      setActiveEnv('academic');
    } else if (res.user.role === 'Business Owner') {
      setActiveEnv('business');
    } else {
      setActiveEnv('it_operations');
    }
  };

  const register = async (userData: {
    fullName: string;
    email: string;
    password: string;
    roleName?: string;
    department?: string;
    rollNumber?: string;
    regNo?: string;
    semester?: number;
    course?: string;
  }) => {
    const res = await apiRegister(userData);
    setAuthToken(res.token);
    setUser(res.user);

    if (res.user.role === 'Examiner' || res.user.role === 'College Administrator' || res.user.role === 'College IT Administrator' || res.user.role === 'Student') {
      setActiveEnv('academic');
    } else if (res.user.role === 'Business Owner') {
      setActiveEnv('business');
    } else {
      setActiveEnv('it_operations');
    }
  };

  const logout = () => {
    removeAuthToken();
    setUser(null);
  };

  const clearRealtimeAlert = () => {
    setRealtimeAlert(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        activeEnv,
        setActiveEnv,
        login,
        register,
        logout,
        realtimeAlert,
        clearRealtimeAlert,
        wsConnected,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};


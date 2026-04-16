import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { authApi, dataApi } from '../utils/api';

interface AuthUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  dob: string | null;
  gender: string | null;
  weight: number | null;
  onboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

interface OnboardingData {
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
  weight: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  register: (email: string, password: string, confirmPassword: string) => Promise<string | null>;
  completeOnboarding: (data: OnboardingData) => Promise<string | null>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ error?: string; message?: string }>;
  resetPassword: (token: string, password: string) => Promise<{ error?: string; message?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Check session on mount
  useEffect(() => {
    authApi.me().then(({ data }) => {
      if (data && (data as { user?: AuthUser }).user) {
        setUser((data as { user: AuthUser }).user);
      }
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    const { data, error } = await authApi.login(email, password);
    if (error) return error;
    if (data && (data as { user?: AuthUser }).user) {
      setUser((data as { user: AuthUser }).user);
      window.location.hash = '/';
    }
    return null;
  }, []);

  const register = useCallback(async (email: string, password: string, confirmPassword: string): Promise<string | null> => {
    const { data, error } = await authApi.register(email, password, confirmPassword);
    if (error) return error;
    if (data && (data as { user?: AuthUser }).user) {
      setUser((data as { user: AuthUser }).user);
      window.location.hash = '/';
    }
    return null;
  }, []);

  const completeOnboarding = useCallback(async (onboardingData: OnboardingData): Promise<string | null> => {
    const { data, error } = await dataApi.completeOnboarding(onboardingData);
    if (error) return error;
    if (data && (data as { user?: AuthUser }).user) {
      setUser((data as { user: AuthUser }).user);
    }
    return null;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    const { data, error } = await authApi.forgotPassword(email);
    if (error) return { error };
    return { message: (data as { message?: string })?.message || 'Reset link sent' };
  }, []);

  const resetPassword = useCallback(async (token: string, password: string) => {
    const { data, error } = await authApi.resetPassword(token, password);
    if (error) return { error };
    return { message: (data as { message?: string })?.message || 'Password reset successful' };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        completeOnboarding,
        logout,
        forgotPassword,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

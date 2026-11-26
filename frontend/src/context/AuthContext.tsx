import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, LoginRequest, RegisterRequest } from '../types/auth';
import { authApi } from '../api/authApi';
import { cartApi } from '../api/cartApi';
import { getOrCreateGuestCartId } from '../api/client';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (credentials: RegisterRequest) => Promise<string>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = async () => {
    try {
      // First probe admin access
      try {
        await authApi.checkAdminRole();
        const savedUser = localStorage.getItem('auth_user');
        const email = savedUser ? JSON.parse(savedUser).email : 'admin@ecommerce.com';
        const adminUser: User = { id: 'admin', email, role: 'ADMIN', emailVerified: true };
        setUser(adminUser);
        localStorage.setItem('auth_user', JSON.stringify(adminUser));
        return;
      } catch (adminErr: any) {
        if (adminErr.response?.status === 401) {
          throw adminErr; // Unauthenticated
        }
        // If 403, try regular user
      }

      await authApi.checkUserRole();
      const savedUser = localStorage.getItem('auth_user');
      const email = savedUser ? JSON.parse(savedUser).email : 'user@ecommerce.com';
      const normalUser: User = { id: 'user', email, role: 'USER', emailVerified: true };
      setUser(normalUser);
      localStorage.setItem('auth_user', JSON.stringify(normalUser));
    } catch {
      setUser(null);
      localStorage.removeItem('auth_user');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (credentials: LoginRequest) => {
    setIsLoading(true);
    try {
      await authApi.login(credentials);
      // Determine role after login
      let role: 'USER' | 'ADMIN' = 'USER';
      try {
        await authApi.checkAdminRole();
        role = 'ADMIN';
      } catch {
        // regular user
      }

      const loggedInUser: User = {
        id: credentials.email,
        email: credentials.email,
        role,
        emailVerified: true,
      };
      setUser(loggedInUser);
      localStorage.setItem('auth_user', JSON.stringify(loggedInUser));

      // Merge guest cart into user cart
      const guestCartId = getOrCreateGuestCartId();
      try {
        await cartApi.mergeGuestCart(guestCartId);
      } catch (err) {
        console.warn('Guest cart merge skipped or failed:', err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (credentials: RegisterRequest): Promise<string> => {
    const res = await authApi.register(credentials);
    return res.message;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.warn('Logout error ignored:', err);
    } finally {
      setUser(null);
      localStorage.removeItem('auth_user');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ADMIN',
        isLoading,
        login,
        register,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

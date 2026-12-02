
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  fetchCurrentUser,
  login as loginApi,
  logout as logoutApi,
  type LoginCredentials,
} from '../api/auth.api';

import {
  getAuthToken,
  registerUnauthorizedHandler,
  setAuthToken,
} from '../api/client';

import type { User } from '../types';
import { isAdminRole } from '../utils/formatters';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  signIn: (credentials: LoginCredentials) => Promise<User>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isUserInactive(account?: User | null): boolean {
  if (!account) return false;

  return (
    account.is_active === false ||
    account.status === 'inactive'
  );
}

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearSession();
    });

    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    if (!getAuthToken()) {
      clearSession();
      return;
    }

    setIsLoading(true);

    try {
      const currentUser = await fetchCurrentUser();

      if (isUserInactive(currentUser)) {
        clearSession();
        return;
      }

      setUser(currentUser);
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  const signIn = useCallback(
    async (credentials: LoginCredentials): Promise<User> => {
      setIsLoading(true);

      try {
        const { token, user: loggedInUser } = await loginApi(credentials);

        setAuthToken(token);

        // Fetch the authoritative user profile from Laravel.
        const resolvedUser = await fetchCurrentUser();

        if (isUserInactive(resolvedUser)) {
          await logoutApi().catch(() => undefined);
          clearSession();

          throw new Error(
            'Your account is currently inactive. Please contact an administrator.'
          );
        }

        setUser(resolvedUser);

        return resolvedUser;
      } catch (error) {
        clearSession();
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [clearSession]
  );

  const signOut = useCallback(async () => {
    setIsLoading(true);

    try {
      if (getAuthToken()) {
        await logoutApi().catch(() => undefined);
      }
    } finally {
      clearSession();
      setIsLoading(false);
    }
  }, [clearSession]);

  const value: AuthContextValue = {
    user,
    isAuthenticated: Boolean(user && getAuthToken()),
    isAdmin: isAdminRole(user?.role),
    isLoading,
    signIn,
    signOut,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }

  return context;
}

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import axios from "axios";
import type { UserProfile, UserRole } from "../interfaces/auth/UserProfile";
import {
  getAuthToken,
  getStoredUserProfile,
  getUserProfile,
  loginUser,
  logoutUser,
} from "../services/authService";

export interface AuthenticationContextType {
  isAuthenticated: boolean;
  user: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile | null>;
  logout: () => void;
  refreshProfile: () => Promise<UserProfile | null>;
}

const AuthenticationContext = createContext<AuthenticationContextType>({
  isAuthenticated: false,
  user: null,
  role: null,
  loading: false,
  login: async () => null,
  logout: () => {},
  refreshProfile: async () => null,
});

export const AuthenticationProvider = ({ children }: { children: ReactNode }) => {
  const initialToken = getAuthToken();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    Boolean(initialToken)
  );
  const [user, setUser] = useState<UserProfile | null>(() =>
    initialToken ? getStoredUserProfile() : null
  );
  const [loading, setLoading] = useState<boolean>(Boolean(initialToken));

  const logout = useCallback(() => {
    logoutUser();
    setIsAuthenticated(false);
    setUser(null);
    setLoading(false);
  }, []);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const token = getAuthToken();
    if (!token) {
      setIsAuthenticated(false);
      setUser(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const profile = await getUserProfile(token);
      setUser(profile);
      setIsAuthenticated(true);
      return profile;
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        logout();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  const login = useCallback(
    async (email: string, password: string): Promise<UserProfile | null> => {
      const token = await loginUser(email, password);
      setIsAuthenticated(true);
      setLoading(true);
      try {
        const profile = await getUserProfile(token);
        setUser(profile);
        return profile;
      } catch (err: unknown) {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          logout();
          throw err;
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [logout]
  );

  useEffect(() => {
    let cancelled = false;
    const token = getAuthToken();

    if (!token) {
      return;
    }

    getUserProfile(token)
      .then((profile) => {
        if (!cancelled) {
          setUser(profile);
          setIsAuthenticated(true);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled && axios.isAxiosError(err) && err.response?.status === 401) {
          logoutUser();
          setIsAuthenticated(false);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const role: UserRole | null = user?.role ?? null;

  return (
    <AuthenticationContext.Provider
      value={{
        isAuthenticated,
        user,
        role,
        loading,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthenticationContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthenticationContext);

export { AuthenticationContext };

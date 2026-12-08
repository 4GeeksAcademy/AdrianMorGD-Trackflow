"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  apiFetch,
  getStoredToken,
  removeToken,
  storeToken,
} from "./api-client";

/* ── Types ─────────────────────────────────────────────────── */

type UserProfile = {
  name: string;
  phone: string;
  address: string;
};

type AuthUser = {
  id: string;
  email: string;
  role: string;
  profile: UserProfile | null;
};

type AuthContextValue = {
  /** The authenticated user, or null while loading / not logged in. */
  user: AuthUser | null;
  /** True while we are checking localStorage for an existing session. */
  loading: boolean;
  /** Login: POST /api/auth/login, store token, fetch user info. */
  login: (email: string, password: string) => Promise<void>;
  /** Register: POST /api/users, then auto-login. */
  register: (fields: RegisterFields) => Promise<void>;
  /** Logout: clear token, redirect to /login. */
  logout: () => void;
  /** True when there is an active session. */
  isAuthenticated: boolean;
};

export type RegisterFields = {
  email: string;
  password: string;
  name?: string;
  phone?: string;
  address?: string;
};

/* ── Context ───────────────────────────────────────────────── */

const AuthContext = createContext<AuthContextValue | null>(null);

/* ── Provider ──────────────────────────────────────────────── */

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  /** Fetch the current user info using the stored token. */
  const fetchCurrentUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<AuthUser>("/api/auth/me");
      setUser(me);
    } catch {
      // Token invalid / expired — clean up
      removeToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // On mount, try to restore the session from localStorage
  useEffect(() => {
    void Promise.resolve().then(fetchCurrentUser);
  }, [fetchCurrentUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiFetch<{ access_token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      storeToken(data.access_token);
      await fetchCurrentUser();
    },
    [fetchCurrentUser],
  );

  const register = useCallback(
    async (fields: RegisterFields) => {
      // 1. Create the user
      await apiFetch("/api/users", {
        method: "POST",
        body: JSON.stringify({
          email: fields.email,
          password: fields.password,
          name: fields.name || undefined,
          phone: fields.phone || undefined,
          address: fields.address || undefined,
        }),
      });
      // 2. Auto-login with the same credentials
      await login(fields.email, fields.password);
    },
    [login],
  );

  const logout = useCallback(() => {
    removeToken();
    setUser(null);
    router.push("/login");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: user !== null,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/* ── Hook ──────────────────────────────────────────────────── */

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>.");
  }
  return ctx;
}
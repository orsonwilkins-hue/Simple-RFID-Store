"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type StorePermission = "view" | "submit" | "approve" | "purchase";

export interface SessionUser {
  sub: string;
  name: string;
  email: string;
  role: string | null;
  isAdmin: boolean;
  permissions: StorePermission[];
}

interface AuthState {
  user: SessionUser | null;
  loading: boolean;
  ssoEnabled: boolean;
  hasPermission: (p: StorePermission) => boolean;
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  ssoEnabled: false,
  hasPermission: () => false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setUser(d.user ?? null);
        setSsoEnabled(Boolean(d.ssoEnabled));
      })
      .catch(() => alive && setUser(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const hasPermission = (p: StorePermission) =>
    Boolean(user && (user.isAdmin || user.permissions.includes(p)));

  return (
    <AuthContext.Provider value={{ user, loading, ssoEnabled, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

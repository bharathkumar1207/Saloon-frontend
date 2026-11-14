import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as usersApi from "../../../apis/users-api";
import type { SafeUser } from "../../../apis/users-api";

type AuthContextValue = {
  user: SafeUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // No token to inspect client-side anymore — the httpOnly cookie, if
    // any, is sent automatically, so just ask the server who we are.
    usersApi
      .fetchMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const result = await usersApi.login(email, password);
    setUser(result.user);
  }

  function logout() {
    usersApi.logout().catch(() => {});
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

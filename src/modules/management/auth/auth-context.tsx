import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as usersApi from "../../../apis/users-api";
import type { SafeUser, TwoFactorChallenge } from "../../../apis/users-api";
import { SESSION_EXPIRED_EVENT } from "../../../apis/api-client";

// Written on sign-out so other open portal tabs sign out too.
const LOGOUT_BROADCAST_KEY = "v4u:logout";

// Signing in either finishes (user) or needs a two-step code first.
export type LoginStep = { kind: "signed-in"; user: SafeUser } | { kind: "code-required"; challenge: TwoFactorChallenge };

type AuthContextValue = {
  user: SafeUser | null;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<LoginStep>;
  verifyLoginCode: (challengeToken: string, code: string) => Promise<SafeUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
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

  useEffect(() => {
    function onSessionExpired() {
      setUser(null);
    }
    function onStorage(event: StorageEvent) {
      if (event.key === LOGOUT_BROADCAST_KEY) setUser(null);
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  async function login(identifier: string, password: string): Promise<LoginStep> {
    const result = await usersApi.login(identifier, password);
    if ("twoFactorRequired" in result) return { kind: "code-required", challenge: result };
    setUser(result.user);
    return { kind: "signed-in", user: result.user };
  }

  async function verifyLoginCode(challengeToken: string, code: string) {
    const result = await usersApi.verifyLoginCode(challengeToken, code);
    setUser(result.user);
    return result.user;
  }

  function logout() {
    usersApi.logout().catch(() => {});
    try {
      localStorage.setItem(LOGOUT_BROADCAST_KEY, String(Date.now()));
    } catch {
      // Other tabs will notice on their next request instead.
    }
    setUser(null);
  }

  async function refreshUser() {
    const freshUser = await usersApi.fetchMe();
    setUser(freshUser);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, verifyLoginCode, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

"use client";

import { useCallback } from "react";
import { useStored } from "./storage";

export const SUPPORT_EMAIL = "hicham.chentir14@gmail.com";
export const AUTH_STORAGE_KEY = "atelier:auth:v1";

export type AuthProvider = "email" | "phone" | "google" | "apple" | "microsoft" | "github" | "guest";

export interface UserSession {
  id: string;
  name: string;
  contact: string;
  provider: AuthProvider;
  verified: boolean;
  createdAt: number;
}

export function generateDemoOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function useAuth() {
  const [user, setUser] = useStored<UserSession | null>(AUTH_STORAGE_KEY, null);

  const signIn = useCallback(
    (session: Omit<UserSession, "id" | "createdAt">) => {
      const next: UserSession = {
        ...session,
        id: "usr_" + Date.now().toString(36),
        createdAt: Date.now(),
      };
      setUser(next);
      return next;
    },
    [setUser],
  );

  const signOut = useCallback(() => {
    setUser(null);
  }, [setUser]);

  return { user, signIn, signOut } as const;
}

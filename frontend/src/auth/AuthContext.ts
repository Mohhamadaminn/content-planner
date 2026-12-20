import { createContext } from "react";
import type { RegisterPayload, User } from "../api/client";

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  /** Tries to restore the session again after a connection error. */
  retry: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

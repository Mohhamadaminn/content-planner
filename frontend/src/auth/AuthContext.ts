import { createContext } from "react";
import type { api, RegisterPayload, User } from "../api/client";
import type { AvatarPreset, HomeView } from "../api/types";

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  completeOnboarding: (homeView: HomeView, avatar: AvatarPreset) => Promise<void>;
  updateProfile: (changes: Parameters<typeof api.updateProfile>[0]) => Promise<void>;
  logout: () => Promise<void>;
  /** Tries to restore the session again after a connection error. */
  retry: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

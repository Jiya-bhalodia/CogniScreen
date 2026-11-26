import { getCurrentUser, type AppUser } from "@/services/auth";

export interface AuthService {
  currentUser(): Promise<AppUser | null>;
  currentUserId(): Promise<string>;
}

/** Wraps the existing sign-in state; falls back to a device id when signed out. */
// TODO: connect backend
export const localAuthService: AuthService = {
  async currentUser() {
    return getCurrentUser().catch(() => null);
  },
  async currentUserId() {
    const u = await getCurrentUser().catch(() => null);
    return u?.id ?? "local-device";
  },
};

export const authService: AuthService = localAuthService;

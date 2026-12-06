import { getCurrentUser, type AppUser } from "@/services/auth";
import { getSupabase } from "@/lib/supabase";
export interface AuthService {
  currentUser(): Promise<AppUser | null>;
  currentUserId(): Promise<string | null>;
}
export const authService: AuthService = {
  currentUser: getCurrentUser,
  async currentUserId() {
    const { data, error } = await getSupabase().auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") throw error;
    return data.user?.id ?? null;
  },
};
export const localAuthService = authService;

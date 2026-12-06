import { useQuery } from "@tanstack/react-query";
import { getCurrentUser, type AppUser } from "@/services/auth";

/**
 * The signed-in person, read from the real session and profile.
 * "loading" until the session is checked (avoids flashing "Sign in").
 * Updates immediately on sign-in, sign-out and profile changes.
 */
export function useAuthUser(): AppUser | null | "loading" {
  const query = useQuery({ queryKey: ["auth-user"], queryFn: getCurrentUser, staleTime: 30_000 });
  return query.isPending ? "loading" : (query.data ?? null);
}

export function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

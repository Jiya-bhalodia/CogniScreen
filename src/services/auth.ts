import { getSupabase } from "@/lib/supabase";
export type AppRole = "older_adult" | "family_member" | "care_professional";
export type AccountType = "independent" | "with_family" | "professional_care";
export type AppUser = {
  id: string;
  name: string;
  email: string;
  onboarded: boolean;
  role: AppRole | null;
  accountType: AccountType | null;
  organization: string | null;
};
export const accountTypeLabels: Record<AccountType, string> = {
  independent: "Independent older adult",
  with_family: "Older adult with family",
  professional_care: "Older adult receiving professional care",
};
export const roleLabels: Record<AppRole, string> = {
  older_adult: "Older adult",
  family_member: "Family member",
  care_professional: "Care professional",
};
export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  role: AppRole;
  accountType?: AccountType | undefined;
  organization?: string | undefined;
};
async function mapped(authUser: any): Promise<AppUser | null> {
  if (!authUser) return null;
  const { data } = await getSupabase()
    .from("profiles")
    .select("name,role,account_type,organization,onboarded")
    .eq("id", authUser.id)
    .maybeSingle();
  const m = authUser.user_metadata ?? {};
  return {
    id: authUser.id,
    name: data?.name ?? m.name ?? authUser.email ?? "Friend",
    email: authUser.email ?? "",
    onboarded: data?.onboarded ?? false,
    role: (data?.role ?? m.role ?? null) as AppRole | null,
    accountType: (data?.account_type ?? m.account_type ?? null) as AccountType | null,
    organization: data?.organization ?? m.organization ?? null,
  };
}
export async function getCurrentUser() {
  const auth = getSupabase().auth;
  // getSession waits for Supabase's persisted-session initialization. Calling
  // getUser first can briefly report no user while the stored session hydrates.
  const { data: sessionData, error: sessionError } = await auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) return null;

  const { data, error } = await auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") throw error;
  return mapped(data.user);
}
type AuthEvent = "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED" | "PASSWORD_RECOVERY";
type AuthListener = (event: AuthEvent, user: AppUser | null) => void;
export function onAuthStateChange(listener: AuthListener) {
  const { data } = getSupabase().auth.onAuthStateChange((event, session) => {
    void mapped(session?.user).then((u) => {
      if (typeof window !== "undefined")
        window.dispatchEvent(
          new CustomEvent("cogniscreen-auth-change", { detail: { userId: u?.id ?? null } }),
        );
      listener(event as AuthEvent, u);
    });
  });
  return { unsubscribe: () => data.subscription.unsubscribe() };
}
export async function signIn(email: string, password: string) {
  const { error } = await getSupabase().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
}
export async function signUp(input: SignUpInput): Promise<"signed-in"> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      data: {
        name: input.name.trim(),
        role: input.role,
        account_type: input.accountType ?? null,
        organization: input.organization?.trim() || null,
      },
    },
  });
  if (error) throw error;
  if (!data.session)
    throw new Error(
      "Your account was created, but no session was returned. Check that email confirmation is disabled in Supabase.",
    );
  return "signed-in";
}
export async function signInWithProvider(_provider: "google" | "apple") {
  throw new Error("Social sign-in is unavailable.");
}
export async function signOut() {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw error;
}
export async function sendPasswordReset(email: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${origin}/reset-password`,
  });
  if (error) throw error;
}
export async function updatePassword(password: string) {
  if (password.length < 8) throw new Error("Your password must be at least 8 characters.");
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw error;
}
export async function chooseAccount(
  role: AppRole,
  accountType: AccountType | null,
  name: string,
  organization?: string,
) {
  const {
    data: { user },
  } = await getSupabase().auth.getUser();
  if (!user) throw new Error("Please sign in again.");
  const { error } = await getSupabase()
    .from("profiles")
    .update({
      role,
      account_type: accountType,
      name: name.trim() || user.email,
      organization: organization?.trim() || null,
    })
    .eq("id", user.id);
  if (error) throw error;
}
export async function markOnboarded(user: AppUser, name?: string): Promise<AppUser> {
  const { error } = await getSupabase()
    .from("profiles")
    .update({
      onboarded: true,
      onboarding: {},
      ...(name?.trim() ? { name: name.trim().slice(0, 100) } : {}),
    })
    .eq("id", user.id);
  if (error) throw error;
  return (await getCurrentUser())!;
}
export function safeNext(next: unknown): string | undefined {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//")
    ? next
    : undefined;
}

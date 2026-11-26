/**
 * Authentication backed by Lovable Cloud. Passwords are verified server-side;
 * the browser only holds the session the auth service issues.
 */
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import type { Database } from "@/integrations/supabase/types";
import { identifierToAuthEmail, isEmailLike } from "@/lib/password-rules";
import { signUpWithUsername } from "@/services/username-signup.functions";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type AccountType = Database["public"]["Enums"]["account_type"];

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

export async function getCurrentUser(): Promise<AppUser | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);
  const meta = user.user_metadata ?? {};
  const name = profile?.display_name || meta["display_name"] || meta["full_name"] || meta["name"] || user.email?.split("@")[0] || "Friend";
  return {
    id: user.id,
    name,
    email: user.email ?? "",
    onboarded: !!profile?.onboarded,
    role: (roles?.[0]?.role as AppRole | undefined) ?? null,
    accountType: profile?.account_type ?? null,
    organization: profile?.organization ?? null,
  };
}

function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match an account. Check them and try again.";
  if (m.includes("email not confirmed")) return "Please confirm your email first — check your inbox for the link we sent.";
  if (m.includes("already registered") || m.includes("already exists")) return "An account with this email already exists. Sign in instead.";
  if (m.includes("pwned") || m.includes("leaked") || m.includes("weak")) return "This password has appeared in a data breach or is too weak. Please choose another.";
  if (m.includes("rate limit")) return "Too many attempts. Please wait a minute and try again.";
  return message;
}

/** Accepts a username or an email address. */
export async function signIn(identifier: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: identifierToAuthEmail(identifier), password });
  if (error) {
    if (error.message.toLowerCase().includes("invalid login")) {
      throw new Error("That username or email and password don't match an account. If you signed up with Google or Apple, use that button instead.");
    }
    throw new Error(friendly(error.message));
  }
}

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  role: AppRole;
  accountType?: AccountType | undefined;
  organization?: string | undefined;
  next?: string | undefined;
};

/** Returns "confirm" when the user must click the email link before signing in. */
export async function signUp(input: SignUpInput): Promise<"confirm" | "signed-in"> {
  if (!isEmailLike(input.email)) {
    const r = await signUpWithUsername({ data: {
      username: input.email.trim().toLowerCase(), password: input.password, name: input.name.trim(),
      role: input.role, accountType: input.accountType, organization: input.organization?.trim() || undefined,
    } });
    if (!r.ok) throw new Error(r.error);
    await signIn(input.email, input.password);
    return "signed-in";
  }
  const redirect = `${window.location.origin}${input.next ?? "/onboarding"}`;
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: redirect,
      data: {
        display_name: input.name.trim(),
        role: input.role,
        account_type: input.role === "older_adult" ? input.accountType : undefined,
        organization: input.role === "care_professional" ? input.organization?.trim() : undefined,
      },
    },
  });
  if (error) throw new Error(friendly(error.message));
  // An existing email returns a user with no identities — don't create a duplicate.
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    throw new Error("An account with this email already exists. Sign in instead, or use “Forgot your password?”.");
  }
  return data.session ? "signed-in" : "confirm";
}

export async function signInWithProvider(provider: "google" | "apple") {
  const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/sign-in" });
  if (result.error) throw new Error(friendly(result.error.message ?? `Couldn't continue with ${provider}.`));
  return result.redirected ? "redirected" : "signed-in";
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw new Error(friendly(error.message));
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(friendly(error.message));
}

export async function chooseAccount(role: AppRole, accountType: AccountType | null, name: string, organization?: string) {
  const { error } = await supabase.rpc("choose_account", {
    _role: role,
    _account_type: accountType as AccountType,
    _display_name: name.trim(),
    _organization: organization?.trim() ?? "",
  });
  if (error) throw new Error(error.message);
}

export async function markOnboarded(user: AppUser, name?: string): Promise<AppUser> {
  const patch: { onboarded: boolean; display_name?: string; updated_at: string } = { onboarded: true, updated_at: new Date().toISOString() };
  if (name?.trim()) patch.display_name = name.trim().slice(0, 100);
  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) throw new Error(error.message);
  return { ...user, onboarded: true, name: patch.display_name ?? user.name };
}

/** Only same-origin relative paths are allowed as post-auth destinations. */
export function safeNext(next: unknown): string | undefined {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
}

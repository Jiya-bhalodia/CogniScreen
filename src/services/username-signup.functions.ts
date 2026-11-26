import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { USERNAME_EMAIL_DOMAIN, USERNAME_RE, passwordMeetsRules } from "@/lib/password-rules";

const input = z.object({
  username: z.string().trim().toLowerCase().regex(USERNAME_RE),
  password: z.string().min(10).max(72),
  name: z.string().trim().min(1).max(100),
  role: z.enum(["older_adult", "family_member", "care_professional"]),
  accountType: z.enum(["independent", "with_family", "professional_care"]).optional(),
  organization: z.string().trim().max(150).optional(),
});

/**
 * Username-only accounts have no inbox to confirm, so they're created here,
 * already confirmed, on a private non-deliverable address. Email sign-ups
 * keep the normal confirmation email.
 */
export const signUpWithUsername = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data }) => {
    if (!passwordMeetsRules(data.password)) return { ok: false as const, error: "Your password doesn't meet every requirement yet." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: available } = await supabaseAdmin.rpc("username_available", { _username: data.username });
    if (!available) return { ok: false as const, error: "That username is taken. Please choose another, or sign in." };
    const { error } = await supabaseAdmin.auth.admin.createUser({
      email: `${data.username}@${USERNAME_EMAIL_DOMAIN}`,
      password: data.password,
      email_confirm: true,
      user_metadata: {
        username: data.username,
        display_name: data.name,
        role: data.role,
        account_type: data.role === "older_adult" ? data.accountType : undefined,
        organization: data.role === "care_professional" ? data.organization : undefined,
      },
    });
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("already")) return { ok: false as const, error: "That username is taken. Please choose another, or sign in." };
      if (m.includes("pwned") || m.includes("weak")) return { ok: false as const, error: "This password has appeared in a data breach or is too weak. Please choose another." };
      return { ok: false as const, error: "We couldn't create your account just now. Please try again." };
    }
    return { ok: true as const };
  });

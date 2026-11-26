import { AUTH_PHOTO } from "@/components/auth/auth-photo";
import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/auth-layout";
import { FormAlert, fieldCls } from "@/components/auth/auth-fields";
import { validateEmail } from "@/lib/password-rules";
import { sendPasswordReset } from "@/services/auth";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [{ property: "og:image", content: AUTH_PHOTO }, { name: "twitter:image", content: AUTH_PHOTO }, 
      { title: "Forgot password — Cogniscreen" },
      { name: "description", content: "Reset your Cogniscreen password." },
      { property: "og:title", content: "Forgot password — Cogniscreen" },
      { property: "og:description", content: "Reset your Cogniscreen password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const em = validateEmail(email);
    setError(em);
    setFormError(null);
    if (em) return;
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
        <div className="auth-stagger">
          <h1 className="text-3xl md:text-[2.1rem]">Reset your password</h1>
          {sent ? (
            <>
              <p className="mt-2 text-lg text-muted-foreground">
                If an account exists for <strong>{email.trim()}</strong>, a link to choose a new password is on its way. Check your spam folder if it doesn't arrive in a few minutes.
              </p>
              <Button asChild size="lg" className="auth-submit mt-6 w-full"><Link to="/sign-in">Back to sign in</Link></Button>
            </>
          ) : (
            <>
              <p className="mt-2 text-lg text-muted-foreground">Enter your email and we'll send a link to choose a new password.</p>
              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                <FormAlert message={formError} />
                <div className="auth-group space-y-1.5">
                  <Label htmlFor="email" className="text-base">Email</Label>
                  <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "email-error" : undefined} className={`${fieldCls} auth-field`} />
                  {error && <p id="email-error" role="alert" className="auth-alert-in text-base text-destructive">{error}</p>}
                </div>
                <Button type="submit" size="lg" className="auth-submit w-full" disabled={busy}>
                  {busy && <Loader2 className="animate-spin" aria-hidden />} {busy ? "Sending…" : "Send reset link"}
                </Button>
              </form>
              <div className="mt-4">
                <Button asChild variant="outline" className="auth-secondary"><Link to="/sign-in">Back to sign in</Link></Button>
              </div>
            </>
          )}
        </div>
    </AuthLayout>
  );
}

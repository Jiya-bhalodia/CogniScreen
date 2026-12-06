import { AUTH_PHOTO } from "@/components/auth/auth-photo";
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/auth-layout";
import { WithFamily } from "@/components/illustrations";
import { FormAlert, PasswordInput, fieldCls } from "@/components/auth/auth-fields";
import { validateEmail } from "@/lib/password-rules";
import { getCurrentUser, safeNext, signIn, type AppUser } from "@/services/auth";
import { useAuthUser } from "@/hooks/use-auth-user";
import { CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/sign-in")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    const n = safeNext(s["next"]);
    return n ? { next: n } : {};
  },
  head: () => ({
    meta: [
      { property: "og:image", content: AUTH_PHOTO },
      { name: "twitter:image", content: AUTH_PHOTO },
      { title: "Sign in — Cogniscreen" },
      {
        name: "description",
        content: "Sign in to Cogniscreen — care notes, routines and summaries in one calm place.",
      },
      { property: "og:title", content: "Sign in — Cogniscreen" },
      {
        property: "og:description",
        content: "Care notes, routines and summaries in one calm place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignInPage,
});

const NEXT_KEY = "cogniscreen-auth-next";

function SignInPage() {
  const navigate = useNavigate();
  const currentUser = useAuthUser();
  const { next } = Route.useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const route = (u: AppUser) => {
    let dest = next;
    try {
      dest = dest ?? safeNext(sessionStorage.getItem(NEXT_KEY));
      sessionStorage.removeItem(NEXT_KEY);
    } catch {
      /* ignore */
    }
    if (dest) navigate({ to: dest, replace: true });
    else navigate({ to: u.role && u.onboarded ? "/dashboard" : "/onboarding", replace: true });
  };

  // Already signed in → continue.
  useEffect(() => {
    if (next)
      try {
        sessionStorage.setItem(NEXT_KEY, next);
      } catch {
        /* ignore */
      }
    if (currentUser && currentUser !== "loading") route(currentUser);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, next]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const next: typeof errors = {};
    const em = validateEmail(email);
    if (em) next.email = em;
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (next.email || next.password) return;

    setBusy(true);
    try {
      await signIn(email, password);
      const u = await getCurrentUser();
      setDone(true);
      toast.success(u ? `Welcome back, ${u.name.split(" ")[0]}` : "Welcome back");
      if (u) route(u);
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout illustration={<WithFamily className="size-full" />}>
      <div className="auth-stagger">
        <div>
          <h1>Welcome back</h1>
          <p className="auth-subtext text-muted-foreground">
            Sign in with your email address and password.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3.5" noValidate>
          <FormAlert message={formError} />
          <div className="auth-group space-y-1.5">
            <Label htmlFor="email" className="text-base">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              maxLength={255}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={`${fieldCls} auth-field`}
            />
            {errors.email && (
              <p id="email-error" role="alert" className="auth-alert-in text-base text-destructive">
                {errors.email}
              </p>
            )}
          </div>
          <div className="auth-group space-y-1.5">
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <Label htmlFor="password" className="text-base">
                Password
              </Label>
              <Link to="/forgot-password" className="auth-link">
                Forgot your password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              value={password}
              maxLength={72}
              className="auth-field"
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            {errors.password && (
              <p
                id="password-error"
                role="alert"
                className="auth-alert-in text-base text-destructive"
              >
                {errors.password}
              </p>
            )}
          </div>
          <Button type="submit" size="lg" className="auth-submit w-full" disabled={busy || done}>
            {done ? (
              <CheckCircle2 className="animate-pop" aria-hidden />
            ) : (
              busy && <Loader2 className="animate-spin" aria-hidden />
            )}{" "}
            {done ? "Signed in" : busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <div className="mt-4">
          <Button asChild variant="outline" className="auth-secondary">
            <Link to="/create-account" search={next ? { next } : {}}>
              New here? Create an account
            </Link>
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
}

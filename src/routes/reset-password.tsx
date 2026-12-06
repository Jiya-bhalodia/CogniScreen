import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { GlowBackdrop, Logo } from "@/components/brand/glow-backdrop";
import { FormAlert, PasswordChecklist, PasswordInput } from "@/components/auth/auth-fields";
import { passwordMeetsRules } from "@/lib/password-rules";
import { getCurrentUser, onAuthStateChange, updatePassword } from "@/services/auth";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Cogniscreen" },
      { name: "description", content: "Set a new password for your Cogniscreen account." },
      { property: "og:title", content: "Choose a new password — Cogniscreen" },
      { property: "og:description", content: "Set a new password for your Cogniscreen account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "ok" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getCurrentUser().then((user) => setReady(user ? "ok" : "invalid"));
    const subscription = onAuthStateChange((event, user) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "PASSWORD_RECOVERY")
        setReady(user ? "ok" : "invalid");
      if (event === "SIGNED_OUT") setReady("invalid");
    });
    return () => subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!passwordMeetsRules(password))
      return setError("Your new password doesn't meet every requirement yet.");
    if (password !== confirm) return setError("Passwords don't match.");
    setBusy(true);
    try {
      await updatePassword(password);
      toast.success("Password updated");
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="relative overflow-hidden">
      <GlowBackdrop intensity="subtle" />
      <div className="container-page relative flex items-center justify-center py-14 md:py-24">
        <div className="w-full max-w-lg animate-rise rounded-4xl border border-border bg-surface p-8 shadow-lift md:p-12">
          <Logo className="text-base" />
          <h1 className="mt-7 text-3xl md:text-4xl">Choose a new password</h1>
          {ready === "checking" && (
            <p className="mt-6 flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Checking your reset link…
            </p>
          )}
          {ready === "invalid" && (
            <>
              <p className="mt-3 text-muted-foreground">
                Password reset will be available soon. Sign in to continue using your account.
              </p>
              <Button asChild size="lg" className="mt-8 w-full">
                <Link to="/sign-in">Back to sign in</Link>
              </Button>
            </>
          )}
          {ready === "ok" && (
            <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
              <FormAlert message={error} />
              <div className="space-y-2">
                <Label htmlFor="pw" className="text-base">
                  New password
                </Label>
                <PasswordInput
                  id="pw"
                  autoComplete="new-password"
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-describedby="pw-rules"
                />
                <PasswordChecklist id="pw-rules" password={password} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pw2" className="text-base">
                  Confirm new password
                </Label>
                <PasswordInput
                  id="pw2"
                  autoComplete="new-password"
                  maxLength={72}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
                {confirm && (
                  <p
                    className={
                      confirm === password
                        ? "text-sm text-primary"
                        : "text-sm text-muted-foreground"
                    }
                  >
                    {confirm === password ? "Passwords match" : "Passwords don't match yet"}
                  </p>
                )}
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" aria-hidden />}{" "}
                {busy ? "Saving…" : "Save new password"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

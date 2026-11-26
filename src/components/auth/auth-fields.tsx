import { useState, type ComponentProps } from "react";
import { AlertCircle, Check, Eye, EyeOff, Loader2, Mail, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { passwordRules, passwordStrength } from "@/lib/password-rules";
import { signInWithProvider } from "@/services/auth";
import { cn } from "@/lib/utils";

export const fieldCls = "h-13 rounded-2xl border-input bg-surface-raised px-4 text-base shadow-sm transition-all duration-200 hover:border-primary/35 focus-visible:border-primary/60 focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:shadow-soft motion-safe:focus-visible:-translate-y-px";

export function PasswordInput({ className, ...props }: ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className={cn(fieldCls, "pr-12", className)} />
      <Button
        variant="ghost"
        size="icon"
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="auth-eye absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {show ? <EyeOff key="off" className="size-5" aria-hidden /> : <Eye key="on" className="size-5" aria-hidden />}
      </Button>
    </div>
  );
}

const barTone = ["bg-destructive", "bg-destructive", "bg-chart-4", "bg-primary", "bg-primary"];

export function PasswordChecklist({ password, id }: { password: string; id?: string }) {
  const strength = passwordStrength(password);
  return (
    <div id={id} className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4" aria-live="polite">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Password strength</span>
        <span className="font-medium">{password ? strength.label : "—"}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1.5 rounded-full transition-colors", password && strength.score >= i ? barTone[strength.score] : "bg-border")} />
        ))}
      </div>
      <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
        {passwordRules.map((r) => {
          const ok = r.test(password);
          return (
            <li key={r.id} className={cn("flex items-center gap-2", ok ? "text-foreground" : "text-muted-foreground")}>
              {ok ? <Check className="size-4 text-primary" aria-hidden /> : <X className="size-4" aria-hidden />}
              <span>{r.label}<span className="sr-only">{ok ? " — met" : " — not yet met"}</span></span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="auth-alert-in flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{message}</span>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M22.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h5.9a5.05 5.05 0 0 1-2.2 3.3v2.75h3.55c2.08-1.92 3.25-4.74 3.25-8.08Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.75c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.15-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.85 14.12a6.6 6.6 0 0 1 0-4.24V7.04H2.18a11 11 0 0 0 0 9.92l3.67-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.04l3.67 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden>
      <path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.77-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-3-.79a4.43 4.43 0 0 0-3.74 2.27c-1.6 2.77-.41 6.86 1.15 9.1.76 1.1 1.67 2.33 2.86 2.29 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.22a9.8 9.8 0 0 0 1.25-2.57 3.98 3.98 0 0 1-2.4-3.63ZM14.1 5.86A3.97 3.97 0 0 0 15.04 3a4.04 4.04 0 0 0-2.62 1.36 3.78 3.78 0 0 0-.96 2.76c1 .08 2.02-.51 2.64-1.26Z" />
    </svg>
  );
}

/** Real OAuth via Lovable Cloud. Accounts with the same verified email are linked, not duplicated. */
export function SocialButtons({ onEmail, emailLabel = "Continue with Email", onSignedIn }: { onEmail?: () => void; emailLabel?: string; onSignedIn?: () => void }) {
  const [busy, setBusy] = useState<"google" | "apple" | null>(null);
  const go = async (p: "google" | "apple") => {
    setBusy(p);
    try {
      const r = await signInWithProvider(p);
      if (r === "signed-in") onSignedIn?.();
    } catch (e) {
      toast.error(`Couldn't continue with ${p === "google" ? "Google" : "Apple"}`, { description: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <Button type="button" variant="outline" size="lg" aria-label="Continue with Google" className="auth-social w-full gap-3" disabled={!!busy} onClick={() => go("google")}>
        {busy === "google" ? <Loader2 className="animate-spin" aria-hidden /> : <GoogleMark />} <span className="auth-social-label">Continue with <span>Google</span></span>
      </Button>
      <Button type="button" variant="outline" size="lg" aria-label="Continue with Apple" className="auth-social w-full gap-3" disabled={!!busy} onClick={() => go("apple")}>
        {busy === "apple" ? <Loader2 className="animate-spin" aria-hidden /> : <AppleMark />} <span className="auth-social-label">Continue with <span>Apple</span></span>
      </Button>
      {onEmail && (
        <Button type="button" variant="outline" size="lg" className="w-full gap-3" disabled={!!busy} onClick={onEmail}>
          <Mail className="size-5" aria-hidden /> {emailLabel}
        </Button>
      )}
    </div>
  );
}

export function OrDivider({ label = "or use your email" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
      <span className="h-px flex-1 bg-border" /> {label} <span className="h-px flex-1 bg-border" />
    </div>
  );
}

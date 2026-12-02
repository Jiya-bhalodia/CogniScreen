import { useState, type ComponentProps } from "react";
import { AlertCircle, Check, Eye, EyeOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { passwordRules, passwordStrength } from "@/lib/password-rules";
import { cn } from "@/lib/utils";

export const fieldCls =
  "h-13 rounded-2xl border-input bg-surface-raised px-4 text-base shadow-sm transition-all duration-200 hover:border-primary/35 focus-visible:border-primary/60 focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:shadow-soft motion-safe:focus-visible:-translate-y-px";

export function PasswordInput({ className, ...props }: ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        type={show ? "text" : "password"}
        className={cn(fieldCls, "pr-12", className)}
      />
      <Button
        variant="ghost"
        size="icon"
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="auth-eye absolute right-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {show ? (
          <EyeOff key="off" className="size-5" aria-hidden />
        ) : (
          <Eye key="on" className="size-5" aria-hidden />
        )}
      </Button>
    </div>
  );
}

const barTone = ["bg-destructive", "bg-destructive", "bg-chart-4", "bg-primary", "bg-primary"];

export function PasswordChecklist({ password, id }: { password: string; id?: string }) {
  const strength = passwordStrength(password);
  return (
    <div
      id={id}
      className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4"
      aria-live="polite"
    >
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Password strength</span>
        <span className="font-medium">{password ? strength.label : "—"}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              password && strength.score >= i ? barTone[strength.score] : "bg-border",
            )}
          />
        ))}
      </div>
      <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
        {passwordRules.map((r) => {
          const ok = r.test(password);
          return (
            <li
              key={r.id}
              className={cn(
                "flex items-center gap-2",
                ok ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {ok ? (
                <Check className="size-4 text-primary" aria-hidden />
              ) : (
                <X className="size-4" aria-hidden />
              )}
              <span>
                {r.label}
                <span className="sr-only">{ok ? " — met" : " — not yet met"}</span>
              </span>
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
    <div
      role="alert"
      className="auth-alert-in flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{message}</span>
    </div>
  );
}

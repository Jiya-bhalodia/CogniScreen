import { AUTH_PHOTO } from "@/components/auth/auth-photo";
import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/auth-layout";
import { FormAlert, OrDivider, PasswordChecklist, PasswordInput, SocialButtons, fieldCls } from "@/components/auth/auth-fields";
import { AccountTypePicker, CHOICE_KEY, choices, toRole, type AccountChoice } from "@/components/auth/account-type-picker";
import { isEmailLike, passwordMeetsRules, validateIdentifier } from "@/lib/password-rules";
import { safeNext, signUp } from "@/services/auth";

export const Route = createFileRoute("/create-account")({
  validateSearch: (s: Record<string, unknown>): { next?: string } => { const n = safeNext(s["next"]); return n ? { next: n } : {}; },
  head: () => ({
    meta: [{ property: "og:image", content: AUTH_PHOTO }, { name: "twitter:image", content: AUTH_PHOTO }, 
      { title: "Create account — Cogniscreen" },
      { name: "description", content: "Create a Cogniscreen account as an older adult, family member or care professional." },
      { property: "og:title", content: "Create account — Cogniscreen" },
      { property: "og:description", content: "Keep care notes, routines and summaries together." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CreateAccountPage,
});



type Errors = Partial<Record<"name" | "email" | "password" | "confirm" | "organization", string>>;

function CreateAccountPage() {
  const { next } = Route.useSearch();
  const [step, setStep] = useState<"type" | "method" | "sent">("type");
  const [choice, setChoice] = useState<AccountChoice | null>(null);
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const chosen = choices.find((c) => c.id === choice);

  const pick = (c: AccountChoice) => {
    setChoice(c);
    try { sessionStorage.setItem(CHOICE_KEY, c); } catch { /* ignore */ }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!choice) return;
    setFormError(null);
    const n: Errors = {};
    if (!name.trim()) n.name = "Enter your name or a nickname.";
    else if (name.trim().length > 100) n.name = "Name must be under 100 characters.";
    const em = validateIdentifier(email);
    if (em) n.email = em;
    if (!passwordMeetsRules(password)) n.password = "Your password doesn't meet every requirement yet.";
    if (!confirm) n.confirm = "Re-enter your password.";
    else if (confirm !== password) n.confirm = "Passwords don't match.";
    if (choice === "care_professional" && organization.trim().length > 150) n.organization = "Organisation must be under 150 characters.";
    setErrors(n);
    if (Object.keys(n).length) return;

    setBusy(true);
    try {
      const { role, accountType } = toRole(choice);
      const r = await signUp({ name, email, password, role, accountType: accountType ?? undefined, organization, next });
      if (r === "signed-in") window.location.assign(next ?? "/onboarding");
      else setStep("sent");
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const err = (k: keyof Errors) => (errors[k] ? `${k}-error` : undefined);

  return (
    <AuthLayout>
        <div>

          {step === "type" && (
            <div className="auth-stagger">
              <h1 className="text-3xl md:text-[2.1rem]">Create your account</h1>
              <p className="mt-3 text-muted-foreground">First, which describes you best? Every older-adult account has the same Cogniscreen features — this only shapes setup and who can connect.</p>
              <div className="mt-4"><AccountTypePicker value={choice} onChange={pick} /></div>
              <Button size="lg" className="auth-submit mt-4 w-full" disabled={!choice} onClick={() => setStep("method")}>Continue</Button>
            </div>
          )}

          {step === "method" && chosen && (
            <div className="auth-stagger">
              <h1 className="text-3xl md:text-[2.1rem]">How would you like to sign up?</h1>
              <p className="mt-3 text-muted-foreground">Account type: <strong className="text-foreground">{chosen.title}</strong>. <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={() => setStep("type")}>Change</button></p>
              <div className="mt-4"><SocialButtons /></div>
              <p className="mt-4 text-sm text-muted-foreground">If you already have an account with the same email, Google or Apple will sign you into it rather than creating a second one.</p>
              <div className="my-4"><OrDivider label="or use a username or email" /></div>
              <form onSubmit={submit} className="space-y-3.5" noValidate>
                <FormAlert message={formError} />
                <div className="auth-group space-y-1.5">
                  <Label htmlFor="name" className="text-base">Your name</Label>
                  <Input id="name" autoComplete="name" placeholder="e.g. Maya" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} aria-describedby={err("name")} className={`${fieldCls} auth-field`} />
                  {errors.name && <p id="name-error" role="alert" className="auth-alert-in text-base text-destructive">{errors.name}</p>}
                </div>
                {choice === "care_professional" && (
                  <div className="auth-group space-y-1.5">
                    <Label htmlFor="org" className="text-base">Organisation <span className="text-sm font-normal text-muted-foreground">(optional)</span></Label>
                    <Input id="org" autoComplete="organization" maxLength={150} value={organization} onChange={(e) => setOrganization(e.target.value)} aria-invalid={!!errors.organization} aria-describedby={err("organization")} className={`${fieldCls} auth-field`} />
                    {errors.organization && <p id="organization-error" role="alert" className="auth-alert-in text-base text-destructive">{errors.organization}</p>}
                  </div>
                )}
                <div className="auth-group space-y-1.5">
                  <Label htmlFor="email" className="text-base">Username or email</Label>
                  <Input id="email" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" placeholder="e.g. maya62 or you@example.com" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby={err("email")} className={`${fieldCls} auth-field`} />
                  {errors.email ? <p id="email-error" role="alert" className="auth-alert-in text-base text-destructive">{errors.email}</p>
                    : <p className="text-sm text-muted-foreground">{email.trim() && !isEmailLike(email) ? "Using a username: password reset by email won't be available, so keep your password safe." : "A username is 3–30 letters, numbers, dots or underscores."}</p>}
                </div>
                <div className="auth-group space-y-1.5">
                  <Label htmlFor="password" className="text-base">Password</Label>
                  <PasswordInput className="auth-field" id="password" autoComplete="new-password" maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} aria-describedby={`pw-rules ${err("password") ?? ""}`} />
                  {errors.password && <p id="password-error" role="alert" className="auth-alert-in text-base text-destructive">{errors.password}</p>}
                  <PasswordChecklist id="pw-rules" password={password} />
                </div>
                <div className="auth-group space-y-1.5">
                  <Label htmlFor="confirm" className="text-base">Confirm password</Label>
                  <PasswordInput className="auth-field" id="confirm" autoComplete="new-password" maxLength={72} value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={!!errors.confirm} aria-describedby={err("confirm")} />
                  {confirm && !errors.confirm && (
                    <p className={confirm === password ? "text-sm text-primary" : "text-sm text-muted-foreground"}>{confirm === password ? "Passwords match" : "Passwords don't match yet"}</p>
                  )}
                  {errors.confirm && <p id="confirm-error" role="alert" className="auth-alert-in text-base text-destructive">{errors.confirm}</p>}
                </div>
                <Button type="submit" size="lg" className="auth-submit w-full" disabled={busy}>
                  {busy && <Loader2 className="animate-spin" aria-hidden />} {busy ? "Creating your account…" : "Create account"}
                </Button>
              </form>
            </div>
          )}

          {step === "sent" && (
            <div className="mt-7 animate-page-in">
              <span className="grid size-12 animate-pop place-items-center rounded-2xl bg-seaglass text-primary"><MailCheck className="size-6" aria-hidden /></span>
              <h1 className="mt-5 text-3xl md:text-4xl">Check your email</h1>
              <p className="mt-3 text-muted-foreground">We sent a confirmation link to <strong className="text-foreground">{email.trim()}</strong>. Open it to activate your account, then you'll continue setting up.</p>
              <p className="mt-3 text-sm text-muted-foreground">Can't find it? Check your spam folder.</p>
              <Button asChild size="lg" variant="outline" className="mt-8 w-full"><Link to="/sign-in" search={next ? { next } : {}}>Go to sign in</Link></Button>
            </div>
          )}

          {step !== "sent" && (
            <div className="mt-4">
              <Button asChild variant="outline" className="auth-secondary"><Link to="/sign-in" search={next ? { next } : {}}>Already have an account? Sign in</Link></Button>
            </div>
          )}
        </div>
    </AuthLayout>
  );
}

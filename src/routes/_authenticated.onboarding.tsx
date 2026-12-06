import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Check,
  Loader2,
  NotebookPen,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GlowBackdrop, Logo } from "@/components/brand/glow-backdrop";
import { chooseAccount, getCurrentUser, markOnboarded, type AppUser } from "@/services/auth";
import {
  AccountTypePicker,
  CHOICE_KEY,
  toRole,
  type AccountChoice,
} from "@/components/auth/account-type-picker";
import { updateProfile } from "@/services/care";
import { getSupabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Getting started — Cogniscreen" },
      { name: "description", content: "A short, gentle setup for your Cogniscreen care space." },
      { property: "og:title", content: "Getting started — Cogniscreen" },
      {
        property: "og:description",
        content: "A short, gentle setup for your Cogniscreen care space.",
      },
    ],
  }),
  component: OnboardingPage,
});

const TOTAL_STEPS = 5;

type Draft = {
  step: number;
  goals: string[];
  name: string;
  relationship: string;
  dateOfBirth: string;
  notes: string;
  consent: boolean;
};

const emptyDraft: Draft = {
  step: 1,
  goals: [],
  name: "",
  relationship: "",
  dateOfBirth: "",
  notes: "",
  consent: false,
};

const goals = [
  { icon: Users, label: "Organize care for a family member" },
  { icon: NotebookPen, label: "Record cognitive-health observations" },
  { icon: BookOpen, label: "Explore educational resources" },
  { icon: CalendarCheck, label: "Prepare for healthcare appointments" },
] as const;

function OnboardingPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AppUser | null>(null);
  const [choice, setChoice] = useState<AccountChoice | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [draftLoadError, setDraftLoadError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const u = await getCurrentUser();
      if (!u) {
        navigate({ to: "/sign-in", search: { next: "/onboarding" }, replace: true });
        return;
      }
      setUser(u);
      try {
        const c = sessionStorage.getItem(CHOICE_KEY) as AccountChoice | null;
        if (c) setChoice(c);
      } catch {
        /* ignore */
      }
      try {
        const { data, error } = await getSupabase()
          .from("profiles")
          .select("onboarding")
          .eq("id", u.id)
          .maybeSingle();
        if (error) throw error;
        const saved = data?.onboarding?.draft;
        if (saved && typeof saved === "object") setDraft({ ...emptyDraft, ...saved });
      } catch {
        setDraftLoadError("Your setup draft could not be loaded. Check your connection and retry.");
      }
      setReady(true);
    })();
  }, [navigate]);

  // Save-and-resume in this account profile.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const sb = getSupabase();
          const { data, error } = await sb
            .from("profiles")
            .select("onboarding")
            .eq("id", user?.id)
            .single();
          if (error) throw error;
          const { error: saveError } = await sb
            .from("profiles")
            .update({ onboarding: { ...(data.onboarding ?? {}), draft } })
            .eq("id", user?.id);
          if (saveError) throw saveError;
        } catch {
          toast.error("Your setup draft could not be saved. Check your connection and retry.");
        }
      })();
    }, 500);
    return () => window.clearTimeout(timer);
  }, [draft, ready, user?.id]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const last = draft.step >= TOTAL_STEPS;

  const finish = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateProfile({
        ...(draft.name.trim() ? { name: draft.name.trim() } : {}),
        ...(draft.relationship.trim() ? { relationship: draft.relationship.trim() } : {}),
        ...(draft.dateOfBirth ? { dateOfBirth: draft.dateOfBirth } : {}),
        ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
      });
      await markOnboarded(user);
    } catch (e) {
      setSaving(false);
      toast.error("Couldn't finish setup", { description: (e as Error).message });
      return;
    }

    setSaving(false);
    toast.success("You're all set", {
      description:
        user.role === "older_adult"
          ? "You can add trusted contacts or invite family and carers any time in Settings."
          : "You'll see the people who connect with you in Settings.",
    });
    navigate({ to: "/dashboard" });
  };

  const toggleGoal = (label: string) =>
    set({
      goals: draft.goals.includes(label)
        ? draft.goals.filter((g) => g !== label)
        : [...draft.goals, label],
    });

  if (ready && draftLoadError) {
    return (
      <div
        className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-6"
        role="alert"
      >
        <p>{draftLoadError}</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }
  if (!ready || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
      </div>
    );
  }

  const saveChoice = async () => {
    if (!choice) return;
    setChoosing(true);
    try {
      const { role, accountType } = toRole(choice);
      await chooseAccount(role, accountType, user.name);
      try {
        sessionStorage.removeItem(CHOICE_KEY);
      } catch {
        /* ignore */
      }
      setUser({ ...user, role, accountType });
    } catch (e) {
      toast.error("Couldn't save your account type", { description: (e as Error).message });
    } finally {
      setChoosing(false);
    }
  };

  if (!user.role) {
    return (
      <section className="relative min-h-[calc(100vh-4.5rem)] overflow-hidden">
        <GlowBackdrop intensity="subtle" />
        <div className="container-page relative py-10 md:py-14">
          <Logo className="text-base" />
          <div className="mx-auto mt-10 w-full max-w-xl">
            <h1 className="text-4xl md:text-5xl">Which describes you best?</h1>
            <p className="mt-4 text-lg text-muted-foreground">
              This shapes setup and who can connect with you. You can manage connections later in
              Settings.
            </p>
            <div className="mt-8">
              <AccountTypePicker value={choice} onChange={setChoice} />
            </div>
            <Button size="lg" className="mt-8" disabled={!choice || choosing} onClick={saveChoice}>
              {choosing && <Loader2 className="animate-spin" aria-hidden />} Continue <ArrowRight />
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative min-h-[calc(100vh-4.5rem)] overflow-hidden">
      <GlowBackdrop intensity="subtle" />
      <div className="container-page relative flex flex-col py-10 md:py-14">
        <div className="flex items-center justify-between">
          <Logo className="text-base" />
          <p className="text-sm text-muted-foreground">
            Step {draft.step} of {TOTAL_STEPS}
          </p>
        </div>
        <div
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={draft.step}
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${(draft.step / TOTAL_STEPS) * 100}%` }}
          />
        </div>

        <div className="mx-auto mt-10 w-full max-w-xl">
          {/* Step 1 — Welcome */}
          {draft.step === 1 && (
            <div>
              <h1 className="text-4xl md:text-5xl">Welcome to Cogniscreen.</h1>
              <p className="mt-4 text-lg text-muted-foreground">
                A calm place to follow cognitive health together — observations, care coordination
                and plain-language guidance. Setting up takes about two minutes, and every step can
                be skipped or finished later.
              </p>
              <ul className="mt-8 space-y-3 text-muted-foreground">
                <li className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />{" "}
                  Cogniscreen supports — never replaces — professional care.
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden /> Nothing here
                  is a diagnosis or a medical test.
                </li>
              </ul>
              <Button size="lg" className="mt-10" onClick={() => set({ step: 2 })}>
                Let's begin <ArrowRight />
              </Button>
            </div>
          )}

          {/* Step 2 — What brings you here */}
          {draft.step === 2 && (
            <div>
              <h1 className="text-3xl md:text-4xl">What would you like to do?</h1>
              <p className="mt-3 text-muted-foreground">
                Choose anything that fits — this shapes the highlights you'll see first. You can
                change it any time.
              </p>
              <div className="mt-8 grid gap-3">
                {goals.map(({ icon: Icon, label }) => {
                  const active = draft.goals.includes(label);
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleGoal(label)}
                      className={cn(
                        "flex items-center gap-4 rounded-2xl border p-5 text-left transition-colors",
                        active
                          ? "border-primary bg-seaglass/50"
                          : "border-border bg-surface hover:border-primary/50",
                      )}
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-seaglass text-primary">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="font-medium">{label}</span>
                      <span
                        className={cn(
                          "ml-auto grid size-6 place-items-center rounded-full border",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input",
                        )}
                      >
                        {active && <Check className="size-4" aria-hidden />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <StepNav
                onBack={() => set({ step: 1 })}
                onNext={() => set({ step: 3 })}
                nextLabel="Continue"
              />
            </div>
          )}

          {/* Step 3 — Care-recipient profile */}
          {draft.step === 3 && (
            <div>
              <h1 className="text-3xl md:text-4xl">Who are you caring for?</h1>
              <p className="mt-3 text-muted-foreground">
                Only a name is needed to start. Everything else can wait — and nothing here is a
                diagnosis.
              </p>
              <div className="mt-8 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ob-name" className="text-base">
                    What do you call them?
                  </Label>
                  <Input
                    id="ob-name"
                    value={draft.name}
                    onChange={(e) => set({ name: e.target.value })}
                    placeholder="e.g. Mum"
                    maxLength={60}
                    className="h-12 rounded-xl bg-surface-raised text-base"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="ob-rel" className="text-base">
                      Your relationship{" "}
                      <span className="text-sm font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="ob-rel"
                      value={draft.relationship}
                      onChange={(e) => set({ relationship: e.target.value })}
                      placeholder="e.g. Mother"
                      maxLength={60}
                      className="h-11 rounded-xl bg-surface-raised"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ob-dob" className="text-base">
                      Date of birth{" "}
                      <span className="text-sm font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="ob-dob"
                      type="date"
                      value={draft.dateOfBirth}
                      onChange={(e) => set({ dateOfBirth: e.target.value })}
                      className="h-11 rounded-xl bg-surface-raised"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ob-notes" className="text-base">
                    Anything helpful to remember{" "}
                    <span className="text-sm font-normal text-muted-foreground">(optional)</span>
                  </Label>
                  <Textarea
                    id="ob-notes"
                    value={draft.notes}
                    onChange={(e) => set({ notes: e.target.value })}
                    rows={3}
                    maxLength={400}
                    className="rounded-xl bg-surface-raised"
                    placeholder="Favourite routines, what brings comfort, who helps out…"
                  />
                </div>
              </div>
              <StepNav
                onBack={() => set({ step: 2 })}
                onNext={() => set({ step: 4 })}
                nextLabel="Continue"
                skip={{
                  label: "Add these details later",
                  onClick: () => {
                    set({ name: "", relationship: "", dateOfBirth: "", notes: "" });
                    setDraft((d) => ({ ...d, step: 4 }));
                  },
                }}
              />
            </div>
          )}

          {/* Step 4 — Consent & privacy */}
          {draft.step === 4 && (
            <div>
              <h1 className="text-3xl md:text-4xl">Privacy and consent, before anything else.</h1>
              <div className="mt-5 space-y-4 text-muted-foreground">
                <p>
                  Cogniscreen keeps what your family writes private. In the real app, nothing is
                  shared beyond the people you invite — and family members can be invited later, one
                  by one, from the Family &amp; care team page.
                </p>
                <p>
                  The person you care for is always treated with dignity: entries describe moments,
                  not conditions, and anything recorded stays clearly user-provided.
                </p>
                <p>
                  Cogniscreen is a support tool. It doesn't diagnose, screen, or replace
                  professional care.
                </p>
              </div>
              <label className="mt-8 flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface p-5">
                <input
                  type="checkbox"
                  checked={draft.consent}
                  onChange={(e) => set({ consent: e.target.checked })}
                  className="mt-1 size-5 accent-[var(--primary)]"
                />
                <span className="text-[0.95rem]">
                  I understand Cogniscreen doesn't diagnose or replace professional care, and that I
                  control who sees our information.
                </span>
              </label>
              <StepNav
                onBack={() => set({ step: 3 })}
                onNext={() => set({ step: 5 })}
                nextLabel="Continue"
                disabled={!draft.consent}
              />
            </div>
          )}

          {/* Step 5 — Confirmation */}
          {draft.step === 5 && (
            <div>
              <h1 className="text-3xl md:text-4xl">You're ready, {user.name}.</h1>
              <p className="mt-3 text-muted-foreground">
                Here's what we've set up so far — you can change any of it later.
              </p>
              <dl className="mt-8 space-y-3 rounded-3xl border border-border bg-surface p-6 text-[0.95rem]">
                <div className="flex gap-4">
                  <dt className="w-28 shrink-0 text-muted-foreground">Your focus</dt>
                  <dd>
                    {draft.goals.length
                      ? draft.goals.join(", ")
                      : "Getting started — you skipped this for now."}
                  </dd>
                </div>
                <div className="flex gap-4">
                  <dt className="w-28 shrink-0 text-muted-foreground">Caring for</dt>
                  <dd>
                    {draft.name.trim() ||
                      "Not added yet — you can create a profile from the dashboard."}
                  </dd>
                </div>
                {draft.relationship.trim() && (
                  <div className="flex gap-4">
                    <dt className="w-28 shrink-0 text-muted-foreground">Relationship</dt>
                    <dd>{draft.relationship.trim()}</dd>
                  </div>
                )}
                <div className="flex gap-4">
                  <dt className="w-28 shrink-0 text-muted-foreground">Privacy</dt>
                  <dd>
                    {draft.consent
                      ? "Understood — nothing is shared without you."
                      : "Not confirmed yet."}
                  </dd>
                </div>
              </dl>
              <div className="mt-10 flex flex-wrap gap-3">
                <Button size="lg" onClick={finish} disabled={saving}>
                  {saving && <Loader2 className="animate-spin" aria-hidden />} Go to the dashboard{" "}
                  <ArrowRight />
                </Button>
                <Button size="lg" variant="ghost" onClick={finish} disabled={saving}>
                  Skip the tour next time
                </Button>
              </div>
            </div>
          )}

          <div className="mt-8">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">Cancel and return to the website</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function StepNav({
  onBack,
  onNext,
  nextLabel,
  skip,
  disabled,
}: {
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
  skip?: { label: string; onClick: () => void };
  disabled?: boolean;
}) {
  return (
    <div className="mt-10 flex flex-wrap items-center gap-3">
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeft /> Back
      </Button>
      <Button size="lg" onClick={onNext} disabled={disabled}>
        {nextLabel} <ArrowRight />
      </Button>
      {skip && (
        <Button variant="ghost" size="sm" onClick={skip.onClick} className="text-muted-foreground">
          {skip.label}
        </Button>
      )}
    </div>
  );
}

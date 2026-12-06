import { useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Download, ExternalLink, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/common/page-header";
import { SurfaceCard } from "@/components/common/states";
import {
  clearSessionData,
  deleteAllMyData,
  exportCareData,
  profileQuery,
  teamQuery,
  updateProfile,
} from "@/services/care";
import {
  accountTypeLabels,
  getCurrentUser,
  roleLabels,
  signOut as authSignOut,
} from "@/services/auth";
import { ConnectionsPanel, TrustedContactsPanel } from "@/components/app/connections-panel";
import { useTheme } from "@/lib/theme";
import { languages, useA11yPrefs, useNotificationPrefs, type TextSize } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Cogniscreen" },
      {
        name: "description",
        content:
          "Account, appearance, accessibility, notifications, privacy and care profile settings.",
      },
      { property: "og:title", content: "Settings — Cogniscreen" },
      { property: "og:description", content: "Manage your Cogniscreen preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileQuery),
      context.queryClient.ensureQueryData(teamQuery),
    ]),
  component: SettingsPage,
});

const sections = [
  ["account", "Account"],
  ["connections", "Connections"],
  ["appearance", "Appearance"],
  ["accessibility", "Accessibility"],
  ["language", "Language"],
  ["notifications", "Notifications"],
  ["care-profile", "Care profile"],
  ["family", "Family permissions"],
  ["privacy", "Privacy & data"],
  ["help", "Help & support"],
] as const;

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <SurfaceCard className="scroll-mt-24">
      <section id={id} aria-labelledby={`${id}-h`}>
        <h2 id={`${id}-h`} className="text-xl">
          {title}
        </h2>
        {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
        <div className="mt-5">{children}</div>
      </section>
    </SurfaceCard>
  );
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <Label htmlFor={id} className="text-base font-normal">
          {label}
        </Label>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function SettingsPage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: team } = useSuspenseQuery(teamQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [a11y, setA11y] = useA11yPrefs();
  const [notify, setNotify] = useNotificationPrefs();
  const { data: user } = useQuery({ queryKey: ["current-user"], queryFn: getCurrentUser });
  const [name, setName] = useState(profile.name);
  const [relationship, setRelationship] = useState(profile.relationship);
  const [notes, setNotes] = useState(profile.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [consent, setConsent] = useState({ shareWithFamily: true, includeInSummaries: true });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("A name or nickname is needed.");
      return;
    }
    setError(null);
    const next = await updateProfile({
      name: name.trim(),
      relationship: relationship.trim(),
      notes: notes.trim() || undefined,
    });
    qc.setQueryData(["care-profile"], next);
    toast.success("Profile saved", { description: "Saved to your account." });
  };

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await authSignOut();
    navigate({ to: "/sign-in", replace: true });
  };

  const exportData = async () => {
    const data = await exportCareData();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `cogniscreen-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export downloaded", {
      description: "Your account data export is ready.",
    });
  };

  const clearAndLeave = async () => {
    try {
      await deleteAllMyData();
      await qc.cancelQueries();
      qc.clear();
      await authSignOut();
      navigate({ to: "/", replace: true });
      toast.success("Your data was deleted", { description: "Your account remains active." });
    } catch (error) {
      toast.error("Could not delete all your data", { description: (error as Error).message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings"
        description="Small adjustments to make Cogniscreen fit your family."
      />

      <nav aria-label="Settings sections" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 rounded-full border border-border px-3.5 py-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            {label}
          </a>
        ))}
      </nav>

      <Section id="account" title="Account">
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Name</dt>
            <dd className="mt-0.5 font-medium">{user?.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="mt-0.5 font-medium">{user?.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Account type</dt>
            <dd className="mt-0.5 font-medium">
              {user?.role === "older_adult" && user.accountType
                ? accountTypeLabels[user.accountType]
                : user?.role
                  ? roleLabels[user.role]
                  : "—"}
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/forgot-password">Change password</Link>
          </Button>
          <Button variant="outline" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </Section>

      <Section
        id="connections"
        title="Connections & sharing"
        description="Who is connected to your account and what they can see."
      >
        {user ? <ConnectionsPanel user={user} /> : null}
      </Section>

      {user?.role === "older_adult" && (
        <Section id="trusted-contacts" title="Trusted contacts">
          <TrustedContactsPanel user={user} />
        </Section>
      )}

      <Section
        id="appearance"
        title="Appearance"
        description="Your choice is remembered on this device."
      >
        <RadioGroup
          value={theme}
          onValueChange={(v) => setTheme(v as "light" | "dark")}
          className="grid gap-3 sm:grid-cols-2"
          aria-label="Theme"
        >
          {(
            [
              ["light", "Light", "Soft white and lavender", Sun],
              ["dark", "Dark", "Midnight plum, softer glow", Moon],
            ] as const
          ).map(([v, l, d, Icon]) => (
            <Label
              key={v}
              htmlFor={`theme-${v}`}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-2xl border p-4 font-normal",
                theme === v ? "border-primary bg-primary-soft/50" : "border-border",
              )}
            >
              <RadioGroupItem id={`theme-${v}`} value={v} />
              <Icon className="size-5 text-primary" aria-hidden />
              <span>
                <span className="block font-medium">{l}</span>
                <span className="text-sm text-muted-foreground">{d}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>
      </Section>

      <Section
        id="accessibility"
        title="Accessibility"
        description="Applied across the whole site straight away."
      >
        <fieldset>
          <legend className="text-sm font-medium">Text size</legend>
          <RadioGroup
            value={a11y.textSize}
            onValueChange={(v) => setA11y({ textSize: v as TextSize })}
            className="mt-3 flex flex-wrap gap-3"
          >
            {(
              [
                ["default", "Standard"],
                ["large", "Large"],
                ["larger", "Larger"],
              ] as const
            ).map(([v, l]) => (
              <Label
                key={v}
                htmlFor={`ts-${v}`}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 font-normal",
                  a11y.textSize === v ? "border-primary bg-primary-soft/50" : "border-border",
                )}
              >
                <RadioGroupItem id={`ts-${v}`} value={v} /> {l}
              </Label>
            ))}
          </RadioGroup>
        </fieldset>
        <div className="mt-4 divide-y divide-border">
          <ToggleRow
            id="rm"
            label="Reduce motion"
            hint="Turns off the opening animation and gentle movement."
            checked={a11y.reduceMotion}
            onChange={(v) => setA11y({ reduceMotion: v })}
          />
          <ToggleRow
            id="ul"
            label="Always underline links"
            checked={a11y.underlineLinks}
            onChange={(v) => setA11y({ underlineLinks: v })}
          />
        </div>
      </Section>

      <Section
        id="language"
        title="Language"
        description="Additional languages appear only once a complete translation is ready."
      >
        <RadioGroup value="en" className="grid gap-2" aria-label="Interface language">
          {languages.map((l) => (
            <Label
              key={l.code}
              htmlFor={`lang-${l.code}`}
              className={cn(
                "flex items-center gap-3 rounded-xl border border-border px-4 py-3 font-normal",
                !l.available && "opacity-60",
              )}
            >
              <RadioGroupItem id={`lang-${l.code}`} value={l.code} disabled={!l.available} />
              <span lang={l.code}>{l.label}</span>
              {!l.available && (
                <span className="ml-auto text-xs text-muted-foreground">
                  Translation not available yet
                </span>
              )}
            </Label>
          ))}
        </RadioGroup>
      </Section>

      <Section
        id="notifications"
        title="Notifications"
        description="Preferences are saved to your account. Reminders and emails are not sent."
      >
        <div className="divide-y divide-border">
          <ToggleRow
            id="n-tasks"
            label="Task reminders"
            checked={notify.taskReminders}
            onChange={(v) => setNotify({ taskReminders: v })}
          />
          <ToggleRow
            id="n-appt"
            label="Appointment reminders"
            checked={notify.appointmentReminders}
            onChange={(v) => setNotify({ appointmentReminders: v })}
          />
          <ToggleRow
            id="n-week"
            label="Weekly overview"
            checked={notify.weeklySummary}
            onChange={(v) => setNotify({ weeklySummary: v })}
          />
        </div>
      </Section>

      <Section
        id="care-profile"
        title="Care profile"
        description="Only what's helpful — a nickname is enough."
      >
        <form onSubmit={save} className="grid gap-4 md:max-w-lg" noValidate>
          <div className="space-y-2">
            <Label htmlFor="p-name">Name or nickname</Label>
            <Input
              id="p-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={error ? "p-name-err" : undefined}
              className="h-11 rounded-xl"
            />
          </div>
          {error && (
            <p id="p-name-err" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor="p-rel">
              Relationship to you <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="p-rel"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-notes">
              Things that help <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="p-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="rounded-xl"
            />
          </div>
          <div>
            <Button type="submit">Save profile</Button>
          </div>
        </form>
      </Section>

      <Section
        id="family"
        title="Family permissions"
        description="Who can see and add to the shared care record."
      >
        <ul className="divide-y divide-border">
          {team.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <span>
                <span className="font-medium">{m.name}</span>{" "}
                <span className="text-muted-foreground">· {m.relation}</span>
              </span>
              <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
                {m.permission}
              </span>
            </li>
          ))}
        </ul>
        <Button variant="outline" className="mt-4" asChild>
          <Link to="/family">Manage family & care team</Link>
        </Button>
      </Section>

      <Section
        id="privacy"
        title="Privacy & data"
        description="Your account data is stored in Supabase with per-user access rules."
      >
        <div className="divide-y divide-border">
          <ToggleRow
            id="c-share"
            label="Share observations with family members"
            hint="Private handover notes always stay private."
            checked={consent.shareWithFamily}
            onChange={(v) => setConsent((c) => ({ ...c, shareWithFamily: v }))}
          />
          <ToggleRow
            id="c-sum"
            label="Allow observations in weekly summaries"
            checked={consent.includeInSummaries}
            onChange={(v) => setConsent((c) => ({ ...c, includeInSummaries: v }))}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Consent choices are shown for the design and reset when the page reloads; they aren't
          enforced yet.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="outline" onClick={exportData}>
            <Download aria-hidden /> Export my data
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="text-destructive">
                Delete all my data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete all my data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes your results, care records, contacts and invitations from
                  your account. Your sign-in account remains active.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={clearAndLeave}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete all data
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <Link
          to="/privacy"
          className="mt-4 inline-block text-sm text-primary underline-offset-4 hover:underline"
        >
          Read how Cogniscreen approaches privacy
        </Link>
      </Section>

      <Section id="help" title="Help & support">
        <ul className="space-y-2 text-sm">
          <li>
            <Link to="/safety" className="text-primary underline-offset-4 hover:underline">
              Urgent safety information
            </Link>
          </li>
          <li>
            <Link to="/resources" className="text-primary underline-offset-4 hover:underline">
              Resource library
            </Link>
          </li>
          <li>
            <Link to="/accessibility" className="text-primary underline-offset-4 hover:underline">
              Accessibility statement
            </Link>
          </li>
          <li>
            <Link to="/contact" className="text-primary underline-offset-4 hover:underline">
              Contact the team
            </Link>
          </li>
          <li>
            <a
              href="https://ardsi.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
            >
              Alzheimer's & Related Disorders Society of India{" "}
              <ExternalLink className="size-3.5" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </Section>
    </div>
  );
}

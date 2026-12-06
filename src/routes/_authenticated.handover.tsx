import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Copy, Eye, Lock, Pencil, Printer, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/page-header";
import { SurfaceCard } from "@/components/common/states";
import {
  addHandover,
  appointmentQuery,
  currentAuthor,
  handoversQuery,
  tasksQuery,
} from "@/services/care";
import { dueLabel } from "@/lib/care-logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/handover")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Family handover — Cogniscreen" },
      {
        name: "description",
        content:
          "A clear handover for the next caregiver: what changed, what to know, what's pending.",
      },
      { property: "og:title", content: "Family handover — Cogniscreen" },
      { property: "og:description", content: "Hand over care calmly between shifts and family." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(appointmentQuery),
      context.queryClient.ensureQueryData(handoversQuery),
    ]),
  component: HandoverPage,
});

type Form = {
  changed: string;
  nextKnow: string;
  helped: string;
  interpretation: string;
  visibility: "shared" | "private";
};
const empty: Form = {
  changed: "",
  nextKnow: "",
  helped: "",
  interpretation: "",
  visibility: "shared",
};

function HandoverPage() {
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: appointment } = useSuspenseQuery(appointmentQuery);
  const qc = useQueryClient();
  const [f, setF] = useState<Form>(empty);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = tasks.filter((t) => !t.done);
  const author = currentAuthor();

  const save = useMutation({
    mutationFn: () =>
      addHandover({
        changed: f.changed.trim(),
        nextKnow: f.nextKnow.trim(),
        helped: f.helped.trim() || undefined,
        interpretation: f.interpretation.trim() || undefined,
        visibility: f.visibility,
      }),
    onSuccess: (n) => {
      qc.setQueryData(["handovers"], n);
      setF(empty);
      setPreview(false);
      toast.success("Handover saved", {
        description:
          f.visibility === "shared"
            ? "Visible to the care team in the app. Nothing was sent by email or message."
            : "Saved privately — only you can see it.",
      });
    },
  });

  const toPreview = () => {
    if (!f.changed.trim() && !f.nextKnow.trim()) {
      setError("Fill in at least “what changed” or “what to know”.");
      return;
    }
    setError(null);
    setPreview(true);
  };

  const plainText = () =>
    [
      `Handover from ${author} — ${new Date().toLocaleString()}`,
      "",
      "OBSERVED",
      `What changed: ${f.changed || "—"}`,
      `Next caregiver should know: ${f.nextKnow || "—"}`,
      f.helped && `What helped today: ${f.helped}`,
      f.interpretation && `\nMY INTERPRETATION\n${f.interpretation}`,
      "",
      "PENDING TASKS",
      ...(pending.length
        ? pending.map((t) => `• ${t.title} — ${t.owner}, ${dueLabel(t.dueDate)}`)
        : ["• None"]),
      appointment &&
        `\nNEXT APPOINTMENT\n${new Date(appointment.when).toLocaleString()} — ${appointment.withWhom}`,
    ]
      .filter(Boolean)
      .join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plainText());
      toast.success("Copied", { description: "Paste it wherever your family talks." });
    } catch {
      toast.error("Couldn't copy", { description: "Your browser blocked clipboard access." });
    }
  };

  return (
    <>
      <PageHeader
        title="Family handover"
        description="A few lines so whoever's next starts with the same picture."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/family">
                <Users /> Care team
              </Link>
            </Button>
          </>
        }
      />

      {!preview ? (
        <SurfaceCard className="mt-8">
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              toPreview();
            }}
          >
            <Field
              id="changed"
              label="What changed since the last update?"
              hint="Stick to what you saw or heard."
              value={f.changed}
              onChange={(v) => setF({ ...f, changed: v })}
            />
            <Field
              id="next"
              label="What should the next caregiver know?"
              value={f.nextKnow}
              onChange={(v) => setF({ ...f, nextKnow: v })}
            />
            <Field
              id="helped"
              label="What helped today?"
              optional
              value={f.helped}
              onChange={(v) => setF({ ...f, helped: v })}
            />
            <Field
              id="interp"
              label="Your thoughts or interpretation"
              optional
              hint="Kept separate from the observed facts in the summary."
              value={f.interpretation}
              onChange={(v) => setF({ ...f, interpretation: v })}
            />

            <fieldset>
              <legend className="text-base font-medium">Who can see this?</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ["shared", Users, "Care team", "Everyone on the team can read it in the app."],
                    ["private", Lock, "Only me", "A private note — never shown to others."],
                  ] as const
                ).map(([v, Icon, l, d]) => (
                  <label
                    key={v}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-2xl border p-4 transition-colors",
                      f.visibility === v
                        ? "border-primary bg-primary-soft/50"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <input
                      type="radio"
                      name="vis"
                      className="sr-only"
                      checked={f.visibility === v}
                      onChange={() => setF({ ...f, visibility: v })}
                    />
                    <Icon className="mt-0.5 size-5 text-primary" aria-hidden />
                    <span>
                      <span className="font-medium">{l}</span>
                      <span className="block text-sm text-muted-foreground">{d}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" size="lg">
              <Eye /> Preview handover
            </Button>
          </form>
        </SurfaceCard>
      ) : (
        <article
          className="mt-8 rounded-3xl border border-border bg-surface-raised p-6 shadow-lift md:p-10"
          aria-label="Handover summary"
        >
          <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
            <h2 className="text-2xl">Handover from {author}</h2>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleString(undefined, {
                weekday: "long",
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
            {f.visibility === "private" && (
              <span className="inline-flex w-full items-center gap-1 text-sm text-muted-foreground">
                <Lock className="size-3.5" /> Private — only you will see this
              </span>
            )}
          </header>
          <section className="mt-6">
            <p className="eyebrow">Observed</p>
            <dl className="mt-3 space-y-4">
              <Row label="What changed">{f.changed || "—"}</Row>
              <Row label="Next caregiver should know">{f.nextKnow || "—"}</Row>
              {f.helped && <Row label="What helped today">{f.helped}</Row>}
            </dl>
          </section>
          {f.interpretation && (
            <section className="mt-6 rounded-2xl border border-dashed border-border p-4">
              <p className="eyebrow">{author}'s interpretation</p>
              <p className="mt-2 italic">{f.interpretation}</p>
            </section>
          )}
          <section className="mt-6">
            <p className="eyebrow">Tasks still pending</p>
            <ul className="mt-3 space-y-1.5">
              {pending.length ? (
                pending.map((t) => (
                  <li key={t.id}>
                    • {t.title}{" "}
                    <span className="text-muted-foreground">
                      — {t.owner}, {dueLabel(t.dueDate)}
                    </span>
                  </li>
                ))
              ) : (
                <li className="text-muted-foreground">None</li>
              )}
            </ul>
          </section>
          {appointment && (
            <section className="mt-6">
              <p className="eyebrow">Upcoming appointment</p>
              <p className="mt-2">
                {new Date(appointment.when).toLocaleString(undefined, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  hour: "numeric",
                  minute: "2-digit",
                })}{" "}
                — {appointment.withWhom}
              </p>
            </section>
          )}
          <div className="mt-8 flex flex-wrap gap-2 border-t border-border pt-6 print:hidden">
            <Button variant="ghost" onClick={() => setPreview(false)}>
              <Pencil /> Edit
            </Button>
            <Button variant="outline" onClick={copy}>
              <Copy /> Copy text
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> Print
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending} className="ml-auto">
              <Send /> Save handover
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground print:hidden">
            Saving stores it in the app for your team. Messaging and email sharing aren't connected,
            so nothing is sent.
          </p>
        </article>
      )}
      <div className="pb-10" />
    </>
  );
}

function Field({
  id,
  label,
  hint,
  optional,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  optional?: boolean;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-base">
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </Label>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        maxLength={800}
        className="rounded-xl bg-surface-raised"
      />
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-[1.02rem]">{children}</dd>
    </div>
  );
}

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, Eye, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader } from "@/components/common/page-header";
import { SurfaceCard } from "@/components/common/states";
import { appointmentPrepQuery, observationsQuery, saveAppointmentPrep } from "@/services/care";
import type { AppointmentPrep } from "@/services/care-types";

export const Route = createFileRoute("/_authenticated/appointments")({
  head: () => ({
    meta: [
      { title: "Appointment preparation — Cogniscreen" },
      {
        name: "description",
        content:
          "Organise questions, chosen observations and follow-ups before a medical appointment.",
      },
      { property: "og:title", content: "Appointment preparation — Cogniscreen" },
      { property: "og:description", content: "A caregiver's own notes for a medical appointment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(appointmentPrepQuery),
      context.queryClient.ensureQueryData(observationsQuery),
    ]),
  component: AppointmentsPage,
});

const fmtDate = (v: string) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

function AppointmentsPage() {
  const { data: saved } = useSuspenseQuery(appointmentPrepQuery);
  const { data: observations } = useSuspenseQuery(observationsQuery);
  const qc = useQueryClient();
  const [p, setP] = useState<AppointmentPrep>(saved);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [newQ, setNewQ] = useState("");
  const [newF, setNewF] = useState("");
  const [errors, setErrors] = useState<{ date?: string; purpose?: string }>({});
  const flagged = observations.filter((o) => o.forAppointment);
  const others = observations.filter((o) => !o.forAppointment).slice(0, 6);
  const included = observations.filter((o) => p.includedObservationIds.includes(o.id));

  const set = <K extends keyof AppointmentPrep>(k: K, v: AppointmentPrep[K]) =>
    setP((x) => ({ ...x, [k]: v }));

  const validate = () => {
    const e: typeof errors = {};
    if (!p.date) e.date = "Add the appointment date and time.";
    if (!p.purpose.trim()) e.purpose = "Add a short purpose, e.g. “Memory clinic follow-up”.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return false;
    const next = await saveAppointmentPrep(p);
    qc.setQueryData(appointmentPrepQuery.queryKey, next);
    toast.success("Appointment notes saved", {
      description: "Saved in this browser on this device.",
    });
    return true;
  };

  const addQuestion = () => {
    if (!newQ.trim()) return;
    set("questions", [...p.questions, newQ.trim()]);
    setNewQ("");
  };
  const addFollowUp = () => {
    if (!newF.trim()) return;
    set("followUps", [...p.followUps, { id: crypto.randomUUID(), text: newF.trim(), done: false }]);
    setNewF("");
  };
  const toggleObs = (id: string) =>
    set(
      "includedObservationIds",
      p.includedObservationIds.includes(id)
        ? p.includedObservationIds.filter((x) => x !== id)
        : [...p.includedObservationIds, id],
    );

  return (
    <div className="space-y-8">
      <div className="print:hidden">
        <PageHeader
          title="Appointment preparation"
          description="Gather what you'd like to raise. You review everything before printing or sharing."
          actions={
            <>
              {mode === "edit" ? (
                <Button
                  variant="soft"
                  onClick={async () => {
                    if (await save()) setMode("preview");
                  }}
                >
                  <Eye aria-hidden /> View summary
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => setMode("edit")}>
                    <Pencil aria-hidden /> Edit
                  </Button>
                  <Button onClick={() => window.print()}>
                    <Printer aria-hidden /> Print or save as PDF
                  </Button>
                </>
              )}
            </>
          }
        />
      </div>

      {mode === "edit" ? (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <SurfaceCard>
              <h2 className="text-xl">The appointment</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="a-date">Date and time</Label>
                  <Input
                    id="a-date"
                    type="datetime-local"
                    value={p.date}
                    onChange={(e) => set("date", e.target.value)}
                    aria-invalid={!!errors.date}
                    aria-describedby={errors.date ? "a-date-err" : undefined}
                    className="h-11 rounded-xl"
                  />
                  {errors.date && (
                    <p id="a-date-err" className="text-sm text-destructive">
                      {errors.date}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="a-with">
                    With whom <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <Input
                    id="a-with"
                    value={p.withWhom}
                    onChange={(e) => set("withWhom", e.target.value)}
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="a-purpose">Purpose</Label>
                  <Input
                    id="a-purpose"
                    value={p.purpose}
                    onChange={(e) => set("purpose", e.target.value)}
                    aria-invalid={!!errors.purpose}
                    aria-describedby={errors.purpose ? "a-purpose-err" : undefined}
                    className="h-11 rounded-xl"
                  />
                  {errors.purpose && (
                    <p id="a-purpose-err" className="text-sm text-destructive">
                      {errors.purpose}
                    </p>
                  )}
                </div>
              </div>
            </SurfaceCard>

            <SurfaceCard>
              <h2 className="text-xl">Questions to ask</h2>
              <ol className="mt-4 space-y-2">
                {p.questions.map((q, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-border px-4 py-3"
                  >
                    <span className="font-display text-sm text-muted-foreground">{i + 1}.</span>
                    <span className="flex-1">{q}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove question ${i + 1}`}
                      onClick={() =>
                        set(
                          "questions",
                          p.questions.filter((_, j) => j !== i),
                        )
                      }
                    >
                      <Trash2 className="size-4" aria-hidden /> Remove
                    </Button>
                  </li>
                ))}
              </ol>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addQuestion();
                }}
              >
                <Label htmlFor="a-newq" className="sr-only">
                  New question
                </Label>
                <Input
                  id="a-newq"
                  value={newQ}
                  onChange={(e) => setNewQ(e.target.value)}
                  placeholder="Add a question"
                  className="h-11 rounded-xl"
                />
                <Button type="submit" variant="outline" disabled={!newQ.trim()}>
                  <Plus aria-hidden /> Add
                </Button>
              </form>
            </SurfaceCard>

            <SurfaceCard>
              <h2 className="text-xl">Changes and concerns</h2>
              <div className="mt-5 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="a-changes">Changes you'd like to discuss</Label>
                  <Textarea
                    id="a-changes"
                    rows={3}
                    value={p.changes}
                    onChange={(e) => set("changes", e.target.value)}
                    placeholder="In your own words — what you've noticed and roughly since when."
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="a-concerns">Current care concerns</Label>
                  <Textarea
                    id="a-concerns"
                    rows={3}
                    value={p.concerns}
                    onChange={(e) => set("concerns", e.target.value)}
                    placeholder="e.g. managing medicines, sleep at night, support for me"
                    className="rounded-xl"
                  />
                </div>
              </div>
            </SurfaceCard>
          </div>

          <div className="space-y-6">
            <SurfaceCard>
              <h2 className="text-xl">Observations to include</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Nothing is included unless you tick it.
              </p>
              {[...flagged, ...others].length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">No journal observations yet.</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {[...flagged, ...others].map((o) => (
                    <li key={o.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:bg-muted/40">
                        <Checkbox
                          checked={p.includedObservationIds.includes(o.id)}
                          onCheckedChange={() => toggleObs(o.id)}
                          className="mt-0.5"
                        />
                        <span className="min-w-0 text-sm">
                          <span className="font-medium">{o.title}</span>
                          <span className="block text-muted-foreground">
                            {o.category} ·{" "}
                            {new Date(o.occurredAt).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                            })}
                            {o.forAppointment ? " · flagged for appointment" : ""}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </SurfaceCard>

            <SurfaceCard>
              <h2 className="text-xl">Follow-up after the visit</h2>
              <ul className="mt-4 space-y-2">
                {p.followUps.map((f) => (
                  <li key={f.id} className="flex items-center gap-3">
                    <Checkbox
                      id={`f-${f.id}`}
                      checked={f.done}
                      onCheckedChange={() =>
                        set(
                          "followUps",
                          p.followUps.map((x) => (x.id === f.id ? { ...x, done: !x.done } : x)),
                        )
                      }
                    />
                    <label
                      htmlFor={`f-${f.id}`}
                      className={
                        f.done
                          ? "flex-1 text-sm text-muted-foreground line-through"
                          : "flex-1 text-sm"
                      }
                    >
                      {f.text}
                    </label>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove “${f.text}”`}
                      onClick={() =>
                        set(
                          "followUps",
                          p.followUps.filter((x) => x.id !== f.id),
                        )
                      }
                    >
                      <Trash2 className="size-4" aria-hidden /> Remove
                    </Button>
                  </li>
                ))}
              </ul>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addFollowUp();
                }}
              >
                <Label htmlFor="a-newf" className="sr-only">
                  New follow-up action
                </Label>
                <Input
                  id="a-newf"
                  value={newF}
                  onChange={(e) => setNewF(e.target.value)}
                  placeholder="e.g. Book blood test"
                  className="h-11 rounded-xl"
                />
                <Button type="submit" variant="outline" disabled={!newF.trim()}>
                  <Plus aria-hidden /> Add
                </Button>
              </form>
            </SurfaceCard>
            <Button className="w-full" onClick={save}>
              <Check aria-hidden /> Save notes
            </Button>
          </div>
        </div>
      ) : (
        <article className="mx-auto max-w-3xl rounded-3xl border border-border bg-surface p-8 shadow-soft print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none md:p-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Caregiver's appointment notes
          </p>
          <h2 className="mt-2 text-3xl">{p.purpose}</h2>
          <p className="mt-2 text-muted-foreground">
            {fmtDate(p.date)}
            {p.withWhom ? ` · ${p.withWhom}` : ""}
          </p>
          <p className="mt-6 rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            Prepared by a family caregiver from their own notes. This is not a clinical report,
            assessment or diagnosis.
          </p>
          <Section title="Questions to ask">
            {p.questions.length ? (
              <ol className="list-decimal space-y-1.5 pl-5">
                {p.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ol>
            ) : (
              <Empty />
            )}
          </Section>
          <Section title="Changes to discuss">
            {p.changes ? <p className="whitespace-pre-line">{p.changes}</p> : <Empty />}
          </Section>
          <Section title="Current care concerns">
            {p.concerns ? <p className="whitespace-pre-line">{p.concerns}</p> : <Empty />}
          </Section>
          <Section title="Recent observations (caregiver-recorded)">
            {included.length ? (
              <ul className="space-y-3">
                {included.map((o) => (
                  <li key={o.id}>
                    <p className="font-medium">
                      {o.title}{" "}
                      <span className="font-normal text-muted-foreground">
                        — {o.category}, {new Date(o.occurredAt).toLocaleDateString("en-GB")}
                      </span>
                    </p>
                    <p className="text-muted-foreground">{o.note}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty text="None selected." />
            )}
          </Section>
          <Section title="Follow-up actions">
            {p.followUps.length ? (
              <ul className="space-y-1.5">
                {p.followUps.map((f) => (
                  <li key={f.id}>
                    {f.done ? "☑" : "☐"} {f.text}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty text="To be added after the appointment." />
            )}
          </Section>
        </article>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 break-inside-avoid">
      <h3 className="mb-3 border-b border-border pb-2 text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}
function Empty({ text = "Nothing added." }: { text?: string }) {
  return <p className="text-muted-foreground">{text}</p>;
}

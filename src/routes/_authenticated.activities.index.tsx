import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Info, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { sessionStore } from "@/lib/activity-session";

export const Route = createFileRoute("/_authenticated/activities/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Activities — Cogniscreen" },
      { name: "description", content: "Four calm activities that track how you do over time." },
      { property: "og:title", content: "Activities — Cogniscreen" },
      {
        property: "og:description",
        content: "Four calm activities that track how you do over time.",
      },
    ],
  }),
  component: ActivitiesHub,
});

const steps = [
  { n: 1, title: "Thinking activities", time: "about 6 min" },
  { n: 2, title: "Visual memory", time: "about 3 min" },
  { n: 3, title: "Speaking", time: "about 3 min" },
  { n: 4, title: "Your results", time: "" },
];

function ActivitiesHub() {
  const navigate = useNavigate();
  const resume = () => {
    const session = sessionStore.get();
    if (session.scores.cognitive === null) return navigate({ to: "/activities/cognitive" });
    if (session.memoryTargets.length !== 5) return navigate({ to: "/activities/memory" });
    if (!session.recallSubmitted) return navigate({ to: "/activities/memory/recall" });
    if (!session.speechResult && !session.speechSkipped)
      return navigate({ to: "/activities/speech" });
    if (!session.delayedSubmitted) return navigate({ to: "/activities/delayed-recall" });
    sessionStore.reset();
    return navigate({ to: "/activities/cognitive" });
  };
  return (
    <div className="space-y-8">
      <PageHeader
        title="Activities"
        description="Take your time. You can pause between steps and pick up where you left off."
      />
      <ol className="grid gap-4 md:grid-cols-4" aria-label="Steps">
        {steps.map((s) => (
          <li key={s.n} className="rounded-3xl border border-border bg-surface p-6">
            <span
              className="grid size-10 place-items-center rounded-full bg-seaglass font-display text-lg font-semibold text-primary"
              aria-hidden
            >
              {s.n}
            </span>
            <h2 className="mt-4 text-xl">{s.title}</h2>
            {s.time && <p className="mt-1 text-muted-foreground">{s.time}</p>}
          </li>
        ))}
      </ol>
      <p className="flex gap-3 rounded-2xl border border-border bg-muted/60 p-4 text-muted-foreground">
        <Info className="mt-1 size-4 shrink-0" aria-hidden />
        These activities track how you do over time. They don't diagnose anything.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={resume}>
          <Play aria-hidden /> Begin
        </Button>
      </div>
    </div>
  );
}

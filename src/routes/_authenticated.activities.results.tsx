import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { BreakdownList, ScoreRing } from "@/components/activities";
import { sessionStore, type ActivitySession } from "@/lib/activity-session";
import { authService, resultsService, type ActivityResult } from "@/lib/services";
import { EmptyState } from "@/components/common/states";
import { LineChart } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/activities/results")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Your results — Cogniscreen" },
      { name: "description", content: "Your activity results for today." },
      { property: "og:title", content: "Your results — Cogniscreen" },
      { property: "og:description", content: "Your activity results for today." },
    ],
  }),
  component: ResultsPage,
});

function sessionHasResult(session: ActivitySession) {
  return Boolean(
    session.startedAt ||
    session.delayedSubmitted ||
    session.speechResult ||
    Object.values(session.scores).some((score) => score !== null),
  );
}

function resultFromSession(session: ActivitySession): ActivityResult {
  return {
    id: session.savedResultId ?? "current-session",
    user_id: "current-user",
    cognitive_score: session.scores.cognitive ?? 0,
    memory_score: session.scores.memory ?? 0,
    speech_score: session.scores.speech ?? 0,
    transcript: session.speechResult?.transcript ?? "",
    details: {
      cognitiveAnswers: session.cognitiveAnswers,
      cognitiveDetails: session.cognitiveDetails,
      speechSkipped: !session.speechResult && session.speechSkipped === true,
      memoryTargets: session.memoryTargets,
      recallSelection: session.recallSelection,
      delayedSelection: session.delayedSelection,
      recallScore: session.recallScore,
      delayedScore: session.delayedScore,
    },
    timestamp: session.startedAt ?? new Date().toISOString(),
  };
}

function detailsBoolean(details: Record<string, unknown>, key: string) {
  return details[key] === true;
}

function detailsStrings(details: Record<string, unknown>, key: string) {
  return Array.isArray(details[key])
    ? details[key].filter((item): item is string => typeof item === "string")
    : [];
}

function ResultsPage() {
  const [initialSession] = useState(() => sessionStore.get());
  const [saved, setSaved] = useState<ActivityResult | null>(null);
  const [history, setHistory] = useState<ActivityResult[] | null>(null);
  const [loading, setLoading] = useState(true);
  const hasSession = sessionHasResult(initialSession);

  useEffect(() => {
    let active = true;
    const loadAndSave = async () => {
      try {
        let result: ActivityResult | null = null;
        if (initialSession.savedResultId) {
          result = await resultsService.get(initialSession.savedResultId);
        } else if (hasSession) {
          const currentUserId = await authService.currentUserId();
          if (!currentUserId) throw new Error("Please sign in again.");
          result = await resultsService.save({
            user_id: currentUserId,
            cognitive_score: initialSession.scores.cognitive ?? 0,
            memory_score: initialSession.scores.memory ?? 0,
            speech_score: initialSession.scores.speech ?? 0,
            transcript: initialSession.speechResult?.transcript ?? "",
            details: resultFromSession(initialSession).details,
          });
          sessionStore.clearCompleted(result.id);
          toast("Saved to your history");
        }
        const results = await resultsService.list();
        if (active) {
          setSaved(result);
          setHistory(results);
          setLoading(false);
        }
      } catch {
        if (active) {
          setHistory([]);
          setLoading(false);
        }
      }
    };
    void loadAndSave();
    return () => {
      active = false;
    };
  }, [hasSession, initialSession]);

  const current = saved ?? (hasSession ? resultFromSession(initialSession) : null);
  const previous = history?.find((item) => item.id !== current?.id) ?? null;

  if (loading && !current) return <p className="text-muted-foreground">Loading your results…</p>;
  if (!current)
    return (
      <EmptyState
        icon={LineChart}
        title="No results to show yet"
        description="Complete the activities and your results will appear here."
        action={
          <Button asChild>
            <Link to="/activities">Begin the activities</Link>
          </Button>
        }
      />
    );

  const speechSkipped = detailsBoolean(current.details, "speechSkipped");
  const speechCompleted = !speechSkipped && Boolean(current.transcript || current.speech_score);
  const targets = detailsStrings(current.details, "memoryTargets");
  const recall = detailsStrings(current.details, "recallSelection");
  const delayed = detailsStrings(current.details, "delayedSelection");
  const memoryStart = targets.filter((target) => recall.includes(target)).length;
  const memoryLater = targets.filter((target) => delayed.includes(target)).length;
  const rings = [
    { label: "Thinking activities", value: current.cognitive_score },
    { label: "Visual memory", value: current.memory_score },
    ...(speechCompleted ? [{ label: "Speaking", value: current.speech_score }] : []),
  ];
  const breakdown = [
    {
      label: "Thinking activities",
      value: current.cognitive_score,
      detail: "You completed orientation, attention, language, recall and reasoning activities.",
    },
    {
      label: "Visual memory",
      value: current.memory_score,
      detail: `You remembered ${memoryStart} of ${targets.length || 5} pictures at the start and ${memoryLater} of ${targets.length || 5} later.`,
    },
    ...(speechCompleted
      ? [
          {
            label: "Speaking",
            value: current.speech_score,
            detail: "You shared a spoken response about a familiar topic.",
          },
        ]
      : []),
  ];

  return (
    <div className="results-page mx-auto max-w-5xl space-y-8 wrap-safe">
      <div className="print-hide">
        <p className="text-sm font-medium text-muted-foreground">Cogniscreen results</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
          Your results for today
        </h1>
        <p className="mt-2 text-muted-foreground">
          {new Date(current.timestamp).toLocaleString("en-IN", {
            dateStyle: "long",
            timeStyle: "short",
          })}
        </p>
      </div>

      <section
        className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10"
        aria-labelledby="score-heading"
      >
        <div className="print-hide">
          <p className="text-sm font-medium text-muted-foreground">A view of each activity</p>
          <h2 id="score-heading" className="mt-1 font-display text-2xl font-semibold">
            Your activity scores
          </h2>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {rings.map((item) => (
            <ScoreRing key={item.label} {...item} />
          ))}
        </div>
        {speechSkipped && (
          <p className="mt-5 rounded-2xl border border-border bg-secondary px-4 py-3 text-muted-foreground">
            Speaking activity skipped
          </p>
        )}
      </section>

      <section
        className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10"
        aria-labelledby="breakdown-heading"
      >
        <p className="text-sm font-medium text-muted-foreground">A little more detail</p>
        <h2 id="breakdown-heading" className="mt-1 font-display text-2xl font-semibold">
          How each part went
        </h2>
        <div className="mt-6">
          <BreakdownList items={breakdown} />
        </div>
      </section>

      <section
        className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10"
        aria-labelledby="comparison-heading"
      >
        <p className="text-sm font-medium text-muted-foreground">Progress over time</p>
        <h2 id="comparison-heading" className="mt-1 font-display text-2xl font-semibold">
          Compared with your earlier results
        </h2>
        {previous ? (
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ["Thinking activities", current.cognitive_score, previous.cognitive_score],
              ["Visual memory", current.memory_score, previous.memory_score],
              ...(speechCompleted
                ? [["Speaking", current.speech_score, previous.speech_score]]
                : []),
            ].map(([label, value, earlier]) => {
              const difference = Number(value ?? 0) - Number(earlier ?? 0);
              const wording =
                difference === 0
                  ? "The same as last time"
                  : `${Math.abs(difference)} points ${difference > 0 ? "higher" : "lower"} than last time`;
              return (
                <div
                  key={String(label)}
                  className="rounded-2xl border border-border bg-surface-raised p-4"
                >
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-medium">{wording}</dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="mt-5 rounded-2xl border border-border bg-primary-soft p-4 text-muted-foreground">
            Complete a few more activities over time to see how your results change.
          </p>
        )}
        <p className="mt-5 text-sm text-muted-foreground">
          Scores can vary with sleep, mood and stress.
        </p>
      </section>

      {current.transcript && (
        <details className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10">
          <summary className="cursor-pointer font-display text-xl font-semibold">
            View speech transcript
          </summary>
          <p className="mt-5 whitespace-pre-wrap rounded-2xl border border-border bg-primary-soft p-5 leading-relaxed">
            {current.transcript}
          </p>
        </details>
      )}
      <p className="text-center text-sm text-muted-foreground">
        These results are not a diagnosis. If you or someone close to you has concerns, please talk
        to a doctor.
      </p>
      <div className="results-actions print-hide flex flex-wrap justify-center gap-3">
        <Button size="lg" asChild>
          <Link to="/history">View my history</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link to="/activities">Do the activities again</Link>
        </Button>
        <Button size="lg" variant="ghost" type="button" onClick={() => window.print()}>
          Print
        </Button>
      </div>
    </div>
  );
}

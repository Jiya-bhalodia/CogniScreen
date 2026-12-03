import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { BreakdownList, ScoreRing } from "@/components/activities";
import { useActivitySession, sessionStore } from "@/lib/activity-session";
import { authService, resultsService, type ActivityResult } from "@/lib/services";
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

function correctCount(targets: string[], selected: string[]) {
  const selectedSet = new Set(selected);
  return targets.filter((target) => selectedSet.has(target)).length;
}

function ResultsPage() {
  const [session] = useActivitySession();
  const [history, setHistory] = useState<ActivityResult[] | null>(null);
  const saving = useRef(false);
  const [completedAt] = useState(() => new Date());

  useEffect(() => {
    let active = true;
    const loadAndSave = async () => {
      const current = sessionStore.get();
      if (!current.savedResultId && !saving.current && current.startedAt) {
        saving.current = true;
        const user_id = await authService.currentUserId();
        const result = await resultsService.save({
          user_id,
          cognitive_score: current.scores.cognitive ?? 0,
          memory_score: current.scores.memory ?? 0,
          speech_score: current.scores.speech ?? 0,
          transcript: current.speechResult?.transcript ?? "",
          details: {
            cognitiveAnswers: current.cognitiveAnswers,
            cognitiveDetails: current.cognitiveDetails,
            speechSkipped: !current.speechResult && current.speechSkipped === true,
            memoryTargets: current.memoryTargets,
            recallSelection: current.recallSelection,
            delayedSelection: current.delayedSelection,
            recallScore: current.recallScore,
            delayedScore: current.delayedScore,
          },
        });
        sessionStore.set({ savedResultId: result.id });
        toast("Saved to your history");
      }
      const results = await resultsService.list();
      if (active) setHistory(results);
    };
    void loadAndSave();
    return () => {
      active = false;
    };
  }, []);

  const previous = history && history.length >= 3 ? history[1] : null;
  const speechCompleted = Boolean(session.speechResult);
  const speechSkipped = !speechCompleted && session.speechSkipped;
  const rings = useMemo(
    () => [
      { label: "Thinking activities", value: session.scores.cognitive },
      { label: "Visual memory", value: session.scores.memory },
      ...(speechCompleted ? [{ label: "Speaking", value: session.scores.speech }] : []),
    ],
    [
      session.scores.cognitive,
      session.scores.memory,
      session.scores.speech,
      session.speechResult,
      speechSkipped,
    ],
  );
  const memoryStart = Math.round((session.recallScore ?? 0) / 20);
  const memoryLater = Math.round((session.delayedScore ?? 0) / 20);
  const breakdown = [
    {
      label: "Thinking activities",
      value: session.scores.cognitive,
      detail: "You completed orientation, attention, language, recall and reasoning activities.",
    },
    {
      label: "Visual memory",
      value: session.scores.memory,
      detail: `You remembered ${memoryStart} of 5 pictures at the start and ${memoryLater} of 5 later.`,
    },
    ...(speechCompleted
      ? [
          {
            label: "Speaking",
            value: session.scores.speech,
            detail: "You shared a spoken response about a familiar topic.",
          },
        ]
      : []),
  ];

  return (
    <div className="results-page mx-auto max-w-5xl space-y-8">
      <div className="print-hide">
        <p className="text-sm font-medium text-muted-foreground">Cogniscreen results</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
          Your results for today
        </h1>
        <p className="mt-2 text-muted-foreground">
          {completedAt.toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}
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
              ["Thinking activities", session.scores.cognitive, previous.cognitive_score],
              ["Visual memory", session.scores.memory, previous.memory_score],
              ...(speechCompleted
                ? [["Speaking", session.scores.speech, previous.speech_score]]
                : []),
            ].map(([label, current, earlier]) => {
              const difference = Number(current ?? 0) - Number(earlier ?? 0);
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

      {session.speechResult?.transcript && (
        <details className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10">
          <summary className="cursor-pointer font-display text-xl font-semibold">
            View speech transcript
          </summary>
          <p className="mt-5 whitespace-pre-wrap rounded-2xl border border-border bg-primary-soft p-5 leading-relaxed">
            {session.speechResult.transcript}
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

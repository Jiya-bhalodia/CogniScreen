import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { StepProgress, ScoreList } from "@/components/activities";
import { useActivitySession, sessionStore } from "@/lib/activity-session";
import { authService, resultsService } from "@/lib/services";

export const Route = createFileRoute("/_authenticated/activities/results")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Your results — Cogniscreen" },
      { name: "description", content: "Step 4: how today's activities went." },
      { property: "og:title", content: "Your results — Cogniscreen" },
      { property: "og:description", content: "Step 4: how today's activities went." },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const [session] = useActivitySession();
  const saving = useRef(false);
  useEffect(() => {
    const s = sessionStore.get();
    if (s.savedResultId || saving.current || !s.startedAt) return;
    saving.current = true;
    (async () => {
      const user_id = await authService.currentUserId();
      const r = await resultsService.save({
        user_id,
        cognitive_score: s.scores.cognitive ?? 0,
        memory_score: s.scores.memory ?? 0,
        speech_score: s.scores.speech ?? 0,
        transcript: s.speechResult?.transcript ?? "",
        details: {
          cognitiveAnswers: s.cognitiveAnswers,
          memoryTargets: s.memoryTargets,
          recallSelection: s.recallSelection,
          delayedSelection: s.delayedSelection,
          recallScore: s.recallScore,
          delayedScore: s.delayedScore,
        },
      });
      sessionStore.set({ savedResultId: r.id });
    })();
  }, []);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <StepProgress step={4} label="Your results" />
      <section className="rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Thank you for taking part
        </h1>
        <p className="mt-2 text-muted-foreground">
          These numbers are for tracking your own progress over time. They don't diagnose anything.
        </p>
        <div className="mt-8">
          <ScoreList
            items={[
              { label: "Thinking", value: session.scores.cognitive },
              { label: "Visual memory", value: session.scores.memory },
              { label: "Speaking", value: session.scores.speech },
            ]}
          />
          {session.speechResult === null && (
            <p className="mt-5 rounded-2xl border border-border bg-secondary px-4 py-3 text-muted-foreground">
              Speaking activity skipped
            </p>
          )}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" asChild>
            <Link to="/history">See all my results</Link>
          </Button>
          <Button size="lg" variant="ghost" asChild>
            <Link to="/activities">Back to activities</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

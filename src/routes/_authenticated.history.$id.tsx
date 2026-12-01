import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { LoadingState } from "@/components/common/states";
import { BreakdownList, ScoreRing } from "@/components/activities";
import { resultsService, type ActivityResult } from "@/lib/services";

export const Route = createFileRoute("/_authenticated/history/$id")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Result details — Cogniscreen" },
      { name: "description", content: "Details of one set of activities." },
      { property: "og:title", content: "Result details — Cogniscreen" },
      { property: "og:description", content: "Details of one set of activities." },
    ],
  }),
  component: ResultDetail,
});

function arrayValue(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function ResultDetail() {
  const { id } = Route.useParams();
  const [result, setResult] = useState<ActivityResult | null | "loading">("loading");
  useEffect(() => {
    void resultsService.get(id).then(setResult);
  }, [id]);

  const breakdown = useMemo(() => {
    if (!result || result === "loading") return [];
    const details = result.details;
    const targets = arrayValue(details["memoryTargets"]);
    const recall = arrayValue(details["recallSelection"]);
    const delayed = arrayValue(details["delayedSelection"]);
    const recalledAtStart = targets.filter((target) => recall.includes(target)).length;
    const recalledLater = targets.filter((target) => delayed.includes(target)).length;
    const speechSkipped = details["speechSkipped"] === true;
    return [
      {
        label: "Thinking activities",
        value: result.cognitive_score,
        detail: "Your saved thinking-activity score from this session.",
      },
      {
        label: "Visual memory",
        value: result.memory_score,
        detail: `You selected ${recalledAtStart} of ${targets.length || 5} pictures at the start and ${recalledLater} later.`,
      },
      ...(speechSkipped
        ? []
        : [
            {
              label: "Speaking",
              value: result.speech_score,
              detail: "Your saved speaking-activity score from this session.",
            },
          ]),
    ];
  }, [result]);

  if (result === "loading") return <LoadingState />;
  if (!result)
    return (
      <div className="space-y-4">
        <PageHeader title="Result not found" description="It may have been removed." />
        <Button asChild>
          <Link to="/history">Back to my results</Link>
        </Button>
      </div>
    );

  const speechSkipped = result.details["speechSkipped"] === true;
  return (
    <div className="results-page mx-auto max-w-5xl space-y-8">
      <PageHeader
        title={new Date(result.timestamp).toLocaleString("en-IN", {
          dateStyle: "long",
          timeStyle: "short",
        })}
        description="Results from this set of activities."
      />
      <section
        className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10"
        aria-labelledby="saved-score-heading"
      >
        <h1 id="saved-score-heading" className="font-display text-2xl font-semibold">
          Your saved activity scores
        </h1>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <ScoreRing label="Thinking activities" value={result.cognitive_score} />
          <ScoreRing label="Visual memory" value={result.memory_score} />
          {!speechSkipped && <ScoreRing label="Speaking" value={result.speech_score} />}
        </div>
        {speechSkipped && (
          <p className="mt-5 rounded-2xl border border-border bg-secondary px-4 py-3 text-muted-foreground">
            Speaking activity skipped
          </p>
        )}
      </section>
      <section
        className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10"
        aria-labelledby="saved-breakdown-heading"
      >
        <h2 id="saved-breakdown-heading" className="font-display text-2xl font-semibold">
          How each part went
        </h2>
        <div className="mt-6">
          <BreakdownList items={breakdown} />
        </div>
      </section>
      {result.transcript && (
        <details className="results-card rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10">
          <summary className="cursor-pointer font-display text-xl font-semibold">
            View speech transcript
          </summary>
          <p className="mt-5 whitespace-pre-wrap rounded-2xl border border-border bg-primary-soft p-5 leading-relaxed">
            {result.transcript}
          </p>
        </details>
      )}
      <p className="text-center text-sm text-muted-foreground">
        These results are not a diagnosis. If you or someone close to you has concerns, please talk
        to a doctor.
      </p>
      <div className="print-hide flex flex-wrap justify-center gap-3">
        <Button size="lg" asChild>
          <Link to="/history">Back to my results</Link>
        </Button>
        <Button size="lg" variant="ghost" type="button" onClick={() => window.print()}>
          Print
        </Button>
      </div>
    </div>
  );
}

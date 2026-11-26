import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { LoadingState } from "@/components/common/states";
import { ScoreList } from "@/components/activities";
import { resultsService, type ActivityResult } from "@/lib/services";

export const Route = createFileRoute("/_authenticated/history/$id")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Result details — Cogniscreen" }, { name: "description", content: "Details of one set of activities." }, { property: "og:title", content: "Result details — Cogniscreen" }, { property: "og:description", content: "Details of one set of activities." }] }),
  component: ResultDetail,
});

function ResultDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [r, setR] = useState<ActivityResult | null | "loading">("loading");
  useEffect(() => { resultsService.get(id).then(setR); }, [id]);
  if (r === "loading") return <LoadingState />;
  if (!r) return (
    <div className="space-y-4"><PageHeader title="Result not found" description="It may have been removed." />
      <Button asChild><Link to="/history">Back to my results</Link></Button></div>
  );
  const remove = async () => { await resultsService.remove(r.id); navigate({ to: "/history" }); };
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title={new Date(r.timestamp).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })} description="Results from this set of activities." />
      <section className="rounded-3xl border border-border bg-surface p-6 md:p-10">
        <ScoreList items={[{ label: "Thinking", value: r.cognitive_score }, { label: "Visual memory", value: r.memory_score }, { label: "Speaking", value: r.speech_score }]} />
        {r.transcript && <p className="mt-8 text-muted-foreground"><span className="font-medium text-foreground">Words you said: </span>{r.transcript}</p>}
      </section>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link to="/history">Back to my results</Link></Button>
        <Button variant="ghost" onClick={remove}>Delete this result</Button>
      </div>
    </div>
  );
}

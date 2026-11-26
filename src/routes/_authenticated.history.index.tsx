import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LineChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, LoadingState } from "@/components/common/states";
import { resultsService, type ActivityResult } from "@/lib/services";

export const Route = createFileRoute("/_authenticated/history/")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "My results — Cogniscreen" }, { name: "description", content: "Your activity results over time." }, { property: "og:title", content: "My results — Cogniscreen" }, { property: "og:description", content: "Your activity results over time." }] }),
  component: HistoryPage,
});

const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function HistoryPage() {
  const [items, setItems] = useState<ActivityResult[] | null>(null);
  useEffect(() => { resultsService.list().then(setItems); }, []);
  return (
    <div className="space-y-8">
      <PageHeader title="My results" description="Each time you complete the activities, your results are kept here so you can see how you do over time." />
      {items === null ? <LoadingState /> : items.length === 0 ? (
        <EmptyState icon={LineChart} title="No results yet" description="Complete the activities once and your results will appear here."
          action={<Button asChild><Link to="/activities">Go to activities</Link></Button>} />
      ) : (
        <ul className="grid gap-3">
          {items.map((r) => (
            <li key={r.id}>
              <Link to="/history/$id" params={{ id: r.id }} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
                <span className="text-lg font-medium">{fmt(r.timestamp)}</span>
                <span className="text-muted-foreground">Thinking {r.cognitive_score} · Memory {r.memory_score} · Speaking {r.speech_score}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

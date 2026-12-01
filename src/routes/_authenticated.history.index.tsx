import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LineChart as LineChartIcon, Trash2 } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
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
import { EmptyState, LoadingState } from "@/components/common/states";
import { resultsService, type ActivityResult } from "@/lib/services";

export const Route = createFileRoute("/_authenticated/history/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "My results — Cogniscreen" },
      { name: "description", content: "Your activity results over time." },
      { property: "og:title", content: "My results — Cogniscreen" },
      { property: "og:description", content: "Your activity results over time." },
    ],
  }),
  component: HistoryPage,
});

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function HistoryPage() {
  const [items, setItems] = useState<ActivityResult[] | null>(null);
  useEffect(() => {
    void resultsService.list().then(setItems);
  }, []);

  const chartData = useMemo(
    () =>
      (items ?? [])
        .slice(0, 10)
        .reverse()
        .map((result) => ({
          date: shortDate(result.timestamp),
          thinking: result.cognitive_score,
          memory: result.memory_score,
          speaking: result.speech_score,
          label: fmt(result.timestamp),
        })),
    [items],
  );

  const remove = async (id: string) => {
    await resultsService.remove(id);
    setItems((current) => current?.filter((result) => result.id !== id) ?? current);
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="My results"
        description="Each time you complete the activities, your results are kept here so you can see how you do over time."
      />
      {items === null ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState
          icon={LineChartIcon}
          title="No results yet"
          description="Complete the activities once and your results will appear here."
          action={
            <Button asChild>
              <Link to="/activities">Begin your first activity</Link>
            </Button>
          }
        />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-3" aria-label="Results summary">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-sm text-muted-foreground">Activities completed</p>
              <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
                {items.length}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-sm text-muted-foreground">Latest results</p>
              <p className="mt-2 font-display text-lg font-semibold">
                Thinking {items[0]?.cognitive_score} · Memory {items[0]?.memory_score} · Speaking{" "}
                {items[0]?.speech_score}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-sm text-muted-foreground">Most recent date</p>
              <p className="mt-2 font-display text-lg font-semibold">
                {items[0] ? fmt(items[0].timestamp) : "—"}
              </p>
            </div>
          </section>

          <section
            className="rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10"
            aria-labelledby="trend-heading"
          >
            <p className="text-sm font-medium text-muted-foreground">Last 10 saved results</p>
            <h2 id="trend-heading" className="mt-1 font-display text-2xl font-semibold">
              Your scores over time
            </h2>
            <div
              className="mt-6 h-72 w-full"
              aria-label="Line chart showing Thinking activities, Visual memory, and Speaking scores over time"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: "1rem",
                    }}
                    labelFormatter={(_, payload) => payload[0]?.payload?.label ?? ""}
                  />
                  <Line
                    type="monotone"
                    dataKey="thinking"
                    name="Thinking activities"
                    stroke="var(--chart-1)"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="memory"
                    name="Visual memory"
                    stroke="var(--chart-2)"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="speaking"
                    name="Speaking"
                    stroke="var(--chart-3)"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-sm" aria-label="Chart legend">
              <span>
                <span className="mr-2 inline-block size-2.5 rounded-full bg-chart-1" aria-hidden />
                Thinking activities
              </span>
              <span>
                <span className="mr-2 inline-block size-2.5 rounded-full bg-chart-2" aria-hidden />
                Visual memory
              </span>
              <span>
                <span className="mr-2 inline-block size-2.5 rounded-full bg-chart-3" aria-hidden />
                Speaking
              </span>
            </div>
            <div className="sr-only">
              {chartData.map((point) => (
                <p key={point.label}>
                  {point.label}: Thinking activities {point.thinking}, Visual memory {point.memory},
                  Speaking {point.speaking}.
                </p>
              ))}
            </div>
          </section>

          <section aria-labelledby="past-results-heading">
            <h2 id="past-results-heading" className="font-display text-2xl font-semibold">
              Past results
            </h2>
            <div className="mt-4 overflow-x-auto rounded-3xl border border-border bg-surface">
              <table className="w-full min-w-[720px] text-left">
                <caption className="sr-only">Saved activity results</caption>
                <thead className="border-b border-border text-sm text-muted-foreground">
                  <tr>
                    <th className="p-5 font-medium">Date</th>
                    <th className="p-5 font-medium">Thinking</th>
                    <th className="p-5 font-medium">Memory</th>
                    <th className="p-5 font-medium">Speaking</th>
                    <th className="p-5 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((result) => (
                    <tr key={result.id} className="border-b border-border last:border-0">
                      <td className="p-5 font-medium">{fmt(result.timestamp)}</td>
                      <td className="p-5 tabular-nums">{result.cognitive_score}%</td>
                      <td className="p-5 tabular-nums">{result.memory_score}%</td>
                      <td className="p-5 tabular-nums">{result.speech_score}%</td>
                      <td className="p-5">
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" asChild>
                            <Link to="/history/$id" params={{ id: result.id }}>
                              View
                            </Link>
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="ghost">
                                <Trash2 aria-hidden /> Delete
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete this result?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This saved result will be removed from your history.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Keep result</AlertDialogCancel>
                                <AlertDialogAction onClick={() => void remove(result.id)}>
                                  Delete result
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

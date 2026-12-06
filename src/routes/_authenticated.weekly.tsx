import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Info, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { SurfaceCard } from "@/components/common/states";
import { CategoryChip, ObservationList, TaskList } from "@/components/app/care-widgets";
import { observationsQuery, tasksQuery } from "@/services/care";
import { MIN_ENTRIES_TO_COMPARE, weeklySummary } from "@/lib/care-logic";

export const Route = createFileRoute("/_authenticated/weekly")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Weekly overview — Cogniscreen" },
      {
        name: "description",
        content: "A count-based summary of this week's journal entries and tasks.",
      },
      { property: "og:title", content: "Weekly overview — Cogniscreen" },
      {
        property: "og:description",
        content: "What you recorded this week, grounded in your own entries.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(observationsQuery),
      context.queryClient.ensureQueryData(tasksQuery),
    ]),
  component: WeeklyPage,
});

function WeeklyPage() {
  const { data: observations } = useSuspenseQuery(observationsQuery);
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const s = weeklySummary(observations, tasks);

  return (
    <>
      <Button variant="link" asChild className="mb-4">
        <Link to="/journal">
          <ArrowLeft /> Care journal
        </Link>
      </Button>
      <PageHeader
        title="Weekly overview"
        description="The last 7 days, counted from your own entries. No interpretations, no predictions."
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat value={s.current.length} label="Observations this week" />
        <Stat value={s.completedTasks.length} label="Tasks completed" />
        <Stat value={s.pendingTasks.length} label="Tasks still open" />
      </div>

      <SurfaceCard className="mt-6">
        <h2 className="text-xl">What appeared in the entries</h2>
        {s.categories.length === 0 ? (
          <p className="mt-3 text-muted-foreground">
            No observations recorded in the last two weeks.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {s.categories.map((c) => (
              <li key={c.category} className="flex items-center gap-3 py-3">
                <CategoryChip category={c.category} />
                <span className="ml-auto text-sm">
                  <strong className="font-semibold">{c.current}</strong> this week
                </span>
                <span className="w-28 text-right text-sm text-muted-foreground">
                  {c.previous} week before
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 rounded-2xl bg-muted/60 p-4">
          {s.canCompare ? (
            s.changes.length ? (
              <ul className="space-y-1.5 text-[0.95rem]">
                {s.changes.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : (
              <p className="text-[0.95rem]">
                The number of entries per category was the same as the week before.
              </p>
            )
          ) : (
            <p className="flex gap-2 text-[0.95rem] text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              There isn't enough information to compare periods yet — this needs at least{" "}
              {MIN_ENTRIES_TO_COMPARE} entries in each week (this week: {s.current.length}, the week
              before: {s.previous.length}).
            </p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Counts reflect how often something was written down, not how often it happened.
          </p>
        </div>
      </SurfaceCard>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <SurfaceCard>
          <h2 className="flex items-center gap-2 text-xl">
            <MessageSquareText className="size-5 text-primary" aria-hidden /> To discuss at an
            appointment
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Entries you flagged. Toggle this on any observation.
          </p>
          <div className="mt-4">
            <ObservationList observations={s.toDiscuss} />
          </div>
        </SurfaceCard>
        <SurfaceCard>
          <h2 className="text-xl">Still pending</h2>
          <div className="mt-4">
            <TaskList tasks={s.pendingTasks} emptyMessage="All tasks are done." />
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard className="mt-6">
        <h2 className="text-xl">This week's original entries</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The summary above never replaces these. Any future written summary will be editable and
          kept alongside them.
        </p>
        <div className="mt-4">
          <ObservationList observations={s.current} />
        </div>
      </SurfaceCard>
      <div className="pb-10" />
    </>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-3xl border border-border bg-surface p-5 shadow-soft">
      <p className="font-display text-4xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

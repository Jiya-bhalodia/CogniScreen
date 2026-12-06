import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardList, Info, Plus } from "lucide-react";
import { toast } from "sonner";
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
} from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/states";
import { TaskFormDialog, TaskList } from "@/components/app/care-widgets";
import { deleteTask, tasksQuery } from "@/services/care";
import type { CareTask } from "@/services/care-types";
import { daysUntil, taskState, type TaskState } from "@/lib/care-logic";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/care-plan")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Care plan — Cogniscreen" },
      {
        name: "description",
        content: "Shared daily and weekly care tasks, with owners, due dates and status.",
      },
      { property: "og:title", content: "Care plan — Cogniscreen" },
      { property: "og:description", content: "Coordinate care tasks calmly as a family." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(tasksQuery),
  component: CarePlanPage,
});

const order: TaskState[] = ["Overdue", "Due soon", "Upcoming", "Completed"];
type View = "status" | "week";

function CarePlanPage() {
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>("status");
  const [owner, setOwner] = useState("Everyone");
  const [selected, setSelected] = useState<CareTask | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  useEffect(() => {
    tabRefs.current[view === "status" ? 0 : 1]?.focus();
  }, [view]);
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "Home" &&
      event.key !== "End"
    )
      return;
    event.preventDefault();
    const next =
      event.key === "Home" ? 0 : event.key === "End" ? 1 : event.key === "ArrowRight" ? 1 : 0;
    setView(next === 0 ? "status" : "week");
  };

  const owners = useMemo(() => ["Everyone", ...new Set(tasks.map((t) => t.owner))], [tasks]);
  const shown = tasks
    .filter((t) => owner === "Everyone" || t.owner === owner)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const done = tasks.filter((t) => t.done).length;

  const remove = useMutation({
    mutationFn: deleteTask,
    onSuccess: (next) => {
      queryClient.setQueryData(["care-tasks"], next);
      setDeleting(false);
      setSelected(null);
      toast.success("Task removed");
    },
  });

  const weekBuckets = [
    { label: "Earlier", test: (n: number) => n < 0 },
    { label: "Today", test: (n: number) => n === 0 },
    { label: "Tomorrow", test: (n: number) => n === 1 },
    { label: "Later this week", test: (n: number) => n >= 2 && n <= 7 },
    { label: "Further ahead", test: (n: number) => n > 7 },
  ];

  return (
    <>
      <PageHeader
        title="Care plan"
        description="Who's doing what, and when. Tick things off as they happen."
        actions={
          <>
            <TaskFormDialog
              trigger={
                <Button size="lg">
                  <Plus /> Add task
                </Button>
              }
            />
          </>
        }
      />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Care plan view"
          className="inline-flex rounded-full border border-border bg-surface p-1"
        >
          {(
            [
              ["status", "By status", "care-plan-status"],
              ["week", "By day", "care-plan-week"],
            ] as const
          ).map(([v, l, panelId], index) => (
            <button
              key={v}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`${panelId}-tab`}
              role="tab"
              aria-selected={view === v}
              aria-controls={panelId}
              tabIndex={view === v ? 0 : -1}
              onClick={() => setView(v)}
              onKeyDown={onTabKeyDown}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm transition-colors",
                view === v
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Assigned to" className="flex flex-wrap gap-2">
          {owners.map((o) => (
            <button
              key={o}
              aria-pressed={owner === o}
              onClick={() => setOwner(o)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                owner === o ? "border-primary bg-secondary" : "border-input hover:border-primary",
              )}
            >
              {o}
            </button>
          ))}
        </div>
        <p className="ml-auto text-sm text-muted-foreground">
          {done} of {tasks.length} completed
        </p>
      </div>

      <div
        id={view === "status" ? "care-plan-status" : "care-plan-week"}
        role="tabpanel"
        aria-labelledby={view === "status" ? "care-plan-status-tab" : "care-plan-week-tab"}
        tabIndex={0}
        className="mt-6 space-y-8 pb-6"
      >
        {tasks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No tasks yet"
            description="Add the first one — 'call the clinic' or 'collect the prescription'."
            action={
              <TaskFormDialog
                trigger={
                  <Button variant="soft">
                    <Plus /> Add task
                  </Button>
                }
              />
            }
          />
        ) : view === "status" ? (
          order.map((state) => {
            const group = shown.filter((t) => taskState(t) === state);
            if (!group.length) return null;
            return (
              <section key={state} aria-label={state}>
                <h2 className="eyebrow">
                  {state} · {group.length}
                </h2>
                <div className="mt-3">
                  <TaskList
                    tasks={group}
                    onSelect={(t) => {
                      setSelected(t);
                      setEditing(true);
                    }}
                  />
                </div>
              </section>
            );
          })
        ) : (
          weekBuckets.map((b) => {
            const group = shown.filter((t) => b.test(daysUntil(t.dueDate)));
            if (!group.length) return null;
            return (
              <section key={b.label} aria-label={b.label}>
                <h2 className="eyebrow">{b.label}</h2>
                <div className="mt-3">
                  <TaskList
                    tasks={group}
                    onSelect={(t) => {
                      setSelected(t);
                      setEditing(true);
                    }}
                  />
                </div>
              </section>
            );
          })
        )}
      </div>

      <p className="mb-10 flex gap-2 rounded-2xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Medication tasks are for organising what a doctor or pharmacist has already told you.
        Cogniscreen never suggests medicine or dose changes — please take any medication questions
        to a healthcare professional.
      </p>

      <TaskFormDialog
        task={selected ?? undefined}
        open={editing}
        onOpenChange={setEditing}
        onDelete={() => {
          setEditing(false);
          setDeleting(true);
        }}
      />

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent className="rounded-3xl bg-popover">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this task?</AlertDialogTitle>
            <AlertDialogDescription>
              “{selected?.title}” will be removed from the care plan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => selected && remove.mutate(selected.id)}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

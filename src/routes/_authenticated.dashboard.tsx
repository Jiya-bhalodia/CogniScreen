import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarCheck,
  ClipboardList,
  NotebookPen,
  Plus,
  Shapes,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { SurfaceCard, EmptyState } from "@/components/common/states";
import { PageHeader } from "@/components/common/page-header";
import {
  AddObservationDialog,
  AddTaskDialog,
  ObservationList,
  TaskList,
  timeLabel,
} from "@/components/app/care-widgets";
import { observationsQuery, tasksQuery, profileQuery, getTask } from "@/services/care";
import { useAuthUser } from "@/hooks/use-auth-user";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Overview — Cogniscreen" },
      {
        name: "description",
        content: "Your calm daily overview: today's care, recent observations and quick access.",
      },
      { property: "og:title", content: "Overview — Cogniscreen" },
      {
        property: "og:description",
        content: "Today's care, recent observations and quick access.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(observationsQuery),
      context.queryClient.ensureQueryData(profileQuery),
    ]),
  component: DashboardPage,
});

const quickLinks = [
  { to: "/journal", label: "Care journal", icon: NotebookPen, body: "Every entry, in order" },
  { to: "/family", label: "Family handover", icon: Users, body: "Bring others up to speed" },
  {
    to: "/activities",
    label: "Cognitive activities",
    icon: Shapes,
    body: "Gentle, optional exercises",
  },
  {
    to: "/resources",
    label: "Learning resources",
    icon: ClipboardList,
    body: "Plain-language guidance",
  },
] as const;

function DashboardPage() {
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: observations } = useSuspenseQuery(observationsQuery);
  const queryClient = useQueryClient();
  const [greeting, setGreeting] = useState("Hello");
  const [dateLabel, setDateLabel] = useState("");
  const [summary, setSummary] = useState<{ items: typeof observations }>({ items: [] });

  // Time-based greeting and date label are set after mount (no SSR mismatch).
  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    setDateLabel(
      new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }),
    );
  }, []);

  const latest = observations.slice(0, 3);
  const openTasks = tasks.filter((t) => !t.done);
  const authUser = useAuthUser();

  const buildSummary = useMutation({
    mutationFn: async () => {
      await queryClient.ensureQueryData(observationsQuery);
      return latest;
    },
    onSuccess: (items) => {
      setSummary({ items });
    },
  });

  return (
    <>
      <PageHeader
        title={
          authUser && authUser !== "loading"
            ? `Welcome back, ${authUser.name.split(" ")[0]}.`
            : `${greeting}.`
        }
        description="Let's make today's care a little easier."
        actions={dateLabel && <p className="text-sm text-muted-foreground">{dateLabel} </p>}
      />

      {/* Main actions */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AddObservationDialog
          trigger={
            <Button size="lg" className="w-full justify-start">
              <Plus /> Add an observation
            </Button>
          }
        />
        <AddTaskDialog
          trigger={
            <Button size="lg" variant="outline" className="w-full justify-start">
              <Plus /> Add a care task
            </Button>
          }
        />
        <Button size="lg" variant="outline" className="w-full justify-start" asChild>
          <Link to="/journal">
            <NotebookPen /> View care timeline
          </Link>
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button
              size="lg"
              variant="outline"
              className="w-full justify-start"
              onClick={() => buildSummary.mutate()}
            >
              <CalendarCheck /> Prepare for an appointment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg rounded-3xl bg-popover">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">
                Prepare for an appointment
              </DialogTitle>
              <DialogDescription>
                Here are the latest observations, ready to bring along. In the real app this becomes
                a one-page summary.
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-2.5">
              {summary.items.map(
                (o) =>
                  o && (
                    <li
                      key={o.id}
                      className="rounded-2xl border border-border bg-surface p-4 text-sm"
                    >
                      <p className="font-medium">
                        {o.title}{" "}
                        <span className="ml-1 text-muted-foreground">
                          · {timeLabel(o.createdAt)}
                        </span>
                      </p>
                      <p className="mt-1 text-muted-foreground">{o.note}</p>
                    </li>
                  ),
              )}
              {summary.items.length === 0 && (
                <li className="text-sm text-muted-foreground">Loading the latest entries…</li>
              )}
            </ul>
            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button variant="ghost">Close</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button
                  variant="soft"
                  onClick={() =>
                    toast.success("Summary ready", {
                      description: "Demo — a printable summary arrives with the real backend.",
                    })
                  }
                >
                  Mark as prepared
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Today's care + recent observations */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <SurfaceCard>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl">Today's care</h2>
            <AddTaskDialog
              trigger={
                <Button variant="ghost" size="sm">
                  <Plus /> Add
                </Button>
              }
            />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {openTasks.length > 0
              ? `${openTasks.length} task${openTasks.length === 1 ? "" : "s"} waiting — no rush.`
              : "Everything is done."}
          </p>
          <div className="mt-5">
            <TaskList
              tasks={tasks}
              emptyMessage="Nothing scheduled yet. Add a first task — 'refill prescriptions', or 'call the clinic'."
            />
          </div>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl">Recent observations</h2>
            <AddObservationDialog
              trigger={
                <Button variant="ghost" size="sm">
                  <Plus /> Add
                </Button>
              }
            />
          </div>
          <div className="mt-5">
            {observations.length === 0 ? (
              <EmptyState
                icon={NotebookPen}
                title="Start with one sentence"
                description="The first observation can be tiny — 'enjoyed breakfast on the porch'. Patterns appear over weeks."
                action={
                  <AddObservationDialog
                    trigger={<Button variant="soft">Add an observation</Button>}
                  />
                }
              />
            ) : (
              <ObservationList observations={observations} limit={4} />
            )}
          </div>
          {observations.length > 4 && (
            <Button variant="link" className="mt-4 px-0" asChild>
              <Link to="/journal">
                See the full journal <ArrowRight />
              </Link>
            </Button>
          )}
        </SurfaceCard>
      </div>

      {/* Care overview */}
      <SurfaceCard className="mt-6">
        <h2 className="text-xl">Care overview</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          {observations.length} observation{observations.length === 1 ? "" : "s"} recorded, and{" "}
          {openTasks.length} of {tasks.length} task{tasks.length === 1 ? "" : "s"} still open.
          {observations.length > 0 &&
            ` The most recent note was ${timeLabel(observations[0]!.createdAt)}.`}{" "}
          Every entry stays yours to share.
        </p>
      </SurfaceCard>

      {/* Quick access */}
      <section aria-label="Quick access" className="mt-6 pb-8">
        <h2 className="text-xl">Quick access</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map(({ to, label, icon: Icon, body }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-3xl border border-border bg-surface p-5 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lift"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-seaglass text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="mt-4 font-medium">{label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

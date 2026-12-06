import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarRange, NotebookPen, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import {
  CategoryChip,
  ObservationFormDialog,
  categories,
  timeLabel,
} from "@/components/app/care-widgets";
import { deleteObservation, observationsQuery } from "@/services/care";
import type { Observation, ObservationCategory } from "@/services/care-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Care journal — Cogniscreen" },
      {
        name: "description",
        content: "Record and review everyday observations, with who wrote them and when.",
      },
      { property: "og:title", content: "Care journal — Cogniscreen" },
      { property: "og:description", content: "A calm, searchable care timeline for families." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(observationsQuery),
  component: JournalPage,
});

function dayHeading(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function JournalPage() {
  const { data } = useSuspenseQuery(observationsQuery);
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ObservationCategory | "All">("All");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<Observation | null>(null);
  const [editing, setEditing] = useState<Observation | null>(null);
  const [deleting, setDeleting] = useState<Observation | null>(null);

  const remove = useMutation({
    mutationFn: deleteObservation,
    onSuccess: (next) => {
      queryClient.setQueryData(["observations"], next);
      setDeleting(null);
      setSelected(null);
      toast.success("Observation deleted");
    },
  });

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const fromT = from ? new Date(`${from}T00:00`).getTime() : -Infinity;
    const toT = to ? new Date(`${to}T23:59:59`).getTime() : Infinity;
    return data.filter((o) => {
      if (filter !== "All" && o.category !== filter) return false;
      const t = new Date(o.occurredAt).getTime();
      if (t < fromT || t > toT) return false;
      if (
        needle &&
        ![o.title, o.note, o.context, o.helped, o.author].some((s) =>
          s?.toLowerCase().includes(needle),
        )
      )
        return false;
      return true;
    });
  }, [data, filter, q, from, to]);

  const groups = useMemo(() => {
    const m = new Map<string, Observation[]>();
    for (const o of list) {
      const k = new Date(o.occurredAt).toDateString();
      m.set(k, [...(m.get(k) ?? []), o]);
    }
    return [...m.values()];
  }, [list]);

  const filtersActive = filter !== "All" || q || from || to;
  const clear = () => {
    setFilter("All");
    setQ("");
    setFrom("");
    setTo("");
  };
  const live = selected ? (data.find((o) => o.id === selected.id) ?? null) : null;

  return (
    <>
      <PageHeader
        title="Care journal"
        description="Small notes, in order. Over time they make it easier to describe what you've seen."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/weekly">
                <CalendarRange /> Weekly overview
              </Link>
            </Button>
            <ObservationFormDialog
              trigger={
                <Button size="lg">
                  <Plus /> Add observation
                </Button>
              }
            />
          </>
        }
      />

      <div className="mt-8 space-y-4 rounded-3xl border border-border bg-surface p-4 shadow-soft md:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search notes, context, names…"
              aria-label="Search the journal"
              className="h-11 rounded-xl bg-surface-raised pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="from" className="text-sm text-muted-foreground">
              From
            </Label>
            <Input
              id="from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-11 rounded-xl bg-surface-raised"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="to" className="text-sm text-muted-foreground">
              To
            </Label>
            <Input
              id="to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-11 rounded-xl bg-surface-raised"
            />
          </div>
        </div>
        <div
          role="group"
          aria-label="Filter by category"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        >
          {(["All", ...categories] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                filter === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-surface hover:border-primary",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 flex items-center gap-3 text-sm text-muted-foreground" aria-live="polite">
        Showing {list.length} of {data.length} observation{data.length === 1 ? "" : "s"}
        {filtersActive && (
          <Button variant="link" size="sm" onClick={clear} className="h-auto">
            <X className="size-3.5" /> Clear filters
          </Button>
        )}
      </p>

      <div className="mt-4 pb-10">
        {data.length === 0 ? (
          <EmptyState
            icon={NotebookPen}
            title="Your journal is empty"
            description="Start with one sentence — 'enjoyed breakfast on the porch'. Patterns appear over weeks."
            action={
              <ObservationFormDialog
                trigger={
                  <Button variant="soft">
                    <Plus /> Add observation
                  </Button>
                }
              />
            }
          />
        ) : list.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Nothing matches"
            description="Try a different word, category or date range."
            action={
              <Button variant="soft" onClick={clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="space-y-8">
            {groups.map((g) => (
              <section key={g[0]!.id} aria-label={dayHeading(g[0]!.occurredAt)}>
                <h2 className="eyebrow">{dayHeading(g[0]!.occurredAt)}</h2>
                <ol className="relative mt-3 space-y-3 border-l border-border pl-6">
                  {g.map((o) => (
                    <li key={o.id} className="relative">
                      <span
                        className="absolute -left-[1.85rem] top-5 size-3 rounded-full border-2 border-background bg-primary"
                        aria-hidden
                      />
                      <button
                        type="button"
                        onClick={() => setSelected(o)}
                        className="w-full rounded-2xl border border-border bg-surface p-4 text-left transition-all hover:-translate-y-px hover:border-primary/30 hover:shadow-soft md:p-5"
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <CategoryChip category={o.category} />
                          <span className="font-medium">{o.title}</span>
                          <span className="ml-auto text-sm text-muted-foreground">
                            {new Date(o.occurredAt).toLocaleTimeString(undefined, {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="mt-2 text-[0.95rem] text-muted-foreground">{o.note}</p>
                        {o.context && (
                          <p className="mt-2 text-sm">
                            <span className="text-muted-foreground">Context:</span> {o.context}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-muted-foreground">
                          By {o.author}
                          {o.editedAt ? ` · Edited ${timeLabel(o.editedAt)}` : ""}
                          {o.forAppointment ? " · For appointment" : ""}
                        </p>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        )}
      </div>

      <Sheet open={!!live} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto bg-background sm:max-w-md">
          {live && (
            <>
              <SheetHeader>
                <div>
                  <CategoryChip category={live.category} />
                </div>
                <SheetTitle className="font-display text-2xl">{live.title}</SheetTitle>
                <SheetDescription>
                  {dayHeading(live.occurredAt)},{" "}
                  {new Date(live.occurredAt).toLocaleTimeString(undefined, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </SheetDescription>
              </SheetHeader>
              <dl className="mt-6 space-y-5 px-4">
                <Detail label="What was noticed">{live.note}</Detail>
                {live.context && <Detail label="Context">{live.context}</Detail>}
                {live.helped && <Detail label="What seemed to help">{live.helped}</Detail>}
                <Detail label="Entered by">
                  {live.author} · written {timeLabel(live.createdAt)}
                </Detail>
                {live.editedAt && (
                  <Detail label="Edited">
                    {timeLabel(live.editedAt)}
                    {live.editedBy ? ` by ${live.editedBy}` : ""}
                  </Detail>
                )}
              </dl>
              <div className="mt-8 flex gap-2 px-4 pb-6">
                <Button variant="outline" onClick={() => setEditing(live)}>
                  <Pencil /> Edit
                </Button>
                <Button
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => setDeleting(live)}
                >
                  <Trash2 /> Delete
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <ObservationFormDialog
        observation={editing ?? undefined}
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="rounded-3xl bg-popover">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this observation?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.title}” will be removed from the journal for everyone on the care team.
              This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleting && remove.mutate(deleting.id)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-[0.98rem]">{children}</dd>
    </div>
  );
}

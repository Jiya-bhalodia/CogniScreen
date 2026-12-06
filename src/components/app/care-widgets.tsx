import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { BellRing, CalendarClock, Loader2, Pill, Plus, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  addObservation,
  addTask,
  currentAuthor,
  toggleTask,
  updateObservation,
  updateTask,
  type TaskInput,
} from "@/services/care";
import type {
  Observation,
  ObservationCategory,
  CareTask,
  TaskPriority,
  TaskReminder,
} from "@/services/care-types";
import {
  OBSERVATION_CATEGORIES,
  dueLabel,
  localDateKey,
  taskState,
  type TaskState,
} from "@/lib/care-logic";
import { cn } from "@/lib/utils";

export const categories = OBSERVATION_CATEGORIES;
const dataNote = "Saved in this browser on this device.";

/** Plain-language prompts per category, shown under "What was noticed?". */
const categoryPrompts: Record<ObservationCategory, string> = {
  Memory: "e.g. Asked about lunch plans a few times this morning.",
  Communication: "e.g. Paused to find a word, then carried on.",
  Sleep: "e.g. Woke once around 3am and settled again.",
  Mood: "e.g. Cheerful after the phone call.",
  Appetite: "e.g. Finished breakfast, smaller lunch than usual.",
  "Daily activities": "e.g. Needed a hand choosing clothes today.",
  Confusion: "e.g. Seemed unsure which room we were in for a moment.",
  Other: "Anything else you'd like to remember.",
};

export function CategoryChip({ category }: { category: ObservationCategory }) {
  return (
    <span className="rounded-full bg-seaglass px-2.5 py-0.5 text-xs font-medium text-primary">
      {category}
    </span>
  );
}

const stateStyles: Record<TaskState, string> = {
  Upcoming: "border-border bg-muted text-muted-foreground",
  "Due soon": "border-primary/30 bg-primary-soft text-secondary-foreground",
  Completed: "border-success/30 bg-success/10 text-success",
  Overdue: "border-destructive/30 bg-destructive/10 text-destructive",
};

export function TaskStateBadge({ state }: { state: TaskState }) {
  return (
    <span
      className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", stateStyles[state])}
    >
      {state}
    </span>
  );
}

export function timeLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const day = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (day(d, today)) return `Today, ${time}`;
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (day(d, y)) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${time}`;
}

/** ISO -> value for <input type="datetime-local">. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TaskList({
  tasks,
  emptyMessage = "Nothing scheduled — add a task when one comes up.",
  onSelect,
}: {
  tasks: CareTask[];
  emptyMessage?: string;
  onSelect?: (t: CareTask) => void;
}) {
  const queryClient = useQueryClient();
  const toggle = useMutation({
    mutationFn: toggleTask,
    onSuccess: (next) => queryClient.setQueryData(["care-tasks"], next),
  });

  if (tasks.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface/50 px-5 py-6 text-sm text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="space-y-2.5">
      {tasks.map((t) => {
        const state = taskState(t);
        return (
          <li
            key={t.id}
            className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/30"
          >
            <button
              type="button"
              aria-label={t.done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
              aria-pressed={t.done}
              disabled={toggle.isPending}
              onClick={() => toggle.mutate(t.id)}
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border transition-colors",
                t.done
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input hover:border-primary",
              )}
            >
              {t.done && (
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                  <path
                    d="M3 8.5 6.5 12 13 4.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {onSelect ? (
                  <button
                    type="button"
                    onClick={() => onSelect(t)}
                    className={cn(
                      "text-left font-medium hover:underline",
                      t.done && "text-muted-foreground line-through",
                    )}
                  >
                    {t.title}
                  </button>
                ) : (
                  <p className={cn("font-medium", t.done && "text-muted-foreground line-through")}>
                    {t.title}
                  </p>
                )}
                {t.kind === "medication" && (
                  <Pill className="size-4 text-muted-foreground" aria-label="Medication-related" />
                )}
                {t.priority === "High" && !t.done && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
                    High priority
                  </span>
                )}
              </div>
              {t.note && <p className="mt-0.5 text-sm text-muted-foreground">{t.note}</p>}
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="size-3.5" aria-hidden /> {dueLabel(t.dueDate)} ·{" "}
                  {t.owner}
                </span>
                {t.reminder !== "None" && !t.done && (
                  <span className="inline-flex items-center gap-1">
                    <BellRing className="size-3.5" aria-hidden /> {t.reminder}
                  </span>
                )}
              </p>
            </div>
            <TaskStateBadge state={state} />
          </li>
        );
      })}
    </ul>
  );
}

export function ObservationList({
  observations,
  limit,
  onSelect,
}: {
  observations: Observation[];
  limit?: number;
  onSelect?: (o: Observation) => void;
}) {
  const list = limit ? observations.slice(0, limit) : observations;
  if (list.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface/50 px-5 py-6 text-sm text-muted-foreground">
        No observations yet — the first one can be a single sentence.
      </p>
    );
  }
  return (
    <ol className="space-y-2.5">
      {list.map((o) => (
        <li key={o.id} className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <CategoryChip category={o.category} />
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(o)}
                className="text-left font-medium hover:underline"
              >
                {o.title}
              </button>
            ) : (
              <p className="font-medium">{o.title}</p>
            )}
            <span className="ml-auto text-sm text-muted-foreground">{timeLabel(o.occurredAt)}</span>
          </div>
          <p className="mt-1.5 text-[0.95rem] text-muted-foreground">{o.note}</p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Noted by {o.author}
            {o.editedAt ? " · edited" : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}

const fieldCls = "h-11 rounded-xl bg-surface-raised text-base";
const priorities: TaskPriority[] = ["Low", "Normal", "High"];
const reminders: TaskReminder[] = ["None", "Morning of", "Day before"];

function Pills<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
            value === c
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input hover:border-primary",
          )}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

export function TaskFormDialog({
  trigger,
  task,
  open: openProp,
  onOpenChange,
  onDelete,
}: {
  trigger?: ReactNode;
  task?: CareTask | undefined;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  onDelete?: () => void;
}) {
  const queryClient = useQueryClient();
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (o: boolean) => {
    setOpenState(o);
    onOpenChange?.(o);
  };
  const blank = (): TaskInput => ({
    title: "",
    owner: currentAuthor(),
    dueDate: localDateKey(new Date()),
    priority: "Normal",
    reminder: "None",
    kind: "task",
    note: "",
  });
  const [form, setForm] = useState<TaskInput>(blank);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open)
      setForm(
        task
          ? {
              title: task.title,
              owner: task.owner,
              dueDate: task.dueDate,
              priority: task.priority,
              reminder: task.reminder,
              kind: task.kind,
              note: task.note ?? "",
            }
          : blank(),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task]);

  const save = useMutation({
    mutationFn: (input: TaskInput) => (task ? updateTask(task.id, input) : addTask(input)),
    onSuccess: (next) => {
      queryClient.setQueryData(["care-tasks"], next);
      setOpen(false);
      toast.success(task ? "Task updated" : "Task added", { description: dataNote });
    },
    onError: () => toast.error("Couldn't save the task", { description: "Please try again." }),
  });

  const set = <K extends keyof TaskInput>(k: K, v: TaskInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Give the task a short title.");
      return;
    }
    if (!form.dueDate) {
      setError("Choose a due date.");
      return;
    }
    setError(null);
    save.mutate(form);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto rounded-3xl bg-popover">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {task ? "Edit task" : "Add a care task"}
          </DialogTitle>
          <DialogDescription>
            Keep it small — one clear action someone can pick up.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title" className="text-base">
              Task
            </Label>
            <Input
              id="task-title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Book the dentist"
              maxLength={120}
              className={fieldCls}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="task-owner" className="text-base">
                Assigned to
              </Label>
              <Input
                id="task-owner"
                value={form.owner}
                onChange={(e) => set("owner", e.target.value)}
                maxLength={40}
                className={fieldCls}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-due" className="text-base">
                Due date
              </Label>
              <Input
                id="task-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => set("dueDate", e.target.value)}
                className={fieldCls}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-base">Priority</Label>
            <Pills
              label="Priority"
              value={form.priority}
              options={priorities}
              onChange={(v) => set("priority", v)}
            />
          </div>
          <div className="space-y-2">
            <Label className="text-base">
              Reminder <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Pills
              label="Reminder"
              value={form.reminder}
              options={reminders}
              onChange={(v) => set("reminder", v)}
            />
            {form.reminder !== "None" && (
              <p className="text-xs text-muted-foreground">
                Saved with the task. Notifications aren't connected yet, so no reminder will be
                sent.
              </p>
            )}
          </div>
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
            <div>
              <Label htmlFor="task-med" className="text-base">
                Medication-related
              </Label>
              <p className="mt-0.5 text-sm text-muted-foreground">
                For organising what you've been told. Questions about medicines or doses go to a
                doctor or pharmacist.
              </p>
            </div>
            <Switch
              id="task-med"
              checked={form.kind === "medication"}
              onCheckedChange={(c) => set("kind", c ? "medication" : "task")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-note" className="text-base">
              Note <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="task-note"
              value={form.note ?? ""}
              onChange={(e) => set("note", e.target.value)}
              rows={2}
              maxLength={280}
              className="rounded-xl bg-surface-raised"
              placeholder="Anything helpful for whoever picks this up"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            {task && onDelete && (
              <Button
                type="button"
                variant="ghost"
                className="mr-auto text-destructive"
                onClick={onDelete}
              >
                <Trash2 /> Remove
              </Button>
            )}
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="animate-spin" /> : <Plus />}{" "}
              {task ? "Save changes" : "Add task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddTaskDialog({ trigger }: { trigger: ReactNode }) {
  return <TaskFormDialog trigger={trigger} />;
}

type ObsForm = {
  category: ObservationCategory;
  title: string;
  note: string;
  occurredAt: string;
  context: string;
  helped: string;
  author: string;
  forAppointment: boolean;
};

export function ObservationFormDialog({
  trigger,
  observation,
  open: openProp,
  onOpenChange,
}: {
  trigger?: ReactNode;
  observation?: Observation | undefined;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (o: boolean) => {
    setOpenState(o);
    onOpenChange?.(o);
  };
  const blank = (): ObsForm => ({
    category: "Daily activities",
    title: "",
    note: "",
    occurredAt: toLocalInput(new Date().toISOString()),
    context: "",
    helped: "",
    author: currentAuthor(),
    forAppointment: false,
  });
  const [form, setForm] = useState<ObsForm>(blank);
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (observation) {
      setForm({
        category: observation.category,
        title: observation.title,
        note: observation.note,
        occurredAt: toLocalInput(observation.occurredAt),
        context: observation.context ?? "",
        helped: observation.helped ?? "",
        author: observation.author,
        forAppointment: !!observation.forAppointment,
      });
      setShowMore(!!(observation.context || observation.helped));
    } else {
      setForm(blank());
      setShowMore(false);
    }
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, observation]);

  const save = useMutation({
    mutationFn: (f: ObsForm) => {
      const base = {
        category: f.category,
        title: f.title,
        note: f.note,
        occurredAt: new Date(f.occurredAt).toISOString(),
        context: f.context,
        helped: f.helped,
        forAppointment: f.forAppointment,
      };
      return observation
        ? updateObservation(observation.id, base)
        : addObservation({ ...base, author: f.author });
    },
    onSuccess: (next) => {
      queryClient.setQueryData(["observations"], next);
      setOpen(false);
      toast.success(observation ? "Observation updated" : "Observation saved", {
        description: dataNote,
      });
    },
    onError: () =>
      toast.error("Couldn't save", { description: "Your text is still here — please try again." }),
  });

  const set = <K extends keyof ObsForm>(k: K, v: ObsForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.note.trim()) {
      setError("Add a few words about what you noticed.");
      return;
    }
    if (!form.occurredAt || Number.isNaN(new Date(form.occurredAt).getTime())) {
      setError("Choose roughly when it happened.");
      return;
    }
    setError(null);
    save.mutate(form);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto rounded-3xl bg-popover">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {observation ? "Edit observation" : "Add an observation"}
          </DialogTitle>
          <DialogDescription>
            Plain words are perfect. Only “what was noticed” is needed.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label className="text-base">What is it about?</Label>
            <Pills
              label="Category"
              value={form.category}
              options={categories}
              onChange={(v) => set("category", v)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="obs-note" className="text-base">
              What was noticed?
            </Label>
            <Textarea
              id="obs-note"
              value={form.note}
              onChange={(e) => set("note", e.target.value)}
              rows={3}
              maxLength={800}
              className="rounded-xl bg-surface-raised"
              placeholder={categoryPrompts[form.category]}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="obs-when" className="text-base">
                Roughly when?
              </Label>
              <Input
                id="obs-when"
                type="datetime-local"
                value={form.occurredAt}
                onChange={(e) => set("occurredAt", e.target.value)}
                className={fieldCls}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="obs-author" className="text-base">
                Entered by
              </Label>
              <Input
                id="obs-author"
                value={form.author}
                disabled={!!observation}
                onChange={(e) => set("author", e.target.value)}
                maxLength={40}
                className={fieldCls}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="obs-title" className="text-base">
              Short title <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="obs-title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="We'll use the first few words if left empty"
              maxLength={90}
              className={fieldCls}
            />
          </div>
          {!showMore ? (
            <Button type="button" variant="link" onClick={() => setShowMore(true)}>
              + Add context or what helped
            </Button>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="obs-context" className="text-base">
                  Anything going on around it?{" "}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id="obs-context"
                  value={form.context}
                  onChange={(e) => set("context", e.target.value)}
                  rows={2}
                  maxLength={400}
                  className="rounded-xl bg-surface-raised"
                  placeholder="Changes in routine, a busy day, visitors, a new place…"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="obs-helped" className="text-base">
                  Did anything seem to help?{" "}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Textarea
                  id="obs-helped"
                  value={form.helped}
                  onChange={(e) => set("helped", e.target.value)}
                  rows={2}
                  maxLength={400}
                  className="rounded-xl bg-surface-raised"
                  placeholder="e.g. A quieter room, music, a short walk"
                />
              </div>
            </>
          )}
          <label className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
            <span>
              <span className="font-medium">Bring up at the next appointment</span>
              <span className="block text-sm text-muted-foreground">
                Appears in the weekly overview.
              </span>
            </span>
            <Switch
              checked={form.forAppointment}
              onCheckedChange={(c) => set("forAppointment", c)}
              aria-label="Bring up at the next appointment"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="animate-spin" /> : <Plus />}{" "}
              {observation ? "Save changes" : "Save observation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddObservationDialog({ trigger }: { trigger: ReactNode }) {
  return <ObservationFormDialog trigger={trigger} />;
}

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type MemoryObject } from "@/data/objects";

export function ActivityProgress({
  step,
  label,
  sub = 0,
}: {
  step: number;
  label: string;
  sub?: number;
}) {
  const percent = Math.round(((step - 1 + Math.min(1, Math.max(0, sub))) / 4) * 100);

  return (
    <div className="space-y-2" aria-label={`Step ${step} of 4: ${label}`}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <p className="font-medium text-foreground">Step {step} of 4</p>
        <p className="text-muted-foreground">{label}</p>
      </div>
      <div
        role="progressbar"
        aria-label={`Step ${step} of 4`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function ActivityPanel({
  eyebrow,
  title,
  children,
  actions,
}: {
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section
      className="rounded-lg border border-border bg-card p-5 shadow-sm sm:p-8"
      aria-labelledby="activity-question"
    >
      {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
      <h1
        id="activity-question"
        className="mt-2 font-display text-2xl font-semibold leading-snug text-card-foreground sm:text-3xl"
      >
        {title}
      </h1>
      <div className="mt-7">{children}</div>
      {actions && <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div>}
    </section>
  );
}

export function TimerRing({
  seconds,
  running,
  onDone,
}: {
  seconds: number;
  running: boolean;
  onDone: () => void;
}) {
  const [remaining, setRemaining] = useState(seconds);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!running || remaining <= 0) return;
    const timer = window.setTimeout(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining, running]);

  useEffect(() => {
    if (remaining === 0) doneRef.current();
  }, [remaining]);

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const progress = seconds > 0 ? remaining / seconds : 0;

  return (
    <div
      className="inline-grid size-28 place-items-center"
      role="timer"
      aria-label={`${remaining} seconds remaining`}
    >
      <svg
        viewBox="0 0 100 100"
        className="col-start-1 row-start-1 size-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-muted"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className="text-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span
        className="col-start-1 row-start-1 font-display text-2xl font-semibold tabular-nums text-foreground"
        aria-hidden="true"
      >
        {remaining}
      </span>
    </div>
  );
}

export function ObjectCards({
  items,
  selected = [],
  onToggle,
  reviewed = false,
  targetIds = [],
  disabled = false,
}: {
  items: MemoryObject[];
  selected?: string[];
  onToggle?: (id: string) => void;
  reviewed?: boolean;
  targetIds?: string[];
  disabled?: boolean;
}) {
  return (
    <div
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      role={onToggle ? "group" : undefined}
      aria-label={onToggle ? "Choose objects" : undefined}
    >
      {items.map((item) => {
        const isSelected = selected.includes(item.id);
        const isCorrectSelection = reviewed && isSelected && targetIds.includes(item.id);
        const isMissed = reviewed && !isSelected && targetIds.includes(item.id);
        const isWrong = reviewed && isSelected && !targetIds.includes(item.id);
        const sharedClass =
          "h-auto min-h-28 flex-col gap-2 whitespace-normal rounded-lg border-2 px-2 py-4 text-center";
        const appearance = isCorrectSelection
          ? "border-success bg-secondary text-foreground"
          : isSelected
            ? "border-primary bg-accent text-accent-foreground"
            : "border-border bg-background text-foreground hover:border-primary hover:bg-accent";
        const content = (
          <>
            <span className="text-4xl leading-none" aria-hidden="true">
              {item.emoji}
            </span>
            <span>{item.label}</span>
            {reviewed && isCorrectSelection && (
              <span className="flex items-center gap-1 text-sm">
                <Check className="size-4" aria-hidden="true" />
                Correct
              </span>
            )}
            {isMissed && <span className="text-sm text-muted-foreground">Missed</span>}
            {isWrong && <span className="text-sm text-muted-foreground">Not shown earlier</span>}
          </>
        );

        if (!onToggle) {
          return (
            <div
              key={item.id}
              className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border-2 px-2 py-4 text-center font-medium ${appearance}`}
            >
              {content}
            </div>
          );
        }

        return (
          <Button
            key={item.id}
            type="button"
            variant="outline"
            aria-pressed={isSelected}
            onClick={() => onToggle(item.id)}
            disabled={disabled}
            className={`${sharedClass} ${appearance}`}
          >
            {content}
          </Button>
        );
      })}
    </div>
  );
}

export function SelectionNotice({ message }: { message: string }) {
  const [notice, setNotice] = useState("");
  const timeout = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (timeout.current !== undefined) window.clearTimeout(timeout.current);
    },
    [],
  );

  const show = () => {
    setNotice(message);
    if (timeout.current !== undefined) window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setNotice(""), 3000);
  };

  return (
    <>
      <span className="sr-only" data-show-limit-notice="true" onClick={show} />
      <p className="min-h-5 text-sm text-muted-foreground" role="status" aria-live="polite">
        {notice}
      </p>
    </>
  );
}

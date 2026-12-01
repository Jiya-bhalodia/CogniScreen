import { Progress } from "@/components/ui/progress";

export type ScoreItem = { label: string; value: number | null };

export function ScoreList({ items }: { items: ScoreItem[] }) {
  return (
    <dl className="grid gap-5">
      {items.map((it) => (
        <div key={it.label} className="space-y-2">
          <div className="flex items-baseline justify-between text-lg">
            <dt className="font-medium">{it.label}</dt>
            <dd className="font-display font-semibold tabular-nums">
              {it.value ?? "—"}
              {it.value != null && <span className="text-sm text-muted-foreground"> / 100</span>}
            </dd>
          </div>
          <Progress
            value={it.value ?? 0}
            aria-label={`${it.label}: ${it.value ?? "not yet available"}`}
            className="h-2.5"
          />
        </div>
      ))}
    </dl>
  );
}

export function ScoreRing({ label, value }: { label: string; value: number | null }) {
  const score = value == null ? null : Math.max(0, Math.min(100, Math.round(value)));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = score == null ? circumference : circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-surface-raised p-5 text-center">
      <div className="relative size-32">
        <svg
          viewBox="0 0 104 104"
          className="size-full -rotate-90"
          role="img"
          aria-label={`${label}: ${score ?? "not available"} percent`}
        >
          <circle cx="52" cy="52" r={radius} fill="none" stroke="var(--border)" strokeWidth="8" />
          <circle
            cx="52"
            cy="52"
            r={radius}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-display text-2xl font-semibold tabular-nums">
          {score == null ? "—" : `${score}%`}
        </span>
      </div>
      <p className="font-medium">{label}</p>
    </div>
  );
}

export function BreakdownList({
  items,
}: {
  items: { label: string; value: number | null; detail: string }[];
}) {
  return (
    <div className="space-y-5">
      {items.map((item) => (
        <div key={item.label} className="space-y-2">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-medium">{item.label}</p>
            <p className="font-display font-semibold tabular-nums text-muted-foreground">
              {item.value == null ? "—" : `${Math.round(item.value)}%`}
            </p>
          </div>
          <Progress
            value={item.value ?? 0}
            aria-label={`${item.label}: ${item.value ?? "not available"} percent`}
            className="h-2.5"
          />
          <p className="text-sm text-muted-foreground">{item.detail}</p>
        </div>
      ))}
    </div>
  );
}

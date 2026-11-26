import { Progress } from "@/components/ui/progress";

export function ScoreList({ items }: { items: { label: string; value: number | null }[] }) {
  return (
    <dl className="grid gap-5">
      {items.map((it) => (
        <div key={it.label} className="space-y-2">
          <div className="flex items-baseline justify-between text-lg">
            <dt className="font-medium">{it.label}</dt>
            <dd className="font-display font-semibold tabular-nums">{it.value ?? "—"}{it.value != null && <span className="text-sm text-muted-foreground"> / 100</span>}</dd>
          </div>
          <Progress value={it.value ?? 0} aria-label={`${it.label}: ${it.value ?? "not yet available"}`} className="h-2.5" />
        </div>
      ))}
    </dl>
  );
}

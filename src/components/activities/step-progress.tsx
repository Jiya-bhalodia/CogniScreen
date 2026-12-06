import { Progress } from "@/components/ui/progress";

export function StepProgress({
  step,
  total = 4,
  label,
  sub,
}: {
  step: number;
  total?: number;
  label?: string;
  /** 0-1 progress within this step */ sub?: number;
}) {
  const pct = Math.round(
    ((sub == null ? step : step - 1 + Math.min(1, Math.max(0, sub))) / total) * 100,
  );
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <p className="font-medium text-foreground">
          Step {step} of {total}
        </p>
        {label && <p className="text-muted-foreground">{label}</p>}
      </div>
      <Progress
        value={pct}
        aria-label={`Step ${step} of ${total}, ${pct}% of all activities done`}
        className="h-2.5"
      />
    </div>
  );
}

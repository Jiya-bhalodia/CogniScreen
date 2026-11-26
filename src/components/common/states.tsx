import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function EmptyState({ icon: Icon, title, description, action, className }: {
  icon: LucideIcon; title: string; description: string; action?: ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-3xl border border-dashed border-border bg-surface/50 px-6 py-12 text-center", className)}>
      <span className="grid size-12 place-items-center rounded-2xl bg-seaglass text-primary"><Icon className="size-5" aria-hidden /></span>
      <h3 className="mt-5 text-xl">{title}</h3>
      <p className="mt-2 max-w-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3 rounded-3xl border border-border bg-surface p-6">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-5 w-1/3 rounded-full bg-muted" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-4 rounded-full bg-muted" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

export function SurfaceCard({ className, children, interactive, glass }: { className?: string; children: ReactNode; interactive?: boolean; glass?: boolean }) {
  return (
    <div className={cn(glass ? "glass rounded-[30px] p-8 md:p-10" : "rounded-[28px] border border-border bg-surface p-6 shadow-soft md:p-8",
      interactive && "card-hover", className)}>
      {children}
    </div>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
      <span className="size-1.5 rounded-full bg-sage" aria-hidden /> Demo data
    </span>
  );
}

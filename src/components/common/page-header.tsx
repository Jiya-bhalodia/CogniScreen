import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared page header for the authenticated app. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl min-w-0 wrap-safe">
        <h1 className="font-display text-wrap-balance text-3xl font-semibold tracking-tight md:text-4xl">
          {title}
        </h1>
        {description && <p className="mt-2 wrap-safe text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

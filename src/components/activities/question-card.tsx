import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One question per screen, in large, calm text. */
export function QuestionCard({
  eyebrow,
  question,
  children,
  actions,
  className,
}: {
  eyebrow?: string;
  question: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10",
        className,
      )}
      aria-labelledby="question-text"
    >
      {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
      <h2
        id="question-text"
        className="mt-2 font-display text-2xl font-semibold leading-snug tracking-tight md:text-3xl"
      >
        {question}
      </h2>
      {children && <div className="mt-8">{children}</div>}
      {actions && <div className="mt-8 flex flex-wrap items-center gap-3">{actions}</div>}
    </section>
  );
}

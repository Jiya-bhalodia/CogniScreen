import type { ButtonHTMLAttributes } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function BigChoiceButton({
  selected,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl border-2 px-6 py-4 text-left text-lg font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected
          ? "border-primary bg-primary-soft text-foreground"
          : "border-border bg-surface/60 text-foreground hover:border-primary/50 hover:bg-surface",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span>{children}</span>
      {selected && <Check className="size-5 shrink-0 text-primary" aria-hidden />}
    </button>
  );
}

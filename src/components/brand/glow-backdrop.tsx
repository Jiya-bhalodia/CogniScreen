import { cn } from "@/lib/utils";

/** Signature atmospheric glow: a slowly shifting aurora of violet, lavender and lilac with a blush highlight. */
export function GlowBackdrop({
  className,
  intensity = "full",
}: {
  className?: string;
  intensity?: "full" | "subtle";
}) {
  const o = intensity === "full" ? "opacity-100" : "opacity-60";
  return (
    <div aria-hidden className={cn("glow-field", o, className)}>
      <div className="aurora" />
      <div
        className="glow-orb"
        style={{
          width: "46rem",
          height: "46rem",
          top: "-18rem",
          left: "-12rem",
          background: "var(--glow-3)",
        }}
      />
      <div
        className="glow-orb"
        style={{
          width: "38rem",
          height: "38rem",
          top: "-6rem",
          right: "-10rem",
          background: "var(--glow-1)",
          animationDelay: "-6s",
        }}
      />
      <div
        className="glow-orb"
        style={{
          width: "30rem",
          height: "30rem",
          bottom: "-14rem",
          left: "28%",
          background: "var(--glow-2)",
          animationDelay: "-12s",
        }}
      />
      <div
        className="glow-orb"
        style={{
          width: "18rem",
          height: "18rem",
          top: "30%",
          left: "45%",
          background: "var(--glow-4)",
          animationDelay: "-3s",
        }}
      />
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight",
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <circle cx="13" cy="16" r="9" fill="none" stroke="var(--primary)" strokeWidth="2" />
        <circle cx="19" cy="16" r="9" fill="none" stroke="var(--sage)" strokeWidth="2" />
        <circle cx="16" cy="16" r="2.4" fill="var(--primary)" />
      </svg>
      Cogniscreen
    </span>
  );
}

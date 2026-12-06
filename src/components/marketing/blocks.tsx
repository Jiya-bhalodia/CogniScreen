import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";
import { Reveal } from "@/components/common/reveal";

/** Splits a plain-string headline into words that cascade in subtly; other nodes pass through. */
export function RevealText({ children }: { children: ReactNode }) {
  if (typeof children !== "string") return <>{children}</>;
  const words = children.split(" ");
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <span key={i}>
            <span className="reveal-word" style={{ ["--i" as string]: i }}>
              {w}
            </span>
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    </>
  );
}

/** Calm section intro: eyebrow, big heading, one supporting line. */
export function SectionIntro({
  eyebrow,
  title,
  children,
  center,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <Reveal className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-4 text-4xl md:text-[3.25rem] md:leading-[1.08]">
        <RevealText>{title}</RevealText>
      </h2>
      {children && <div className="mt-6 text-lg text-muted-foreground">{children}</div>}
    </Reveal>
  );
}

/** Large rounded feature container: text on one side, a product-style visual on the other. */
export function FeatureBlock({
  eyebrow,
  title,
  children,
  visual,
  reverse,
  tone = "aura",
  id,
}: {
  eyebrow?: string;
  title: ReactNode;
  children: ReactNode;
  visual: ReactNode;
  reverse?: boolean;
  tone?: "aura" | "lilac";
  id?: string;
}) {
  return (
    <section id={id} className="container-page py-10 md:py-14">
      <Reveal>
        <div
          className={cn(
            "feature-shell relative overflow-hidden rounded-[32px] border border-glass-border",
            tone === "lilac" ? "bg-primary-soft/60" : "bg-surface/60",
          )}
        >
          {tone === "aura" && <GlowBackdrop intensity="subtle" />}
          <div
            className={cn(
              "relative grid items-center gap-14 p-8 md:p-14 lg:grid-cols-2 lg:gap-20 lg:p-20",
            )}
          >
            <div className={cn(reverse && "lg:order-2")}>
              {eyebrow && <p className="eyebrow">{eyebrow}</p>}
              <h2 className="mt-4 text-3xl md:text-[2.75rem] md:leading-[1.1]">
                <RevealText>{title}</RevealText>
              </h2>
              <div className="mt-6 text-lg text-muted-foreground">{children}</div>
            </div>
            <div className={cn("relative", reverse && "lg:order-1")}>{visual}</div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** Product-style panel with small glass cards floating over its edges at different depths. */
export function ProductVisual({
  children,
  floats = [],
}: {
  children: ReactNode;
  floats?: { content: ReactNode; className: string; depth?: 1 | 2 | 3 }[];
}) {
  return (
    <div className="relative mx-auto w-full max-w-lg px-4 py-10">
      <div className="relative rounded-3xl border border-glass-border bg-popover/85 p-6 shadow-lift backdrop-blur-xl md:p-8">
        {children}
      </div>
      {floats.map((f, i) => (
        <div
          key={i}
          aria-hidden
          className={cn(
            "parallax-soft glass animate-float-card absolute rounded-2xl px-4 py-3 text-sm",
            f.depth === 3
              ? "z-30 shadow-glow"
              : f.depth === 2
                ? "z-20"
                : "z-10 scale-95 opacity-90",
            f.className,
          )}
          style={{ animationDelay: `${-i * 2.7}s` }}
        >
          {f.content}
        </div>
      ))}
    </div>
  );
}

export function IconCircle({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-full bg-lavender/30 text-primary ring-1 ring-lavender/40",
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

/** Rounded lilac bento card with an icon circle and a sliding arrow. */
export function BentoCard({
  icon,
  title,
  children,
  className,
  to,
  hash,
  cta,
  aura,
}: {
  aura?: boolean;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  className?: string;
  to?: string;
  hash?: string;
  cta?: string;
}) {
  const inner = (
    <>
      {aura && <GlowBackdrop intensity="subtle" />}
      <span className="relative">
        <IconCircle icon={icon} />
      </span>
      <h3 className="relative mt-8 text-2xl">{title}</h3>
      <div className="relative mt-3 text-muted-foreground">{children}</div>
      {to && (
        <span className="relative mt-auto inline-flex items-center gap-2 pt-8 text-sm font-medium text-primary">
          {cta ?? "Learn more"}{" "}
          <ArrowRight
            className="size-4 transition-transform duration-250 group-hover:translate-x-1.5"
            aria-hidden
          />
        </span>
      )}
    </>
  );
  const cls = cn(
    "bento-card group relative flex h-full flex-col overflow-hidden rounded-[32px] border border-glass-border bg-primary-soft/55 p-8 card-hover md:p-10",
    className,
  );
  return to ? (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Link to={to as any} {...(hash ? { hash } : {})} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Numbered step flow with a thin lavender line that draws itself on scroll. */
export function StepFlow({
  steps,
}: {
  steps: readonly { n: string; title: string; body: string }[];
}) {
  const ref = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState<number>(-1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.7 - r.top) / r.height;
      setProgress(Math.max(0, Math.min(1, p)));
      const items = Array.from(el.querySelectorAll<HTMLElement>("[data-step]"));
      let a = -1;
      items.forEach((it, i) => {
        if (it.getBoundingClientRect().top < vh * 0.72) a = i;
      });
      setActive(a);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <ol ref={ref} className="relative mx-auto mt-20 max-w-3xl">
      <span aria-hidden className="absolute left-7 top-7 bottom-7 w-px bg-border" />
      <span
        aria-hidden
        className="absolute left-7 top-7 bottom-7 w-px origin-top bg-gradient-to-b from-primary via-lavender to-lilac transition-transform duration-200 ease-out"
        style={{ transform: `scaleY(${progress})` }}
      />
      {steps.map((s, i) => (
        <li key={s.n} data-step className="relative flex gap-8 pb-16 last:pb-0">
          <span
            className={cn(
              "relative z-10 grid size-14 shrink-0 place-items-center rounded-full border font-display text-lg font-semibold transition-all duration-700",
              i <= active
                ? "border-primary/40 bg-primary-soft text-primary shadow-glow"
                : "border-border bg-surface text-muted-foreground",
            )}
          >
            {s.n}
          </span>
          <div
            className={cn(
              "pt-2.5 transition-all duration-700",
              i <= active ? "opacity-100" : "opacity-60",
            )}
          >
            <h3 className="text-2xl">{s.title}</h3>
            <p className="mt-3 max-w-lg text-lg text-muted-foreground">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Centered closing call-to-action band with an aura gradient. */
export function CtaBand({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  children?: ReactNode;
  action: ReactNode;
}) {
  return (
    <section className="container-page py-24 md:py-32">
      <Reveal>
        <div className="relative overflow-hidden rounded-[32px] border border-glass-border bg-surface/50 px-6 py-24 text-center md:py-32 grain">
          <GlowBackdrop />
          <div className="relative mx-auto max-w-2xl">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 className="mt-4 text-4xl md:text-5xl">
              <RevealText>{title}</RevealText>
            </h2>
            {children && (
              <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">{children}</p>
            )}
            <div className="mt-10 flex justify-center">{action}</div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

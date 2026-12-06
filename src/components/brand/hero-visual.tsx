import { useEffect, useRef, useState } from "react";
import { Activity, Brain, CalendarDays, Mic, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const SCORE = 82;
const CIRCUMFERENCE = 2 * Math.PI * 42;

function motionReduced() {
  return (
    typeof document !== "undefined" &&
    (document.documentElement.classList.contains("reduce-motion") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

/** A quiet product preview that shows the shape of Cogniscreen at a glance. */
export function HeroVisual({ className }: { className?: string }) {
  const previewRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const targetTilt = useRef({ x: 0, y: 0 });
  const currentTilt = useRef({ x: 0, y: 0 });
  const [entered, setEntered] = useState(false);
  const [score, setScore] = useState(motionReduced() ? SCORE : 0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const el = previewRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!entered) return;
    if (motionReduced()) {
      setScore(SCORE);
      return;
    }
    let start = 0;
    let raf = 0;
    const animate = (time: number) => {
      if (!start) start = time;
      const progress = Math.min(1, (time - start) / 850);
      const eased = 1 - Math.pow(1 - progress, 3);
      setScore(Math.round(SCORE * eased));
      if (progress < 1) raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [entered]);

  useEffect(() => {
    const el = previewRef.current;
    if (!el || typeof window === "undefined") return;
    const pointerFine = window.matchMedia("(pointer: fine)");
    const reduced = () => motionReduced();
    const onMove = (event: PointerEvent) => {
      if (!pointerFine.matches || reduced()) return;
      const rect = el.getBoundingClientRect();
      targetTilt.current = {
        x: ((event.clientY - rect.top) / rect.height - 0.5) * -6,
        y: ((event.clientX - rect.left) / rect.width - 0.5) * 6,
      };
      if (!frameRef.current) frameRef.current = requestAnimationFrame(smoothTilt);
    };
    const onLeave = () => {
      targetTilt.current = { x: 0, y: 0 };
      if (!frameRef.current) frameRef.current = requestAnimationFrame(smoothTilt);
    };
    const onPointerChange = () => {
      if (!pointerFine.matches || reduced()) onLeave();
    };
    const smoothTilt = () => {
      frameRef.current = null;
      currentTilt.current.x += (targetTilt.current.x - currentTilt.current.x) * 0.12;
      currentTilt.current.y += (targetTilt.current.y - currentTilt.current.y) * 0.12;
      setTilt({ ...currentTilt.current });
      if (
        Math.abs(currentTilt.current.x - targetTilt.current.x) > 0.02 ||
        Math.abs(currentTilt.current.y - targetTilt.current.y) > 0.02
      )
        frameRef.current = requestAnimationFrame(smoothTilt);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    pointerFine.addEventListener?.("change", onPointerChange);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      pointerFine.removeEventListener?.("change", onPointerChange);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const offset = CIRCUMFERENCE - (CIRCUMFERENCE * score) / 100;
  return (
    <div
      ref={previewRef}
      className={cn(
        "relative mx-auto w-full max-w-xl px-1 py-5 [perspective:1200px] sm:px-4 sm:py-10",
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-4 rounded-[40%] bg-[radial-gradient(circle_at_60%_35%,color-mix(in_oklab,var(--lavender)_32%,transparent),transparent_62%)] opacity-80 blur-3xl"
      />
      <div
        className="relative overflow-hidden rounded-[26px] border border-glass-border bg-popover/85 shadow-lift backdrop-blur-xl transition-transform duration-300 ease-out dark:bg-surface/80 motion-reduce:transition-none"
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
        role="img"
        aria-label="Cogniscreen results view showing a score of 82 percent, three activity bars, and recent entries"
      >
        <div className="flex items-center gap-2 border-b border-border/70 bg-muted/40 px-4 py-3 sm:px-5">
          <span className="size-2.5 rounded-full bg-primary/50" />
          <span className="size-2.5 rounded-full bg-lavender/70" />
          <span className="size-2.5 rounded-full bg-sage/70" />
          <span className="ml-2 text-xs font-medium text-muted-foreground">Your activities</span>
        </div>
        <div className="grid gap-6 p-5 sm:grid-cols-[0.85fr_1.15fr] sm:p-7">
          <div className="flex flex-col items-center justify-center rounded-3xl bg-primary-soft/55 p-5 text-center">
            <div className="relative size-36 sm:size-40">
              <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity=".14"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="8"
                  className="text-primary transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={offset}
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div>
                  <p className="font-display text-3xl font-semibold text-foreground">{score}%</p>
                  <p className="text-xs text-muted-foreground">today</p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm font-medium">A view over time</p>
            <p className="mt-1 text-xs text-muted-foreground">Three calm activities</p>
          </div>
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <p className="font-display text-lg font-semibold">Activity overview</p>
                <Activity className="size-4 text-primary" aria-hidden />
              </div>
              <div className="mt-5 space-y-4">
                <DomainBar icon={Brain} label="Thinking" value={78} />
                <DomainBar icon={Sparkles} label="Memory" value={86} />
                <DomainBar icon={Mic} label="Speaking" value={81} />
              </div>
            </div>
            <div className="border-t border-border/70 pt-4">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden />
                Recent entries
              </div>
              <div className="mt-3 space-y-3">
                <TimelineEntry date="Today" text="Morning activity completed" />
                <TimelineEntry date="Yesterday" text="Care journal updated" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DomainBar({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Brain;
  label: string;
  value: number;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Icon className="size-3.5 text-primary" aria-hidden />
          {label}
        </span>
        <span className="font-medium text-foreground">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <span
          className="block h-full rounded-full bg-gradient-to-r from-primary to-lavender transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function TimelineEntry({ date, text }: { date: string; text: string }) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="size-2 rounded-full bg-primary/70" aria-hidden />
      <span className="text-muted-foreground">{date}</span>
      <span className="truncate text-foreground/80">{text}</span>
    </div>
  );
}

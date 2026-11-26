import { Compass, NotebookPen, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Original abstract hero composition: layered translucent light, drifting
 * organic forms and soft concentric rings — a quiet "field of connection"
 * rather than a stock image. Pure CSS + SVG, no heavy assets.
 */
export function HeroVisual({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative mx-auto aspect-square w-full max-w-xl select-none", className)}>
      {/* Soft luminous orbs */}
      <div className="glow-orb" style={{ width: "26rem", height: "26rem", top: "-8%", right: "-6%", background: "var(--glow-1)" }} />
      <div className="glow-orb" style={{ width: "20rem", height: "20rem", bottom: "-12%", left: "-8%", background: "var(--glow-2)", animationDelay: "-9s" }} />
      <div className="glow-orb" style={{ width: "14rem", height: "14rem", top: "30%", left: "34%", background: "var(--glow-3)", animationDelay: "-5s" }} />

      {/* Translucent organic layers */}
      <div
        className="blob"
        style={{ width: "56%", height: "56%", top: "4%", left: "16%", background: "linear-gradient(140deg, color-mix(in oklab, var(--sage) 45%, transparent), transparent 75%)", animationDelay: "-6s" }}
      />
      <div
        className="blob"
        style={{ width: "44%", height: "44%", bottom: "2%", right: "2%", background: "linear-gradient(160deg, color-mix(in oklab, var(--seaglass) 55%, transparent), transparent 70%)", animationDelay: "-13s" }}
      />
      <div
        className="blob"
        style={{ width: "32%", height: "32%", top: "42%", right: "20%", background: "linear-gradient(120deg, color-mix(in oklab, var(--mist) 65%, transparent), transparent 70%)", animationDelay: "-2s" }}
      />

      {/* Delicate concentric rings */}
      <div className="glow-ring size-72" style={{ top: "4%", left: "8%" }} />
      <div className="glow-ring size-44" style={{ bottom: "10%", right: "10%" }} />
      <div className="glow-ring size-[34rem] opacity-60" style={{ top: "12%", left: "22%" }} />

      {/* Connection mark: three linked points */}
      <svg viewBox="0 0 120 120" className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 opacity-70 md:size-28">
        <line x1="30" y1="78" x2="60" y2="34" stroke="var(--primary)" strokeWidth="1.5" opacity="0.55" />
        <line x1="60" y1="34" x2="94" y2="70" stroke="var(--sage)" strokeWidth="1.5" opacity="0.7" />
        <line x1="30" y1="78" x2="94" y2="70" stroke="var(--primary)" strokeWidth="1.5" opacity="0.25" />
        <circle cx="60" cy="34" r="7" fill="var(--primary)" />
        <circle cx="30" cy="78" r="5" fill="var(--sage)" />
        <circle cx="94" cy="70" r="5" fill="var(--primary)" opacity="0.55" />
      </svg>

      {/* Floating glass cards (decorative) */}
      <div className="parallax-soft glass animate-float-card absolute left-[2%] top-[14%] w-56 rounded-3xl p-4" style={{ animationDelay: "-1s" }}>
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-lavender/30 text-primary"><Sparkles className="size-4" /></span>
          <div><p className="text-sm font-semibold text-foreground">Observations</p><p className="text-xs text-muted-foreground">Gathered gently over weeks</p></div>
        </div>
        <div className="mt-4 flex h-10 items-end gap-1.5">
          {[40, 65, 50, 80, 60, 90, 70].map((h, i) => <span key={i} className="flex-1 rounded-full bg-lavender/60" style={{ height: `${h}%` }} />)}
        </div>
      </div>
      <div className="parallax-soft glass animate-float-card absolute right-[0%] top-[44%] w-60 rounded-3xl p-4" style={{ animationDelay: "-4s" }}>
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-lavender/30 text-primary"><NotebookPen className="size-4" /></span>
          <div><p className="text-sm font-semibold text-foreground">Shared notes</p><p className="text-xs text-muted-foreground">With everyone who helps</p></div>
        </div>
        <div className="mt-3 space-y-1.5"><span className="block h-1.5 w-full rounded-full bg-lilac" /><span className="block h-1.5 w-3/4 rounded-full bg-lilac" /></div>
      </div>
      <div className="parallax-soft glass animate-float-card absolute bottom-[6%] left-[14%] w-52 rounded-3xl p-4" style={{ animationDelay: "-7s" }}>
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-full bg-lavender/30 text-primary"><Compass className="size-4" /></span>
          <div><p className="text-sm font-semibold text-foreground">Guidance</p><p className="text-xs text-muted-foreground">Plain-language resources</p></div>
        </div>
      </div>
    </div>
  );
}

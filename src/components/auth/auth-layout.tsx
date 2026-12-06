import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const dots = [
  { l: "18%", t: "22%", d: "0s", s: 4 },
  { l: "72%", t: "14%", d: "-6s", s: 3 },
  { l: "40%", t: "48%", d: "-12s", s: 5 },
  { l: "82%", t: "58%", d: "-3s", s: 3 },
  { l: "26%", t: "70%", d: "-9s", s: 4 },
  { l: "60%", t: "34%", d: "-15s", s: 3 },
];

/** Shared natural-flow auth layout: inset photo + one card on the page aura. */
export function AuthLayout({
  children,
  illustration,
}: {
  children: ReactNode;
  illustration?: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLDivElement>(null);

  // Desktop-only, very subtle mouse parallax (max ~10px); off on touch and reduced motion.
  useEffect(() => {
    const el = panel.current,
      im = img.current;
    if (!el || !im) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduce-motion");
    if (!fine || reduce) return;
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      raf = 0;
    const loop = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      im.style.transform = `scale(1.04) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: MouseEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * -20;
      ty = (e.clientY / window.innerHeight - 0.5) * -20;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="auth-shell relative">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="aurora opacity-80" />
        {dots.map((d, i) => (
          <span
            key={i}
            className="auth-dot auth-dot-soft"
            style={{ left: d.t, top: d.l, width: d.s, height: d.s, animationDelay: d.d }}
          />
        ))}
      </div>
      <div className="auth-back-row relative z-10">
        <Button asChild variant="outline" size="sm" className="auth-back-pill">
          <Link to="/">
            <ArrowLeft className="size-4" aria-hidden /> Back to home
          </Link>
        </Button>
      </div>
      <div className="auth-columns relative z-10">
        {/* Illustration panel */}
        <div ref={panel} className="auth-photo-panel relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {dots.map((d, i) => (
              <span
                key={i}
                className="auth-dot"
                style={{ left: d.l, top: d.t, width: d.s, height: d.s, animationDelay: d.d }}
              />
            ))}
          </div>
          <div
            ref={img}
            className="auth-illustration-card relative z-10 mx-auto mt-10 w-[min(72%,22rem)]"
          >
            {illustration}
          </div>
          <span className="auth-illustration-pill auth-illustration-pill-one">Care journal</span>
          <span className="auth-illustration-pill auth-illustration-pill-two">
            Shared with family
          </span>
          <div className="auth-photo-note absolute bottom-6 left-6">
            <p>Your notes, routines and guidance, all in one place.</p>
          </div>
        </div>

        {/* Form side */}
        <div className="auth-form-side relative" data-lenis-prevent>
          <div className="auth-scroll">
            <div className="auth-card">{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Thin one-line footer shown on auth pages instead of the full site footer. */
export function AuthFooterLine() {
  return (
    <footer className="auth-footer-line grid gap-2 px-6 text-sm text-muted-foreground sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <p>© 2026 Cogniscreen</p>
      <nav aria-label="Footer" className="flex gap-5">
        <Link
          to="/accessibility"
          className="hover:text-foreground hover:underline underline-offset-4"
        >
          Accessibility
        </Link>
        <Link to="/privacy" className="hover:text-foreground hover:underline underline-offset-4">
          Privacy
        </Link>
        <Link to="/contact" className="hover:text-foreground hover:underline underline-offset-4">
          Contact
        </Link>
      </nav>
    </footer>
  );
}

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "./glow-backdrop";

const SEEN_KEY = "cogniscreen-intro-seen";
const INTRO_MS = 2900;

type Orb = {
  size: string;
  color: string;
  delay: string;
  top?: string;
  left?: string;
  right?: string;
  bottom?: string;
};

/** Softly blurred luminous forms that come into focus, blending violet, lavender,
 *  lilac and a blush highlight. */
const orbs: Orb[] = [
  { size: "54vmax", top: "-20vmax", left: "-16vmax", color: "var(--glow-3)", delay: "0s" },
  { size: "46vmax", top: "12vmax", right: "-18vmax", color: "var(--glow-1)", delay: "0.3s" },
  { size: "42vmax", bottom: "-18vmax", left: "16vw", color: "var(--glow-2)", delay: "0.6s" },
  { size: "26vmax", top: "28vh", right: "30vw", color: "var(--glow-4)", delay: "0.9s" },
];

/**
 * Immersive opening: a gentle field of light comes into focus around the
 * wordmark, then settles into the page. Plays once per browsing session,
 * offers a skip control, and is skipped entirely when the user prefers
 * reduced motion. The overlay never captures the pointer, so the page
 * underneath stays usable.
 */
export function IntroVeil() {
  const [show, setShow] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      return;
    }
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduce-motion")
    )
      return;
    setShow(true);
    timer.current = window.setTimeout(() => setShow(false), INTRO_MS);
    return () => window.clearTimeout(timer.current);
  }, []);

  const skip = () => {
    window.clearTimeout(timer.current);
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* storage unavailable */
    }
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden bg-background animate-intro-out">
      {orbs.map((o, i) => (
        <div
          key={i}
          aria-hidden
          className="absolute animate-intro-bloom"
          style={{
            width: o.size,
            height: o.size,
            top: o.top,
            left: o.left,
            right: o.right,
            bottom: o.bottom,
            animationDelay: o.delay,
          }}
        >
          <div
            className="size-full rounded-full"
            style={{
              background: `radial-gradient(circle, ${o.color}, transparent 70%)`,
              filter: "blur(40px)",
            }}
          />
        </div>
      ))}
      <div className="relative grid h-full place-items-center">
        <Logo className="animate-intro-word text-4xl md:text-6xl [&>svg]:size-11 md:[&>svg]:size-14" />
      </div>
      <div className="pointer-events-auto absolute bottom-6 right-6">
        <Button variant="outline" size="sm" className="rounded-full bg-surface/70" onClick={skip}>
          Skip intro
        </Button>
      </div>
    </div>
  );
}

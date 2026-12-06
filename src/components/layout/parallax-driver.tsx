import { useEffect } from "react";

/**
 * Drives the shared soft parallax: sets --parallax (px, clamped to ±20 in CSS)
 * on aura gradients (.glow-field) and floating glass cards (.parallax-soft).
 * Never touches text. Off when reduced motion is preferred.
 */
export function ParallaxDriver() {
  useEffect(() => {
    const root = document.documentElement;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      root.classList.contains("reduce-motion")
    )
      return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>(".glow-field, .parallax-soft").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const offset = (r.top + r.height / 2 - vh / 2) * -0.04;
        el.style.setProperty("--parallax", offset.toFixed(1));
      });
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
  return null;
}

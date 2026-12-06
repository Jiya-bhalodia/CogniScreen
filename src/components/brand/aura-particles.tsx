import { useEffect, useRef } from "react";

/**
 * Tiny, slow, twinkling lavender/lilac dots drawn on one fixed canvas behind
 * all content (z-0, pointer-events none, low opacity) so text stays readable.
 * Off entirely when the user prefers reduced motion.
 */
export function AuraParticles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduce-motion")
    )
      return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0,
      h = 0,
      raf = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const count = w < 768 ? 40 : 60;
    const dots = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 0.6,
      vx: (Math.random() - 0.5) * 0.08,
      vy: -0.03 - Math.random() * 0.07,
      a: 0.25 + Math.random() * 0.25,
      p: Math.random() * Math.PI * 2,
      tone: Math.random() > 0.5 ? 1 : 2,
    }));
    const colors = () => {
      const s = getComputedStyle(document.documentElement);
      return {
        1: s.getPropertyValue("--particle-1").trim(),
        2: s.getPropertyValue("--particle-2").trim(),
      } as Record<number, string>;
    };
    let c = colors();
    const obs = new MutationObserver(() => (c = colors()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const tick = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.y < -5) {
          d.y = h + 5;
          d.x = Math.random() * w;
        }
        if (d.x < -5) d.x = w + 5;
        else if (d.x > w + 5) d.x = -5;
        ctx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(t / 1400 + d.p));
        ctx.fillStyle = c[d.tone] ?? "transparent";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[1] opacity-70" />
  );
}

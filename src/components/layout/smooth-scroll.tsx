import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import type Lenis from "lenis";

let lenis: Lenis | null = null;

/**
 * Buttery inertial scrolling (Lenis) for wheel and touchpad. Keyboard,
 * screen readers and focus moves keep native scroll; same-page anchor links
 * glide to their target. Disabled when the user prefers reduced motion.
 */
export function SmoothScroll() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const root = document.documentElement;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      root.classList.contains("reduce-motion")
    )
      return;
    let raf = 0;
    let cancelled = false;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.(
        "a[href*='#']",
      ) as HTMLAnchorElement | null;
      if (!a || !lenis || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.href, window.location.href);
      if (url.pathname !== window.location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      history.pushState(null, "", url.hash);
      lenis.scrollTo(target, { offset: -88, duration: 1.4 });
      target.setAttribute("tabindex", target.getAttribute("tabindex") ?? "-1");
      target.focus({ preventScroll: true });
    };
    void import("lenis").then(({ default: L }) => {
      if (cancelled) return;
      lenis = new L({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
      const loop = (t: number) => {
        lenis?.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    document.addEventListener("click", onClick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      document.removeEventListener("click", onClick);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true });
  }, [pathname]);

  return null;
}

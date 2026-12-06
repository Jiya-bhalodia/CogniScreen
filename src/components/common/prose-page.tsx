import type { ReactNode } from "react";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";

/** Shared shell for plain informational marketing pages (privacy, accessibility, contact). */
export function ProsePage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <>
      <section className="relative overflow-hidden">
        <GlowBackdrop intensity="subtle" />
        <div className="container-page relative py-24 md:py-32">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-4xl md:text-5xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{intro}</p>
        </div>
      </section>
      <div className="container-page max-w-3xl space-y-14 pb-32 [&_h2]:text-2xl [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-foreground/90 [&_li]:mt-2 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </>
  );
}

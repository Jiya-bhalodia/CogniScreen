import { createFileRoute, Link } from "@tanstack/react-router";
import { HeartHandshake, Leaf, MessageCircle, ShieldCheck } from "lucide-react";
import { BentoCard, CtaBand } from "@/components/marketing/blocks";
import { Button } from "@/components/ui/button";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";
import { Reveal } from "@/components/common/reveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "About — Cogniscreen" },
      {
        name: "description",
        content: "Why we're building a calmer way to follow cognitive health, together.",
      },
      { property: "og:title", content: "About — Cogniscreen" },
      {
        property: "og:description",
        content: "Why we're building a calmer way to follow cognitive health, together.",
      },
    ],
  }),
  component: AboutPage,
});

const principles = [
  {
    title: "Support, not replace",
    body: "Cogniscreen is built to stand beside families and healthcare professionals — never to diagnose or take their place.",
  },
  {
    title: "Calm over alarm",
    body: "No red flags, no fear-based nudges. Information is presented the way a thoughtful friend would share it.",
  },
  {
    title: "Plain language",
    body: "Every screen and every resource is written to be understood — at any age, on any day, with any amount of energy.",
  },
] as const;

function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <GlowBackdrop intensity="subtle" />
        <div className="container-page relative py-28 md:py-40">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">About</p>
            <h1 className="mt-4 text-4xl md:text-6xl">Calm tools for a difficult season.</h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Cogniscreen began with a simple observation: families navigating cognitive health hold
              enormous amounts of information — and almost nowhere to put it. We're building the
              gentle place where observations, care coordination and trusted guidance can live
              together.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="container-page py-16 md:py-24">
        <div className="grid gap-6 md:grid-cols-3">
          {principles.map(({ title, body }, i) => (
            <Reveal key={title} delay={i * 100}>
              <BentoCard icon={[HeartHandshake, Leaf, MessageCircle][i] ?? Leaf} title={title}>
                <p>{body}</p>
              </BentoCard>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-page py-12">
        <Reveal>
          <div className="flex max-w-2xl items-start gap-3 rounded-[28px] border border-glass-border bg-seaglass/50 p-8">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <p className="text-sm text-muted-foreground">
              Cogniscreen offers cognitive activities and tracks your own results over time. It does
              not diagnose or replace a doctor.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to="/sign-in">Get started</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/caregivers">For caregivers</Link>
            </Button>
          </div>
        </Reveal>
      </section>

      <CtaBand
        title="Calm tools for a difficult season."
        action={
          <Button size="lg" variant="glow" asChild>
            <Link to="/sign-in">Get started</Link>
          </Button>
        }
      />
    </>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, HeartHandshake, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";
import { Reveal } from "@/components/common/reveal";
import { BentoCard, CtaBand } from "@/components/marketing/blocks";

export const Route = createFileRoute("/caregivers")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "For caregivers — Cogniscreen" },
      {
        name: "description",
        content: "Share the load of caring: notes, routines and handovers in one calm place.",
      },
      { property: "og:title", content: "For caregivers — Cogniscreen" },
      {
        property: "og:description",
        content: "Share the load of caring: notes, routines and handovers in one calm place.",
      },
    ],
  }),
  component: CaregiversPage,
});

const supports = [
  {
    icon: NotebookPen,
    title: "Keep daily notes",
    body: "Observations, moods and small wins — written in the moment, without pressure to be complete.",
  },
  {
    icon: HeartHandshake,
    title: "Share the load",
    body: "Tasks and routines visible to everyone who helps, so coordination stops depending on memory.",
  },
  {
    icon: CalendarClock,
    title: "Hand over with confidence",
    body: "A clear, readable summary for the next carer, the next visit, or the next appointment.",
  },
] as const;

function CaregiversPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <GlowBackdrop intensity="subtle" />
        <div className="container-page relative py-28 md:py-40">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">For caregivers</p>
            <h1 className="mt-4 text-4xl md:text-6xl">
              Caring shouldn't mean carrying everything alone.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Whether you live with the person you care for or check in from afar, Cogniscreen gives
              you one calm place to keep what matters — and to hand it over when someone else steps
              in.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link to="/sign-in">Get started</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/" hash="how-it-works">
                  See how it works
                </Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="container-page py-16 md:py-24">
        <div className="grid gap-6 md:grid-cols-6 md:auto-rows-fr">
          {supports.map(({ icon, title, body }, i) => (
            <Reveal
              key={title}
              delay={i * 100}
              className={i === 0 ? "md:col-span-4 md:row-span-2" : "md:col-span-2"}
            >
              <BentoCard
                icon={icon}
                title={title}
                to="/sign-in"
                cta="Get started"
                aura={i === 0}
                className={i === 0 ? "md:justify-end md:p-14" : ""}
              >
                <p className={i === 0 ? "max-w-md text-lg" : ""}>{body}</p>
              </BentoCard>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-page py-12">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] bg-ink-gradient px-8 py-16 text-ink-foreground md:px-14 dark:text-foreground">
            <GlowBackdrop intensity="subtle" />
            <div className="relative max-w-2xl">
              <h2 className="text-3xl md:text-4xl">Support — never replace — professional care.</h2>
              <p className="mt-4 text-lg opacity-80">
                Cogniscreen helps you organise and share what you notice. It doesn't diagnose, and
                the guidance you'll find is written to prepare you for better conversations with
                healthcare professionals.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      <CtaBand
        title="A little more clarity, one day at a time."
        action={
          <Button size="lg" variant="glow" asChild>
            <Link to="/sign-in">Get started</Link>
          </Button>
        }
      />
    </>
  );
}

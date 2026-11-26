import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Compass, HeartHandshake, NotebookPen, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";
import { HeroVisual } from "@/components/brand/hero-visual";
import { Reveal } from "@/components/common/reveal";
import { SurfaceCard, DemoBadge } from "@/components/common/states";
import { FeatureBlock, ProductVisual, SectionIntro, StepFlow, CtaBand } from "@/components/marketing/blocks";
import { journalQuery } from "@/services/care";
import type { JournalEntry } from "@/services/demo-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cogniscreen — Care for the person. Support for the journey." },
      { name: "description", content: "Cogniscreen helps families and caregivers notice changes over time, coordinate care together, and find thoughtful guidance for the moments that matter." },
      { property: "og:title", content: "Cogniscreen — Care for the person. Support for the journey." },
      { property: "og:description", content: "Calm, clear support for cognitive health — designed for families and caregivers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(journalQuery),
  component: Index,
});

const journeyPillars = [
  { icon: Sparkles, title: "Understand changes", body: "Everyday observations, gathered gently over weeks instead of one stressful moment." },
  { icon: Users, title: "Coordinate care", body: "Notes, routines and tasks shared with everyone who helps — in one place." },
  { icon: Compass, title: "Find trusted guidance", body: "Plain-language resources and summaries you can bring to appointments." },
] as const;

const productPillars = [
  {
    icon: Sparkles,
    name: "Understand",
    chip: "bg-seaglass text-primary",
    body: "Track observations and cognitive-health activities over time. Organise patterns and prepare useful summaries for the people who need them.",
  },
  {
    icon: HeartHandshake,
    name: "Support",
    chip: "bg-sage text-ink",
    body: "Keep care notes, daily routines, tasks and family handovers organised in one calm place — so nothing lives only in someone's head.",
  },
  {
    icon: NotebookPen,
    name: "Connect",
    chip: "bg-mist text-accent-foreground",
    body: "Explore understandable educational resources and prepare clear information to take into healthcare appointments.",
  },
] as const;

const steps = [
  { n: "01", title: "Create a care profile", body: "Add the person you care for and invite the family members who help." },
  { n: "02", title: "Record observations and coordinate support", body: "Short notes, daily routines and shared tasks — kept together, gently." },
  { n: "03", title: "Prepare summaries and explore guidance", body: "Walk into appointments with a clear picture, and find plain-language resources." },
] as const;

const tagTone: Record<JournalEntry["tone"], string> = {
  warm: "bg-sage/70 text-ink",
  task: "bg-seaglass text-primary",
  calm: "bg-mist text-accent-foreground",
};

function Index() {
  const { data: entries } = useSuspenseQuery(journalQuery);
  const hash = useLocation().hash;

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash);
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }, [hash]);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative -mt-24 flex min-h-[94vh] items-center overflow-hidden pt-24 grain">
        <GlowBackdrop />
        <div className="container-page relative grid w-full gap-20 py-24 md:py-32 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div className="animate-rise">
            <p className="eyebrow">Cognitive health, with care</p>
            <h1 className="mt-8 text-[2.7rem] leading-[1.05] sm:text-6xl lg:text-[4.3rem]">
              Care for the person.
              <br />
              <span className="text-gradient">Support for the journey.</span>
            </h1>
            <p className="mt-9 max-w-xl text-lg text-muted-foreground md:text-xl">
              Understand changes over time, coordinate care with family, and find thoughtful guidance for the moments that matter.
            </p>
            <div className="mt-12 flex flex-wrap gap-4">
              <Button size="lg" variant="glow" asChild>
                <Link to="/sign-in">Get started</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/" hash="how-it-works">Explore how it works</Link>
              </Button>
            </div>
            <p className="mt-12 flex max-w-lg items-start gap-2.5 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              Designed for families and caregivers. Built to support — not replace — professional care.
            </p>
          </div>
          <div className="animate-rise" style={{ animationDelay: "0.15s" }}>
            <HeroVisual />
          </div>
        </div>
      </section>

      {/* ---------- Section A — A connected care journey ---------- */}
      <section className="container-page py-32 md:py-44" id="journey">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">A connected care journey</p>
          <h2 className="mt-4 text-4xl md:text-5xl">Care is more than a single moment.</h2>
          <p className="mt-5 text-lg text-muted-foreground">
            Cognitive-health concerns rarely arrive as one clear event. They unfold through small observations, family conversations,
            appointments and everyday support. Cogniscreen brings those pieces together, so the picture stays whole — and shared.
          </p>
        </Reveal>
        <div className="mt-20 grid gap-8 md:grid-cols-3 lg:gap-10">
          {journeyPillars.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} delay={i * 100}>
              <SurfaceCard glass interactive className="h-full">
                <span className="grid size-14 place-items-center rounded-full bg-lavender/30 text-primary ring-1 ring-lavender/40">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-6 text-xl">{title}</h3>
                <p className="mt-3 text-muted-foreground">{body}</p>
              </SurfaceCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Section B — Three product pillars as alternating feature blocks ---------- */}
      <section className="container-page pt-8 pb-12 md:pb-16" id="pillars">
        <SectionIntro eyebrow="The product" title="Three gentle ideas, working together." center />
      </section>
      {productPillars.map(({ icon: Icon, name, chip, body }, i) => (
        <FeatureBlock
          key={name}
          reverse={i % 2 === 1}
          tone={i % 2 === 1 ? "lilac" : "aura"}
          title={
            <span className="flex items-center gap-4">
              <span className={`grid size-12 place-items-center rounded-full ${chip}`}><Icon className="size-5" aria-hidden /></span>
              {name}
            </span>
          }
          visual={<PillarVisual index={i} />}
        >
          <p>{body}</p>
        </FeatureBlock>
      ))}

      {/* ---------- Section C — Human-centred feature preview ---------- */}
      <FeatureBlock
        id="preview"
        eyebrow="A look inside"
        title="A day, gently noted."
        reverse
        visual={
          <SurfaceCard className="surface-veil rounded-[28px] shadow-lift">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">Care journal</p>
                <p className="font-display text-xl font-semibold">Tuesday 14 October</p>
              </div>
              <DemoBadge />
            </div>
            <ol className="mt-8 space-y-0">
              {entries.map((e, i) => (
                <li key={e.id} className="flex gap-4">
                  <span className="w-12 shrink-0 pt-0.5 text-sm text-muted-foreground">{e.time}</span>
                  <span className="flex flex-col items-center">
                    <span className="mt-1 size-2.5 shrink-0 rounded-full bg-primary/70" aria-hidden />
                    {i < entries.length - 1 && <span className="w-px flex-1 bg-border" aria-hidden />}
                  </span>
                  <div className={i < entries.length - 1 ? "pb-6" : "pb-1"}>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="font-medium">{e.title}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tagTone[e.tone]}`}>{e.tag}</span>
                    </div>
                    <p className="mt-1 max-w-md text-[0.95rem] text-muted-foreground">{e.note}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
              Sample entry — demo content only, not real people or measurements.
            </p>
          </SurfaceCard>
        }
      >
        <p>
          A caregiver's day holds more detail than any memory can hold. The care journal keeps mornings, routines and small
          changes in one readable timeline — ready to share at the next handover or appointment.
        </p>
        <ul className="mt-7 space-y-3">
          <li className="flex items-center gap-3"><span className="size-2 rounded-full bg-primary" aria-hidden />Short entries, written in the moment</li>
          <li className="flex items-center gap-3"><span className="size-2 rounded-full bg-primary" aria-hidden />Routines and reminders everyone can see</li>
          <li className="flex items-center gap-3"><span className="size-2 rounded-full bg-primary" aria-hidden />Observations turned into clear summaries</li>
        </ul>
        <Button variant="soft" size="lg" className="mt-8" asChild>
          <Link to="/sign-in">Try the preview</Link>
        </Button>
      </FeatureBlock>

      {/* ---------- Section D — A calm, supportive message ---------- */}
      <section className="container-page py-24 md:py-32">
        <Reveal>
          <div className="relative overflow-hidden rounded-4xl bg-ink-gradient px-8 py-20 text-ink-foreground md:px-16 dark:text-foreground">
            <GlowBackdrop intensity="subtle" />
            <div className="relative max-w-2xl">
              <h2 className="text-3xl md:text-5xl">You don't have to keep every detail in your head.</h2>
              <p className="mt-5 text-lg opacity-80">
                When observations and care information live in one shared place, conversations get easier and handovers feel lighter.
                Everyone who helps can see the same picture — and nobody carries it alone.
              </p>
              <Button size="lg" variant="soft" className="mt-8 dark:bg-primary dark:text-primary-foreground" asChild>
                <Link to="/sign-in">Get started</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- Section E — How it works ---------- */}
      <section className="container-page py-24 md:py-36" id="how-it-works">
        <SectionIntro eyebrow="How it works" title="Three small steps, no rush." center>
          <p>Cogniscreen supports conversations with healthcare professionals. It doesn't diagnose, and it never replaces their care.</p>
        </SectionIntro>
        <StepFlow steps={steps} />
        <Reveal className="mt-16 flex justify-center">
          <Button size="lg" variant="outline" asChild>
            <Link to="/caregivers">More for caregivers <ArrowRight /></Link>
          </Button>
        </Reveal>
      </section>

      {/* ---------- Section F — Final CTA ---------- */}
      <CtaBand
        eyebrow="Begin gently"
        title="A little more clarity, one day at a time."
        action={<Button size="lg" variant="glow" asChild><Link to="/sign-in">Explore Cogniscreen</Link></Button>}
      >
        Start with a single profile and a first note. The rest can wait until you're ready.
      </CtaBand>
    </>
  );
}

/** Decorative product-style visual for each pillar (illustrative, not real data). */
function PillarVisual({ index }: { index: number }) {
  if (index === 0)
    return (
      <ProductVisual
        floats={[
          { content: <span className="font-medium text-foreground">Pattern noted</span>, className: "-left-2 top-4", depth: 3 },
          { content: <span className="text-muted-foreground">Summary ready</span>, className: "-right-3 bottom-6", depth: 2 },
        ]}
      >
        <p className="text-sm text-muted-foreground">Observations over time</p>
        <div className="mt-6 flex h-36 items-end gap-2" aria-hidden>
          {[35, 55, 45, 70, 50, 80, 65, 75].map((h, i) => (
            <span key={i} className="flex-1 rounded-full bg-gradient-to-t from-primary/70 to-lavender/50" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="mt-6 flex justify-between text-xs text-muted-foreground"><span>Week 1</span><span>Week 8</span></div>
      </ProductVisual>
    );
  if (index === 1)
    return (
      <ProductVisual
        floats={[
          { content: <span className="font-medium text-foreground">Handover shared</span>, className: "-right-2 top-2", depth: 3 },
          { content: <span className="text-muted-foreground">Routine updated</span>, className: "-left-4 bottom-4", depth: 1 },
        ]}
      >
        <p className="text-sm text-muted-foreground">Today's routine</p>
        <ul className="mt-5 space-y-3" aria-hidden>
          {["Morning walk", "Lunch together", "Afternoon call"].map((t, i) => (
            <li key={t} className="flex items-center gap-3 rounded-2xl bg-muted/70 px-4 py-3">
              <span className={`size-4 rounded-full border-2 ${i === 0 ? "border-primary bg-primary" : "border-lavender"}`} />
              <span className="text-sm">{t}</span>
            </li>
          ))}
        </ul>
      </ProductVisual>
    );
  return (
    <ProductVisual
      floats={[
        { content: <span className="font-medium text-foreground">Saved for appointment</span>, className: "-left-3 -top-1", depth: 2 },
        { content: <span className="text-muted-foreground">5 min read</span>, className: "-right-2 bottom-8", depth: 3 },
      ]}
    >
      <p className="text-sm text-muted-foreground">Resource</p>
      <div className="mt-4 space-y-3" aria-hidden>
        <span className="block h-4 w-4/5 rounded-full bg-lavender/50" />
        <span className="block h-3 w-full rounded-full bg-muted" />
        <span className="block h-3 w-11/12 rounded-full bg-muted" />
        <span className="block h-3 w-3/4 rounded-full bg-muted" />
      </div>
      <div className="mt-6 h-20 rounded-2xl bg-gradient-to-br from-lilac/70 to-lavender/30" aria-hidden />
    </ProductVisual>
  );
}

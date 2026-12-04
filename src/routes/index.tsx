import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Brain, ChartLine, CircleGauge, Compass, HeartHandshake, Image, Mic, NotebookPen, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";
import { HeroVisual } from "@/components/brand/hero-visual";
import { Reveal } from "@/components/common/reveal";
import { SurfaceCard } from "@/components/common/states";
import { FeatureBlock, ProductVisual, SectionIntro, StepFlow, CtaBand } from "@/components/marketing/blocks";
import { journalQuery } from "@/services/care";
import type { JournalEntry } from "@/services/demo-data";
import { useAuthUser } from "@/hooks/use-auth-user";
import { objects, type MemoryObject } from "@/data/objects";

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

const journeyHighlights = [
  { icon: Brain, caption: <><span>Gentle </span><em className="italic-serif journey-italic">Activities</em><span> for Thinking, Memory & Speaking</span></> },
  { icon: NotebookPen, caption: <><span>One Shared </span><em className="italic-serif journey-italic">Care Journal</em><span> for Everyone Who Helps</span></> },
  { icon: ChartLine, caption: <><span>Your Own Results, Tracked </span><em className="italic-serif journey-italic">Over Time</em></> },
  { icon: BookOpen, caption: <><span>Plain-Language </span><em className="italic-serif journey-italic">Guidance</em><span> & Resources</span></> },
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
  const user = useAuthUser();
  const signedIn = user !== "loading" && user !== null;
  const firstName = signedIn ? user.name.trim().split(/\s+/)[0] || "there" : "";

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash);
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !document.documentElement.classList.contains("reduce-motion");
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }, [hash]);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="landing-hero-mesh relative -mt-24 overflow-hidden pt-24 grain">
        <GlowBackdrop />
        <div className="container-page relative flex w-full flex-col items-center py-20 text-center sm:py-28 lg:py-32">
          <div className="flex w-full -translate-y-12 flex-col items-center sm:-translate-y-20 lg:-translate-y-28">
            <p className="mono-label rounded-full bg-foreground px-4 py-2 text-background shadow-soft">Cognitive health, with care</p>
            <h1 className="editorial-sans mt-9 max-w-5xl text-[clamp(2.75rem,8vw,6rem)] leading-[1.02] tracking-[-0.045em]">
              {user === "loading" ? (
                <>
                  <span className="inline-block h-[1em] w-[8ch] animate-pulse rounded-xl bg-muted align-middle" aria-hidden />
                  <br />
                  <span className="inline-block h-[1em] w-[13ch] animate-pulse rounded-xl bg-muted align-middle" aria-hidden />
                  <span className="sr-only">Loading</span>
                </>
              ) : (
                <>
                  {signedIn ? <><span className="hero-editorial-line animate-rise">Welcome back,</span> <em className="hero-editorial-line italic-serif animate-rise" style={{ animationDelay: "80ms" }}>{firstName}.</em></> : <span className="hero-editorial-line animate-rise">Care for the</span>}
                  <br />
                  {signedIn ? <span className="hero-editorial-line animate-rise" style={{ animationDelay: "160ms" }}>Continue with care.</span> : <em className="hero-editorial-line italic-serif animate-rise" style={{ animationDelay: "80ms" }}>person.</em>}
                  {!signedIn && <>
                    <br />
                    <span className="hero-editorial-line animate-rise" style={{ animationDelay: "160ms" }}>Support for the</span>
                    <br />
                    <em className="hero-editorial-line italic-serif text-gradient animate-rise" style={{ animationDelay: "240ms" }}>journey.</em>
                  </>}
                </>
              )}
            </h1>
            <p className="mt-9 max-w-2xl text-lg text-muted-foreground md:text-xl">
              Understand changes over time, coordinate care with family, and find thoughtful guidance for the moments that matter.
            </p>
            <div className="mt-10 flex w-full max-w-xl flex-col gap-3 sm:flex-row sm:justify-center">
              {user === "loading" ? (
                <span className="h-12 w-full animate-pulse rounded-full bg-muted sm:w-48" aria-hidden />
              ) : signedIn ? (
                <>
                  <Button size="lg" variant="glow" className="w-full sm:w-auto" asChild>
                    <Link to="/activities">Resume your activities</Link>
                  </Button>
                  <Button size="lg" variant="outline" className="w-full sm:w-auto" asChild>
                    <Link to="/journal">Open my care journal</Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button size="lg" variant="glow" className="w-full sm:w-auto" asChild>
                    <Link to="/sign-in">Get started</Link>
                  </Button>
                  <Button size="lg" variant="outline" className="w-full sm:w-auto" asChild>
                    <Link to="/" hash="how-it-works">Explore how it works</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
          <div className="relative z-10 mt-16 flex w-full flex-col items-center sm:mt-20 lg:mt-24">
            <HeroVisual className="max-w-[55rem]" />
            <p className="mono-label mt-2 text-muted-foreground">Illustration</p>
            <p className="mt-7 flex max-w-xl items-start justify-center gap-2.5 text-center text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              Designed for families and caregivers. Built to support — not replace — professional care.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Section A — A connected care journey ---------- */}
      <section className="journey-editorial-section scroll-mt-32" id="journey">
        <div className="container-page py-24 md:py-28 lg:py-24">
          <ul className="journey-strip" aria-label="How Cogniscreen supports care">
            {journeyHighlights.map(({ icon: Icon, caption }, i) => (
              <li key={i} className="journey-strip-item">
                <Reveal className="flex w-full justify-center" delay={i * 80}>
                  <div className="flex max-w-[220px] flex-col items-center text-center">
                    <Icon className="journey-strip-icon text-foreground/85 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:transition-none" size={64} strokeWidth={1} aria-hidden />
                    <p className="journey-strip-caption mt-7">{caption}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
          <Reveal className="mt-20 text-center md:mt-20" delay={320}>
            <h2 className="journey-editorial-heading editorial-sans text-[clamp(2.5rem,7vw,5.5rem)] leading-[1.05] tracking-[-0.035em]">
              Made for <em className="italic-serif journey-italic">Families</em>
            </h2>
          </Reveal>
        </div>
      </section>

      {/* ---------- Section B — Three product pillars as alternating feature blocks ---------- */}
      <section className="container-page scroll-mt-32 pt-8 pb-12 md:pb-16" id="pillars">
        <SectionIntro eyebrow="The product" title="Three gentle ideas, working together." center />
        <PillarDeck />
      </section>

      {/* ---------- Section C — Real product activities ---------- */}
      <section className="container-page scroll-mt-32 py-24 md:py-32" id="activities-preview">
        <SectionIntro eyebrow="The activities" title="What you can do" center>
          <p>Short, repeatable activities that help you notice how things are going over time.</p>
        </SectionIntro>
        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal delay={0}><ActivityCard icon={Brain} title="Thinking activities" time="about 6 min" description="A calm set of questions for attention, language and reasoning." visual="thinking" /></Reveal>
          <Reveal delay={90}><ActivityCard icon={Image} title="Visual memory" time="about 3 min" description="Remember a few everyday objects, then find them again later." visual="memory" /></Reveal>
          <Reveal delay={180}><ActivityCard icon={Mic} title="Speaking" time="about 3 min" description="Speak naturally about a familiar topic or type your answer." visual="speaking" /></Reveal>
          <Reveal delay={270}><ActivityCard icon={CircleGauge} title="Your results" time="" description="See your activity scores and follow changes over time." visual="results" /></Reveal>
        </div>
        <p className="mt-8 text-center text-sm text-muted-foreground">These activities track how you do over time. They don't diagnose anything</p>
      </section>

      {/* ---------- Section D — A small moment of visual memory ---------- */}
      <section className="container-page scroll-mt-32 py-24 md:py-32" id="try-a-moment">
        <Reveal>
          <SectionIntro eyebrow="Try a moment of it" title="A small memory match" center>
            <p>Turn over a few everyday objects and find their pairs, just for a moment.</p>
          </SectionIntro>
          <MemoryMatchGame />
        </Reveal>
      </section>

      {/* ---------- Section E — Human-centred feature preview ---------- */}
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
              <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Illustration</span>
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
            <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">Illustration</p>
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

      {/* ---------- Section F — A calm, supportive message ---------- */}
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

      {/* ---------- Section G — How it works ---------- */}
      <section className="container-page scroll-mt-32 py-24 md:py-36" id="how-it-works">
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

      {/* ---------- Section H — Final CTA ---------- */}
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

const memoryGameObjects = ["dog", "apple", "key", "tree", "guitar", "bicycle"];

type MemoryGameCard = {
  key: string;
  object: MemoryObject;
};

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function makeMemoryDeck(): MemoryGameCard[] {
  const chosen = memoryGameObjects
    .map((id) => objects.find((object) => object.id === id))
    .filter((object): object is MemoryObject => Boolean(object));
  return shuffle(chosen.flatMap((object) => [
    { key: `${object.id}-a`, object },
    { key: `${object.id}-b`, object },
  ]));
}

function MemoryMatchGame() {
  const [cards, setCards] = useState<MemoryGameCard[]>(makeMemoryDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [resolving, setResolving] = useState(false);
  const [announcement, setAnnouncement] = useState("Choose a card to begin.");
  const complete = matched.size === memoryGameObjects.length;

  const playAgain = () => {
    setCards(makeMemoryDeck());
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setResolving(false);
    setAnnouncement("New game ready. Choose a card to begin.");
  };

  useEffect(() => {
    if (flipped.length !== 2) return;
    const first = cards[flipped[0] ?? -1];
    const second = cards[flipped[1] ?? -1];
    if (!first || !second) return;
    const isMatch = first.object.id === second.object.id;
    const delay = document.documentElement.classList.contains("reduce-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;
    const timer = window.setTimeout(() => {
      if (isMatch) {
        setMatched((current) => new Set([...current, first.object.id]));
        setAnnouncement(`Matched ${first.object.label}.`);
      } else {
        setAnnouncement("Not a pair. Try another combination.");
      }
      setFlipped([]);
      setResolving(false);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [cards, flipped]);

  const flip = (index: number) => {
    if (resolving || flipped.includes(index) || matched.has(cards[index]?.object.id ?? "")) return;
    const next = [...flipped, index];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((value) => value + 1);
      setResolving(true);
    }
  };

  return (
    <div className="mx-auto mt-12 max-w-3xl rounded-[32px] border border-glass-border bg-surface/70 p-5 shadow-lift backdrop-blur-xl sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-4 text-sm text-muted-foreground">
          <span>Moves: <strong className="text-foreground">{moves}</strong></span>
          <span>Pairs found: <strong className="text-foreground">{matched.size} of 6</strong></span>
        </div>
        <button type="button" onClick={playAgain} className="rounded-full border border-border px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 motion-reduce:transition-none">
          Play again
        </button>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4" role="group" aria-label="Memory match cards">
        {cards.map((card, index) => {
          const visible = flipped.includes(index) || matched.has(card.object.id);
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => flip(index)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  flip(index);
                }
              }}
              aria-label={visible ? `${card.object.label}, revealed` : `Memory card ${index + 1}, hidden`}
              className={`group/card aspect-square rounded-2xl border p-2 text-center transition-[transform,background-color,border-color] duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 motion-reduce:transition-none ${visible ? "border-primary/40 bg-primary-soft" : "border-border bg-muted/65 hover:border-primary/30 hover:bg-primary-soft/50"}`}
            >
              {visible ? <span className="flex h-full flex-col items-center justify-center gap-1"><span className="text-3xl sm:text-4xl" aria-hidden>{card.object.emoji}</span><span className="text-[0.68rem] font-medium text-foreground">{card.object.label}</span></span> : <span className="grid h-full place-items-center rounded-xl border border-dashed border-primary/25 text-xl text-primary/60" aria-hidden>+</span>}
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>
      {complete && (
        <div className="mt-8 rounded-2xl border border-primary/20 bg-primary-soft/60 p-5 text-center">
          <p className="font-display text-lg font-semibold">Nicely done. This is a small taste of the Visual memory activity.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild><Link to="/activities">Begin the activities</Link></Button>
            <Button size="lg" variant="outline" onClick={playAgain}>Play again</Button>
          </div>
        </div>
      )}
    </div>
  );
}

type ActivityVisual = "thinking" | "memory" | "speaking" | "results";

function ActivityCard({ icon: Icon, title, time, description, visual }: { icon: typeof Brain; title: string; time: string; description: string; visual: ActivityVisual }) {
  return (
    <Link to="/activities" onPointerMove={(event) => { if (event.pointerType === "mouse" || event.pointerType === "pen") { const rect = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--pointer-x", `${event.clientX - rect.left}px`); event.currentTarget.style.setProperty("--pointer-y", `${event.clientY - rect.top}px`); } }} className="cursor-glow group relative flex min-h-[23rem] flex-col overflow-hidden rounded-[28px] border border-glass-border bg-surface/70 p-6 shadow-soft backdrop-blur-xl transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 motion-reduce:transition-none">
      <div className="relative z-10 flex items-start justify-between gap-4">
        <span className="grid size-12 place-items-center rounded-2xl bg-lavender/30 text-primary ring-1 ring-lavender/40"><Icon className="size-5" aria-hidden /></span>
        <span className="rounded-full border border-border bg-muted/70 px-3 py-1 text-xs font-medium text-muted-foreground">{time || "Ready when you are"}</span>
      </div>
      <div className="relative z-10 mt-7">
        <h3 className="font-display text-xl font-semibold">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="relative mt-auto flex min-h-24 items-end pt-8" aria-hidden><ActivityMiniVisual visual={visual} /></div>
      <span className="relative z-10 mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">Open activities <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden /></span>
    </Link>
  );
}

function ActivityMiniVisual({ visual }: { visual: ActivityVisual }) {
  if (visual === "thinking")
    return <div className="flex w-full flex-wrap gap-2">{["Recall", "Focus", "Reason"].map((word, i) => <span key={word} className={`rounded-xl px-3 py-2 text-xs font-medium ${i === 1 ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary"}`}>{word}</span>)}</div>;
  if (visual === "memory")
    return <div className="grid w-28 grid-cols-4 gap-2">{Array.from({ length: 8 }).map((_, i) => <span key={i} className={`aspect-square rounded-md border ${i === 2 || i === 5 ? "border-primary/40 bg-lavender/70" : "border-border bg-muted/70"}`} />)}</div>;
  if (visual === "speaking")
    return <svg viewBox="0 0 220 52" className="h-14 w-full text-primary" role="img" aria-label="A calm speech waveform"><path d="M2 27 C12 27 12 18 22 18 S32 37 42 37 S52 11 62 11 S72 43 82 43 S92 22 102 22 S112 31 122 31 S132 8 142 8 S152 39 162 39 S172 19 182 19 S192 29 202 29 S212 24 218 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="4" /></svg>;
  return <svg viewBox="0 0 72 72" className="size-[4.5rem] -rotate-90 text-primary" role="img" aria-label="An example activity score ring"><circle cx="36" cy="36" r="28" fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="7" /><circle cx="36" cy="36" r="28" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="7" strokeDasharray="176" strokeDashoffset="42" /></svg>;
}

/** Decorative product-style visual for each pillar (illustrative, not real data). */
function PillarFeature({ index }: { index: number }) {
  const pillar = productPillars[index];
  if (!pillar) return null;
  const { icon: Icon, name, chip, body } = pillar;
  return (
    <FeatureBlock
      reverse={index % 2 === 1}
      tone={index % 2 === 1 ? "lilac" : "aura"}
      title={
        <span className="flex items-center gap-4">
          <span className={`grid size-12 place-items-center rounded-full ${chip}`}><Icon className="size-5" aria-hidden /></span>
          {name}
        </span>
      }
      visual={<PillarVisual index={index} />}
    >
      <p>{body}</p>
    </FeatureBlock>
  );
}

function PillarDeck() {
  const deckRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches || document.documentElement.classList.contains("reduce-motion"));
    updateMotion();
    media.addEventListener("change", updateMotion);
    const classObserver = new MutationObserver(updateMotion);
    classObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => { media.removeEventListener("change", updateMotion); classObserver.disconnect(); };
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const deck = deckRef.current;
    if (!deck) return;
    let nearViewport = false;
    let raf = 0;
    const observer = new IntersectionObserver(([entry]) => {
      nearViewport = Boolean(entry?.isIntersecting);
      if (nearViewport) update();
    }, { rootMargin: "35% 0px 35% 0px" });

    const smoothstep = (value: number) => value * value * (3 - 2 * value);
    const update = () => {
      if (!nearViewport) return;
      const rect = deck.getBoundingClientRect();
      const start = window.scrollY + rect.top;
      const transitionDistance = Math.max(1, window.innerHeight * 0.7);
      const raw = Math.max(0, Math.min(productPillars.length - 1, (window.scrollY - start) / transitionDistance));
      const floor = Math.floor(raw);
      const fraction = raw - floor;
      const easedFraction = fraction < 0.25 ? 0 : fraction > 0.75 ? 1 : smoothstep((fraction - 0.25) / 0.5);
      const position = Math.min(productPillars.length - 1, floor + easedFraction);
      const nextActive = Math.min(productPillars.length - 1, Math.round(position));
      setActiveIndex((current) => current === nextActive ? current : nextActive);

      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const d = index - position;
        let transform = "translate3d(0, 0, 0) scale(1)";
        let opacity = 1;
        let zIndex = productPillars.length - index;
        if (d <= -1) {
          transform = "translate3d(0, -90px, 0) scale(1.03)";
          opacity = 0;
          zIndex = 0;
        } else if (d < 0) {
          transform = `translate3d(0, ${d * 90}px, 0) scale(${1 + (-d * 0.03)})`;
          opacity = 1 + d;
          zIndex = 10 + index;
        } else {
          const depth = Math.min(d, 2);
          transform = `translate3d(0, ${-18 * depth}px, 0) scale(${1 - (0.05 * Math.min(depth, 1))})`;
          opacity = 1 - (0.3 * Math.min(depth, 1));
          zIndex = 100 - index;
        }
        card.style.transform = transform;
        card.style.opacity = `${opacity}`;
        card.style.zIndex = `${zIndex}`;
        card.setAttribute("aria-hidden", opacity === 0 ? "true" : "false");
      });
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(() => { raf = 0; update(); });
    };
    const onResize = () => onScroll();
    observer.observe(deck);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  const scrollToCard = (index: number) => {
    const deck = deckRef.current;
    if (!deck) return;
    const offset = window.scrollY + deck.getBoundingClientRect().top + (index * window.innerHeight * 0.7);
    const smooth = !reducedMotion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: offset, behavior: smooth ? "smooth" : "auto" });
  };

  if (reducedMotion) {
    return <div className="pillar-deck-reduced">{productPillars.map((pillar, index) => <article key={pillar.name} aria-label={`${pillar.name} pillar`}><PillarFeature index={index} /></article>)}</div>;
  }

  return (
    <div ref={deckRef} className="pillar-deck">
      <div className="pillar-deck-stage">
        {productPillars.map((pillar, index) => (
          <article
            key={pillar.name}
            ref={(element) => { cardRefs.current[index] = element; }}
            className="pillar-deck-card"
            aria-label={`${pillar.name} pillar`}
          >
            <PillarFeature index={index} />
          </article>
        ))}
        <div className="pillar-deck-indicator" aria-label="Product pillars">
          <div className="pillar-deck-indicator-line" aria-hidden><span style={{ width: `${(activeIndex / (productPillars.length - 1)) * 100}%` }} /></div>
          <div className="pillar-deck-indicator-items">
            {productPillars.map((pillar, index) => (
              <button key={pillar.name} type="button" aria-current={activeIndex === index ? "step" : undefined} onClick={() => scrollToCard(index)}>
                <span>{String(index + 1).padStart(2, "0")}</span> {pillar.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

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

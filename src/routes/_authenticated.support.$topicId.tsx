import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/common/states";
import { guidanceTopics } from "@/content/guidance";

export const Route = createFileRoute("/_authenticated/support/$topicId")({
  loader: ({ params }) => {
    const topic = guidanceTopics.find((t) => t.id === params.topicId);
    if (!topic) throw notFound();
    return topic;
  },
  head: ({ loaderData }) => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: `${loaderData?.title ?? "Guide"} — Caregiver support — Cogniscreen` },
      { name: "description", content: loaderData?.summary ?? "Caregiver guidance." },
      { property: "og:title", content: `${loaderData?.title ?? "Guide"} — Cogniscreen` },
      { property: "og:description", content: loaderData?.summary ?? "Caregiver guidance." },
    ],
  }),
  notFoundComponent: () => (
    <div className="py-16 text-center">
      <p className="text-xl">That guide isn't available.</p>
      <Button variant="link" asChild className="mt-4">
        <Link to="/support">Back to all guides</Link>
      </Button>
    </div>
  ),
  component: TopicPage,
});

function TopicPage() {
  const t = Route.useLoaderData();
  return (
    <article className="mx-auto max-w-2xl pb-12">
      <Button variant="link" asChild className="mb-4">
        <Link to="/support">
          <ArrowLeft /> All guides
        </Link>
      </Button>
      <p className="eyebrow">Caregiver guide · general information, not medical advice</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
        {t.title}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t.explanation}</p>

      <Section title="Things you might try">{t.suggestions}</Section>
      <Section title="Possible next steps">{t.nextSteps}</Section>

      <p className="mt-8 rounded-2xl bg-muted/60 p-4 text-[0.95rem]">
        Individual needs vary. What helps one person — or one day — may not help another.
      </p>

      <SurfaceCard className="mt-6 border-primary/30">
        <h2 className="flex items-center gap-2 text-xl">
          <Stethoscope className="size-5 text-primary" aria-hidden /> When to ask a professional
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          {t.whenToSeekAdvice.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <Button variant="outline" asChild className="mt-5">
          <Link to="/safety">Urgent safety information</Link>
        </Button>
      </SurfaceCard>
    </article>
  );
}

function Section({ title, children }: { title: string; children: string[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl">{title}</h2>
      <ul className="mt-3 space-y-2.5">
        {children.map((s) => (
          <li key={s} className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
            {s}
          </li>
        ))}
      </ul>
    </section>
  );
}

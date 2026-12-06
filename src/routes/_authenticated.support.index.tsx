import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, LifeBuoy } from "lucide-react";
import { guidanceTopics } from "@/content/guidance";

export const Route = createFileRoute("/_authenticated/support/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Caregiver support — Cogniscreen" },
      {
        name: "description",
        content: "Practical, respectful guidance on everyday caregiving moments.",
      },
      { property: "og:title", content: "Caregiver support — Cogniscreen" },
      { property: "og:description", content: "What would be helpful right now?" },
    ],
  }),
  component: SupportPage,
});

function SupportPage() {
  return (
    <>
      <section className="rounded-3xl bg-ink-gradient p-8 text-ink-foreground shadow-lift md:p-12">
        <p className="eyebrow opacity-80">Caregiver companion</p>
        <h1 className="mt-3 max-w-xl font-display text-3xl font-semibold tracking-tight md:text-5xl">
          What would be helpful right now?
        </h1>
        <p className="mt-4 max-w-lg opacity-85">
          Pick a moment you're facing. Each guide is short, practical and written with respect for
          the person you care for.
        </p>
      </section>

      <p className="mt-6 rounded-2xl border border-border bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
        General information, not medical advice. Not yet reviewed by a clinician. Every person is
        different; use what fits and leave what doesn't.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {guidanceTopics.map((t) => (
          <Link
            key={t.id}
            to="/support/$topicId"
            params={{ topicId: t.id }}
            className="group rounded-3xl border border-border bg-surface p-5 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lift"
          >
            <p className="font-medium">{t.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t.summary}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm text-primary">
              Read guide{" "}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>

      <Link
        to="/safety"
        className="mt-6 mb-10 flex items-center gap-3 rounded-3xl border border-destructive/30 bg-destructive/5 p-5 transition-colors hover:bg-destructive/10"
      >
        <LifeBuoy className="size-5 text-destructive" aria-hidden />
        <span>
          <span className="font-medium">Worried about a sudden change?</span>
          <span className="block text-sm text-muted-foreground">See urgent safety information</span>
        </span>
        <ArrowRight className="ml-auto size-4" />
      </Link>
    </>
  );
}

import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Bookmark, BookmarkCheck, Clock, ExternalLink, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getResource } from "@/content/resources";
import { useBookmarks } from "@/lib/bookmarks";

export const Route = createFileRoute("/resources/$slug")({
  loader: ({ params }) => {
    const resource = getResource(params.slug);
    if (!resource) throw notFound();
    return resource;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — Cogniscreen resources` },
          { name: "description", content: loaderData.summary },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.summary },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary" },
        ]
      : [
          { title: "Article not found — Cogniscreen" },
          { name: "description", content: "This Cogniscreen article is unavailable." },
          { property: "og:title", content: "Article not found — Cogniscreen" },
          { property: "og:description", content: "This Cogniscreen article is unavailable." },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary" },
          { name: "robots", content: "noindex" },
        ],
  }),
  notFoundComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl">We couldn't find that article</h1>
      <Button variant="soft" className="mt-6" asChild>
        <Link to="/resources">Back to the library</Link>
      </Button>
    </div>
  ),
  component: ResourceDetail,
});

function ResourceDetail() {
  const r = Route.useLoaderData();
  const { isBookmarked, toggle } = useBookmarks();
  const saved = isBookmarked(r.slug);

  return (
    <article className="container-page max-w-3xl py-12 md:py-16">
      <Link
        to="/resources"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> All resources
      </Link>
      <p className="eyebrow mt-8">{r.category}</p>
      <h1 className="mt-3 text-4xl md:text-5xl">{r.title}</h1>
      <p className="mt-5 text-lg text-muted-foreground">{r.summary}</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        {r.readingMinutes && (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-4" aria-hidden />
            {r.readingMinutes} min read
          </span>
        )}
        <Button variant="outline" size="sm" onClick={() => toggle(r.slug)} aria-pressed={saved}>
          {saved ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}{" "}
          {saved ? "Saved" : "Save"}
        </Button>
      </div>

      <div className="mt-8 flex gap-3 rounded-2xl border border-border bg-muted/40 p-5 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <p className="text-muted-foreground">
          General education only. It isn't medical advice and can't tell you what is happening for a
          particular person — please speak with a qualified professional about individual concerns.
        </p>
      </div>

      <div className="mt-10 space-y-10">
        {r.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-2xl">{s.heading}</h2>
            {s.body.map((p, i) => (
              <p key={i} className="mt-4 text-[1.0625rem] leading-relaxed text-foreground/90">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      <dl className="mt-14 grid gap-4 border-t border-border pt-8 text-sm sm:grid-cols-3">
        <div>
          <dt className="font-medium">Source</dt>
          <dd className="mt-1 text-muted-foreground">
            {r.source.label}. {r.source.note}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Drafted</dt>
          <dd className="mt-1 text-muted-foreground">
            {new Date(`${r.review.drafted}-01`).toLocaleDateString("en-GB", {
              month: "long",
              year: "numeric",
            })}
          </dd>
        </div>
        <div>
          <dt className="font-medium">Review status</dt>
          <dd className="mt-1 text-muted-foreground">
            Not yet reviewed by a clinician or care professional.
          </dd>
        </div>
      </dl>

      {r.furtherReading && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Further reading from established organisations</h2>
          <ul className="mt-3 space-y-2">
            {r.furtherReading.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline"
                >
                  {l.label}
                  <ExternalLink className="size-3.5" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

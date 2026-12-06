import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bookmark, BookmarkCheck, Clock, Search, SearchX } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GlowBackdrop } from "@/components/brand/glow-backdrop";
import { EmptyState } from "@/components/common/states";
import {
  filterResources,
  resourceCategories,
  resources,
  type ResourceCategory,
} from "@/content/resources";
import { useBookmarks } from "@/lib/bookmarks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/resources/")({
  head: () => ({
    meta: [
      { title: "Resource library — Cogniscreen" },
      {
        name: "description",
        content:
          "Plain-language general education on dementia, everyday care, appointments and caregiver support.",
      },
      { property: "og:title", content: "Resource library — Cogniscreen" },
      {
        property: "og:description",
        content: "Calm, practical guidance for families navigating cognitive health.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResourcesPage,
});

function ResourcesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ResourceCategory | "All">("All");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const { bookmarks, toggle, isBookmarked } = useBookmarks();
  const list = useMemo(
    () => filterResources(resources, { query, category, bookmarkedOnly, bookmarks }),
    [query, category, bookmarkedOnly, bookmarks],
  );

  return (
    <>
      <section className="relative overflow-hidden">
        <GlowBackdrop intensity="subtle" />
        <div className="container-page relative py-28 md:py-36">
          <p className="eyebrow">Resource library</p>
          <h1 className="mt-4 max-w-3xl text-4xl md:text-6xl">
            Plain language for a complicated journey.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
            General education for families — not medical advice, and never a judgement about any one
            person. Each article shows its source and review status.
          </p>
        </div>
      </section>

      <section className="container-page pb-24">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              aria-label="Search resources"
              placeholder="Search topics, e.g. routines"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-14 pl-11"
            />
          </div>
          <Button
            variant={bookmarkedOnly ? "soft" : "outline"}
            aria-pressed={bookmarkedOnly}
            onClick={() => setBookmarkedOnly((v) => !v)}
          >
            <BookmarkCheck aria-hidden /> Saved ({bookmarks.length})
          </Button>
        </div>

        <div role="group" aria-label="Filter by category" className="mt-5 flex flex-wrap gap-2">
          {(["All", ...resourceCategories] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                category === c
                  ? "border-primary bg-primary-soft text-secondary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>

        <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
          {list.length} {list.length === 1 ? "article" : "articles"}
        </p>

        {list.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon={SearchX}
            title="Nothing matches yet"
            description={
              bookmarkedOnly && bookmarks.length === 0
                ? "You haven't saved any articles. Use the bookmark on an article to keep it here."
                : "Try a different word or clear the category filter."
            }
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setCategory("All");
                  setBookmarkedOnly(false);
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {list.map((r, i) => (
              <li
                key={r.slug}
                className={cn(
                  "group relative flex items-start gap-4 rounded-[32px] border border-glass-border bg-primary-soft/55 p-8 transition-all duration-500 ease-out hover:-translate-y-1.5 hover:shadow-lift",
                  i % 5 === 0 && "md:col-span-2",
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col self-stretch">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {r.category}
                  </p>
                  <h2 className="mt-2 text-xl md:text-2xl">
                    <Link
                      to="/resources/$slug"
                      params={{ slug: r.slug }}
                      className="after:absolute after:inset-0 after:rounded-[32px] hover:text-primary focus-visible:underline"
                    >
                      {r.title}
                    </Link>
                  </h2>
                  <p className="mt-2 max-w-2xl text-muted-foreground">{r.summary}</p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    {r.readingMinutes && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" aria-hidden />
                        {r.readingMinutes} min read
                      </span>
                    )}
                    <span>Not yet professionally reviewed</span>
                  </p>
                  <span
                    aria-hidden
                    className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-medium text-primary"
                  >
                    Read{" "}
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="relative z-10 shrink-0"
                  onClick={() => toggle(r.slug)}
                  aria-pressed={isBookmarked(r.slug)}
                  aria-label={
                    isBookmarked(r.slug) ? `Remove “${r.title}” from saved` : `Save “${r.title}”`
                  }
                >
                  {isBookmarked(r.slug) ? (
                    <BookmarkCheck className="text-primary" aria-hidden />
                  ) : (
                    <Bookmark aria-hidden />
                  )}
                  <span>{isBookmarked(r.slug) ? "Saved" : "Save"}</span>
                </Button>
              </li>
            ))}
          </ul>
        )}

        <aside className="mt-12 rounded-[28px] border border-glass-border bg-muted/40 p-8 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Three kinds of information, kept separate</p>
          <p className="mt-2">
            <strong className="text-foreground">General education</strong> (this library) explains
            common topics. <strong className="text-foreground">Your observations</strong> (the care
            journal) record what your family notices.{" "}
            <strong className="text-foreground">Professional medical advice</strong> comes only from
            clinicians who know the person.
          </p>
        </aside>
      </section>
    </>
  );
}

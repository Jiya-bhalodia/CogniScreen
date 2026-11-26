import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, Info, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { SurfaceCard } from "@/components/common/states";
import { timeLabel } from "@/components/app/care-widgets";
import { activityDefsQuery, activitySessionsQuery } from "@/services/care";

export const Route = createFileRoute("/_authenticated/activities/library")({
  head: () => ({
    meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, 
      { title: "More activities — Cogniscreen" },
      { name: "description", content: "Gentle, optional activities for conversation and memory — not clinical tests." },
      { property: "og:title", content: "Cognitive activities — Cogniscreen" },
      { property: "og:description", content: "Gentle, optional cognitive activities." },
    ],
  }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(activityDefsQuery),
    context.queryClient.ensureQueryData(activitySessionsQuery),
  ]),
  component: ActivitiesPage,
});

function ActivitiesPage() {
  const { data: defs } = useSuspenseQuery(activityDefsQuery);
  const { data: sessions } = useSuspenseQuery(activitySessionsQuery);

  return (
    <div className="space-y-8">
      <PageHeader title="More activities" description="Optional, low-pressure exercises to do together. Pause or stop whenever you like." />
      <p className="flex gap-3 rounded-2xl border border-border bg-muted/60 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Cogniscreen offers cognitive activities and tracks your own results over time. It does not diagnose or replace a doctor.
      </p>
      <div className="grid gap-5 md:grid-cols-3">
        {defs.map((a) => (
          <SurfaceCard key={a.id} className="flex flex-col">
            <h2 className="text-xl">{a.title}</h2>
            <p className="mt-2 flex-1 text-muted-foreground">{a.description}</p>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Clock className="size-4" aria-hidden /> {a.duration}</p>
            <Button asChild className="mt-5"><Link to="/activities/$activityId" params={{ activityId: a.id }}><Play /> Start</Link></Button>
          </SurfaceCard>
        ))}
      </div>
      {sessions.length > 0 && (
        <SurfaceCard>
          <h2 className="text-xl">Recent sessions</h2>
          <ul className="mt-4 divide-y divide-border">
            {sessions.map((s) => (
              <li key={s.id} className="py-3">
                <p className="font-medium">{defs.find((d) => d.id === s.activity)?.title}</p>
                <p className="text-sm text-muted-foreground">{timeLabel(s.startedAt)} · {s.summary}</p>
              </li>
            ))}
          </ul>
        </SurfaceCard>
      )}
    </div>
  );
}

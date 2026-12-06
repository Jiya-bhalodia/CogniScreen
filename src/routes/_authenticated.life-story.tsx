import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BookHeart, ImageOff, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, SurfaceCard } from "@/components/common/states";
import { timeLabel } from "@/components/app/care-widgets";
import {
  addLifeMemory,
  deleteLifeMemory,
  lifeStoryQuery,
  profileQuery,
  saveLifeStory,
} from "@/services/care";
import type { LifeStory } from "@/services/care-types";

export const Route = createFileRoute("/_authenticated/life-story")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Life story — Cogniscreen" },
      {
        name: "description",
        content: "Favourite things, routines and family memories that help everyone connect.",
      },
      { property: "og:title", content: "Life story — Cogniscreen" },
      {
        property: "og:description",
        content: "A warm, personal record of what matters to the person you care for.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(lifeStoryQuery),
      context.queryClient.ensureQueryData(profileQuery),
    ]),
  component: LifeStoryPage,
});

type TextKey =
  "preferredName" | "communication" | "routines" | "activities" | "music" | "places" | "topics";
const fields: { key: TextKey; label: string; placeholder: string }[] = [
  { key: "preferredName", label: "Preferred name", placeholder: "What do they like to be called?" },
  {
    key: "communication",
    label: "Communication preferences",
    placeholder: "e.g. Face to face, short sentences, likes a hand on the arm",
  },
  {
    key: "routines",
    label: "Important routines",
    placeholder: "e.g. Tea at 4, crossword after breakfast",
  },
  {
    key: "activities",
    label: "Favourite activities & hobbies",
    placeholder: "e.g. Gardening, knitting, the football results",
  },
  { key: "music", label: "Favourite music", placeholder: "Artists, songs, hymns, radio stations" },
  {
    key: "places",
    label: "Places that matter",
    placeholder: "Hometown, holiday spots, a favourite park",
  },
  {
    key: "topics",
    label: "Good conversation topics",
    placeholder: "Things that bring a smile — and any to avoid",
  },
];

function LifeStoryPage() {
  const { data } = useSuspenseQuery(lifeStoryQuery);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const qc = useQueryClient();
  const [form, setForm] = useState<LifeStory>(data);
  const [mem, setMem] = useState({ title: "", story: "" });
  useEffect(() => setForm(data), [data]);
  const set = (d: LifeStory) => qc.setQueryData(["life-story"], d);

  const save = useMutation({
    mutationFn: saveLifeStory,
    onSuccess: (d) => {
      set(d);
      toast.success("Life story saved", { description: "Demo — kept until the page reloads." });
    },
  });
  const consent = useMutation({
    mutationFn: (c: boolean) => saveLifeStory({ consent: c }),
    onSuccess: set,
  });
  const addMem = useMutation({
    mutationFn: addLifeMemory,
    onSuccess: (d) => {
      set(d);
      setMem({ title: "", story: "" });
      toast.success("Memory added");
    },
  });
  const delMem = useMutation({ mutationFn: deleteLifeMemory, onSuccess: set });

  return (
    <>
      <PageHeader
        title={`${profile.name}'s life story`}
        description="Optional. The little things that make conversations easier and days feel familiar."
      />

      <SurfaceCard className="mt-8">
        <label className="flex cursor-pointer items-start gap-4">
          <Checkbox
            checked={data.consent}
            onCheckedChange={(c) => consent.mutate(c === true)}
            className="mt-1"
            aria-label="Consent confirmed"
          />
          <span>
            <span className="flex items-center gap-2 font-medium">
              <ShieldCheck className="size-4 text-primary" aria-hidden /> We have permission to
              record this
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Confirm that {profile.name} (or the person who can decide on their behalf) is happy
              for these details and family stories to be recorded and shared with the care team.
            </span>
          </span>
        </label>
      </SurfaceCard>

      {!data.consent ? (
        <EmptyState
          className="mt-6"
          icon={BookHeart}
          title="Waiting for consent"
          description="Once permission is confirmed above, you can start adding favourite things and memories."
        />
      ) : (
        <>
          <SurfaceCard className="mt-6">
            <form
              className="grid gap-5 md:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const { memories: _m, ...rest } = form;
                save.mutate(rest);
              }}
            >
              {fields.map((f) => (
                <div
                  key={f.key}
                  className={f.key === "preferredName" ? "space-y-2" : "space-y-2 md:col-span-1"}
                >
                  <Label htmlFor={f.key} className="text-base">
                    {f.label}
                  </Label>
                  {f.key === "preferredName" ? (
                    <Input
                      id={f.key}
                      value={form[f.key]}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      placeholder={f.placeholder}
                      maxLength={60}
                      className="h-11 rounded-xl bg-surface-raised"
                    />
                  ) : (
                    <Textarea
                      id={f.key}
                      value={form[f.key]}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      placeholder={f.placeholder}
                      rows={2}
                      maxLength={500}
                      className="rounded-xl bg-surface-raised"
                    />
                  )}
                </div>
              ))}
              <div className="md:col-span-2">
                <Button type="submit" disabled={save.isPending}>
                  <Save /> Save
                </Button>
              </div>
            </form>
          </SurfaceCard>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <SurfaceCard>
              <h2 className="text-xl">Add a family memory</h2>
              <form
                className="mt-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (mem.title.trim() && mem.story.trim()) addMem.mutate(mem);
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="m-title">Title</Label>
                  <Input
                    id="m-title"
                    value={mem.title}
                    onChange={(e) => setMem({ ...mem, title: e.target.value })}
                    placeholder="e.g. The summer in Cornwall"
                    maxLength={80}
                    className="h-11 rounded-xl bg-surface-raised"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="m-story">The story</Label>
                  <Textarea
                    id="m-story"
                    value={mem.story}
                    onChange={(e) => setMem({ ...mem, story: e.target.value })}
                    rows={4}
                    maxLength={1500}
                    className="rounded-xl bg-surface-raised"
                  />
                </div>
                <Button
                  type="submit"
                  variant="soft"
                  disabled={!mem.title.trim() || !mem.story.trim()}
                >
                  <Plus /> Add memory
                </Button>
              </form>
              <p className="mt-5 flex gap-2 rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">
                <ImageOff className="mt-0.5 size-4 shrink-0" aria-hidden /> Photos and voice notes
                need secure storage, which isn't set up yet — so uploads are turned off.
              </p>
            </SurfaceCard>
            <SurfaceCard>
              <h2 className="text-xl">Memories</h2>
              {data.memories.length === 0 ? (
                <p className="mt-4 text-muted-foreground">
                  No memories yet. A short story is plenty.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.memories.map((m) => (
                    <li key={m.id} className="rounded-2xl border border-border bg-surface p-4">
                      <div className="flex items-start gap-2">
                        <p className="flex-1 font-display text-lg">{m.title}</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${m.title}`}
                          onClick={() => delMem.mutate(m.id)}
                        >
                          <Trash2 className="size-4" aria-hidden /> Delete
                        </Button>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-[0.95rem] text-muted-foreground">
                        {m.story}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Shared by {m.author} · {timeLabel(m.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SurfaceCard>
          </div>
        </>
      )}
      <div className="pb-10" />
    </>
  );
}

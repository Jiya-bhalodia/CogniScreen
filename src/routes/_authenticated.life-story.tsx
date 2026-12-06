import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BookHeart, ImageOff, Pencil, Plus, Save, ShieldCheck, Trash2, X } from "lucide-react";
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
  updateLifeMemory,
} from "@/services/care";
import type { LifeMemory, LifeStory } from "@/services/care-types";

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

function hasSavedContent(story: LifeStory) {
  return fields.some(({ key }) => story[key].trim()) || story.memories.length > 0;
}

function LifeStoryPage() {
  const { data } = useSuspenseQuery(lifeStoryQuery);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const qc = useQueryClient();
  const [form, setForm] = useState<LifeStory>(data);
  const [editing, setEditing] = useState(!hasSavedContent(data));
  const [mem, setMem] = useState({ title: "", story: "" });
  const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
  const [memoryDraft, setMemoryDraft] = useState({ title: "", story: "" });

  useEffect(() => {
    setForm(data);
    if (!hasSavedContent(data)) setEditing(true);
  }, [data]);

  const refresh = (next: LifeStory) => {
    qc.setQueryData(lifeStoryQuery.queryKey, next);
    void qc.invalidateQueries({ queryKey: lifeStoryQuery.queryKey });
  };
  const save = useMutation({
    mutationFn: saveLifeStory,
    onSuccess: (next) => {
      refresh(next);
      setEditing(false);
      toast.success("Life story saved");
    },
  });
  const consent = useMutation({
    mutationFn: (value: boolean) => saveLifeStory({ consent: value }),
    onSuccess: refresh,
  });
  const addMem = useMutation({
    mutationFn: addLifeMemory,
    onSuccess: (next) => {
      refresh(next);
      setMem({ title: "", story: "" });
      toast.success("Memory added");
    },
  });
  const editMem = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<Pick<LifeMemory, "title" | "story">>;
    }) => updateLifeMemory(id, patch),
    onSuccess: (next) => {
      refresh(next);
      setEditingMemoryId(null);
      toast.success("Memory updated");
    },
  });
  const delMem = useMutation({ mutationFn: deleteLifeMemory, onSuccess: refresh });

  const beginMemoryEdit = (memory: LifeMemory) => {
    setEditingMemoryId(memory.id);
    setMemoryDraft({ title: memory.title, story: memory.story });
  };

  return (
    <>
      <PageHeader
        title={`${profile.name}'s life story`}
        description="Optional. The little things that make conversations easier and days feel familiar."
      />

      <SurfaceCard className="mt-8 wrap-safe">
        <label className="flex min-w-0 cursor-pointer items-start gap-4">
          <Checkbox
            checked={data.consent}
            onCheckedChange={(value) => consent.mutate(value === true)}
            className="mt-1"
            aria-label="Consent confirmed"
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2 font-medium">
              <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden /> We have
              permission to record this
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Confirm that {profile.name} (or the person who can decide on their behalf) is happy
              for these details and family stories to be recorded and shared with the care team.
            </span>
          </span>
        </label>
      </SurfaceCard>

      {!editing && hasSavedContent(data) ? (
        <SavedStory
          story={data}
          profileName={profile.name}
          onEdit={() => setEditing(true)}
          onEditMemory={beginMemoryEdit}
          onDeleteMemory={(id) => delMem.mutate(id)}
          editingMemoryId={editingMemoryId}
          memoryDraft={memoryDraft}
          setMemoryDraft={setMemoryDraft}
          onSaveMemory={(id) =>
            editMem.mutate({ id, patch: { title: memoryDraft.title, story: memoryDraft.story } })
          }
          onCancelMemory={() => setEditingMemoryId(null)}
        />
      ) : editing ? (
        <>
          <SurfaceCard className="mt-6 wrap-safe">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">Edit life story</h2>
              {hasSavedContent(data) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setForm(data);
                    setEditing(false);
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
            <form
              className="grid gap-5 md:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                const { memories: _memories, ...rest } = form;
                save.mutate(rest);
              }}
            >
              {fields.map((field) => (
                <div key={field.key} className="min-w-0 space-y-2">
                  <Label htmlFor={field.key} className="text-base">
                    {field.label}
                  </Label>
                  {field.key === "preferredName" ? (
                    <Input
                      id={field.key}
                      value={form[field.key]}
                      onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                      placeholder={field.placeholder}
                      maxLength={60}
                      className="h-11 rounded-xl bg-surface-raised"
                    />
                  ) : (
                    <Textarea
                      id={field.key}
                      value={form[field.key]}
                      onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                      placeholder={field.placeholder}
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
          <MemoryComposer mem={mem} setMem={setMem} onSubmit={() => addMem.mutate(mem)} />
          <MemoryList
            memories={data.memories}
            onEdit={beginMemoryEdit}
            onDelete={(id) => delMem.mutate(id)}
            editingMemoryId={editingMemoryId}
            memoryDraft={memoryDraft}
            setMemoryDraft={setMemoryDraft}
            onSave={(id) =>
              editMem.mutate({ id, patch: { title: memoryDraft.title, story: memoryDraft.story } })
            }
            onCancel={() => setEditingMemoryId(null)}
          />
        </>
      ) : (
        <EmptyState
          className="mt-6"
          icon={BookHeart}
          title="No life story saved yet"
          description="Add a few favourite things, routines or family memories to make conversations easier."
          action={
            <Button onClick={() => setEditing(true)}>
              <Pencil /> Add life story
            </Button>
          }
        />
      )}
      <div className="pb-10" />
    </>
  );
}

function SavedStory({
  story,
  profileName,
  onEdit,
  onEditMemory,
  onDeleteMemory,
  editingMemoryId,
  memoryDraft,
  setMemoryDraft,
  onSaveMemory,
  onCancelMemory,
}: {
  story: LifeStory;
  profileName: string;
  onEdit: () => void;
  onEditMemory: (memory: LifeMemory) => void;
  onDeleteMemory: (id: string) => void;
  editingMemoryId: string | null;
  memoryDraft: { title: string; story: string };
  setMemoryDraft: (draft: { title: string; story: string }) => void;
  onSaveMemory: (id: string) => void;
  onCancelMemory: () => void;
}) {
  return (
    <>
      <SurfaceCard className="mt-6 wrap-safe">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Saved life story</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">
              What matters to {profileName}
            </h2>
          </div>
          <Button variant="outline" onClick={onEdit}>
            <Pencil /> Edit
          </Button>
        </div>
        <dl className="mt-6 grid gap-5 md:grid-cols-2">
          {fields.map(({ key, label }) => (
            <div key={key} className="min-w-0">
              <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words">{story[key] || "—"}</dd>
            </div>
          ))}
        </dl>
      </SurfaceCard>
      <MemoryList
        memories={story.memories}
        onEdit={onEditMemory}
        onDelete={onDeleteMemory}
        editingMemoryId={editingMemoryId}
        memoryDraft={memoryDraft}
        setMemoryDraft={setMemoryDraft}
        onSave={onSaveMemory}
        onCancel={onCancelMemory}
      />
    </>
  );
}

function MemoryComposer({
  mem,
  setMem,
  onSubmit,
}: {
  mem: { title: string; story: string };
  setMem: (value: { title: string; story: string }) => void;
  onSubmit: () => void;
}) {
  return (
    <SurfaceCard className="mt-6 wrap-safe">
      <h2 className="text-xl">Add a family memory</h2>
      <form
        className="mt-4 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (mem.title.trim() && mem.story.trim()) onSubmit();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="m-title">Title</Label>
          <Input
            id="m-title"
            value={mem.title}
            onChange={(event) => setMem({ ...mem, title: event.target.value })}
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
            onChange={(event) => setMem({ ...mem, story: event.target.value })}
            rows={4}
            maxLength={1500}
            className="rounded-xl bg-surface-raised"
          />
        </div>
        <Button type="submit" variant="soft" disabled={!mem.title.trim() || !mem.story.trim()}>
          <Plus /> Add memory
        </Button>
      </form>
      <p className="mt-5 flex gap-2 rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">
        <ImageOff className="mt-0.5 size-4 shrink-0" aria-hidden /> Photos and voice notes need
        secure storage, which isn't set up yet — so uploads are turned off.
      </p>
    </SurfaceCard>
  );
}

function MemoryList({
  memories,
  onEdit,
  onDelete,
  editingMemoryId,
  memoryDraft,
  setMemoryDraft,
  onSave,
  onCancel,
}: {
  memories: LifeMemory[];
  onEdit: (memory: LifeMemory) => void;
  onDelete: (id: string) => void;
  editingMemoryId: string | null;
  memoryDraft: { title: string; story: string };
  setMemoryDraft: (draft: { title: string; story: string }) => void;
  onSave: (id: string) => void;
  onCancel: () => void;
}) {
  return (
    <SurfaceCard className="mt-6 wrap-safe">
      <h2 className="text-xl">Family memories</h2>
      {memories.length === 0 ? (
        <p className="mt-4 text-muted-foreground">No memories yet. A short story is plenty.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {memories.map((memory) =>
            editingMemoryId === memory.id ? (
              <li
                key={memory.id}
                className="space-y-3 rounded-2xl border border-primary/30 bg-surface p-4"
              >
                <Input
                  value={memoryDraft.title}
                  onChange={(event) =>
                    setMemoryDraft({ ...memoryDraft, title: event.target.value })
                  }
                  aria-label="Memory title"
                />
                <Textarea
                  value={memoryDraft.story}
                  onChange={(event) =>
                    setMemoryDraft({ ...memoryDraft, story: event.target.value })
                  }
                  rows={4}
                  aria-label="Memory story"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => onSave(memory.id)}
                    disabled={!memoryDraft.title.trim() || !memoryDraft.story.trim()}
                  >
                    <Save /> Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={onCancel}>
                    <X /> Cancel
                  </Button>
                </div>
              </li>
            ) : (
              <li key={memory.id} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 break-words font-display text-lg">{memory.title}</p>
                  <div className="flex flex-wrap gap-1">
                    <Button variant="ghost" size="sm" onClick={() => onEdit(memory)}>
                      <Pencil /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${memory.title}`}
                      onClick={() => onDelete(memory.id)}
                    >
                      <Trash2 /> Delete
                    </Button>
                  </div>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-[0.95rem] text-muted-foreground">
                  {memory.story}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Shared by {memory.author} · {timeLabel(memory.createdAt)}
                </p>
              </li>
            ),
          )}
        </ul>
      )}
    </SurfaceCard>
  );
}

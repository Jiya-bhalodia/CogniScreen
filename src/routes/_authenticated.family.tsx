import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, Copy, Info, Lock, Phone, Plus, Trash2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/common/page-header";
import { SurfaceCard } from "@/components/common/states";
import { timeLabel } from "@/components/app/care-widgets";
import {
  addContact,
  appointmentQuery,
  contactsQuery,
  currentAuthor,
  deleteContact,
  handoversQuery,
  profileQuery,
  removeMember,
  saveAppointment,
  teamQuery,
} from "@/services/care";
import { createInvitation, inviteLink as makeInviteLink } from "@/services/connections";
import type { Appointment, TeamPermission } from "@/services/care-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/family")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Family & care team — Cogniscreen" },
      {
        name: "description",
        content: "Who's involved, what they can see, recent handovers and key contacts.",
      },
      { property: "og:title", content: "Family & care team — Cogniscreen" },
      { property: "og:description", content: "Coordinate care with family and helpers." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileQuery),
      context.queryClient.ensureQueryData(teamQuery),
      context.queryClient.ensureQueryData(handoversQuery),
      context.queryClient.ensureQueryData(contactsQuery),
      context.queryClient.ensureQueryData(appointmentQuery),
    ]),
  component: FamilyPage,
});

const permissionHelp: Record<TeamPermission, string> = {
  Owner: "Manages the care profile and team",
  "Can edit": "Requested preference; shared access isn't available yet",
  "Can view": "Requested preference; shared access isn't available yet",
};

function FamilyPage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: team } = useSuspenseQuery(teamQuery);
  const { data: handovers } = useSuspenseQuery(handoversQuery);
  const { data: contacts } = useSuspenseQuery(contactsQuery);
  const { data: appointment } = useSuspenseQuery(appointmentQuery);
  const qc = useQueryClient();
  const me = currentAuthor();

  const remove = useMutation({
    mutationFn: removeMember,
    onSuccess: (n) => {
      qc.setQueryData(["care-team"], n);
      toast("Removed from the team");
    },
  });
  const delContact = useMutation({
    mutationFn: deleteContact,
    onSuccess: (n) => qc.setQueryData(["contacts"], n),
  });

  return (
    <>
      <PageHeader
        title="Family & care team"
        description="Everyone helping, what they can see, and what's coming up."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/handover">Write a handover</Link>
            </Button>
            <InviteDialog />
          </>
        }
      />

      <SurfaceCard className="mt-8">
        <div className="flex flex-wrap items-center gap-4">
          <span
            className="grid size-14 place-items-center rounded-2xl bg-seaglass font-display text-2xl text-primary"
            aria-hidden
          >
            {profile.name.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Caring for</p>
            <h2 className="text-2xl">{profile.name}</h2>
            {profile.notes && <p className="mt-1 text-muted-foreground">{profile.notes}</p>}
          </div>
          <Button variant="soft" asChild>
            <Link to="/life-story">Life story</Link>
          </Button>
        </div>
      </SurfaceCard>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <SurfaceCard>
          <h2 className="flex items-center gap-2 text-xl">
            <Users className="size-5 text-primary" aria-hidden /> Care team
          </h2>
          <ul className="mt-4 divide-y divide-border">
            {team.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3.5">
                <span
                  className="grid size-10 place-items-center rounded-full bg-secondary font-semibold"
                  aria-hidden
                >
                  {m.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {m.name}
                    {m.name === me && (
                      <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                        (you)
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {m.relation} · {m.role}
                  </p>
                </div>
                <div className="text-right">
                  <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium">
                    {m.permission}
                  </span>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {m.inviteStatus === "pending"
                      ? "Invitation link ready · not emailed"
                      : m.inviteStatus === "accepted"
                        ? "Account connected · care data isn't shared"
                        : m.inviteStatus === "declined"
                          ? "Invitation declined"
                          : m.inviteStatus === "expired"
                            ? "Invitation expired"
                            : m.inviteStatus === "revoked"
                              ? "Connection ended"
                              : permissionHelp[m.permission]}
                  </p>
                </div>
                {m.permission !== "Owner" && !m.isRecipient && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => remove.mutate(m.id)}
                  >
                    <Trash2 className="size-4" aria-hidden /> Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </SurfaceCard>

        <AppointmentCard appointment={appointment} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl">Recent handovers</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/handover">
                <Plus /> New
              </Link>
            </Button>
          </div>
          <ul className="mt-4 space-y-3">
            {handovers.slice(0, 4).map((h) => (
              <li
                key={h.id}
                className={cn(
                  "rounded-2xl border p-4",
                  h.visibility === "private"
                    ? "border-dashed border-primary/40 bg-primary-soft/40"
                    : "border-border bg-surface",
                )}
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{h.author}</span>
                  <span className="text-muted-foreground">· {timeLabel(h.createdAt)}</span>
                  {h.visibility === "private" && (
                    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
                      <Lock className="size-3" /> Private to you
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[0.95rem]">{h.changed}</p>
                {h.nextKnow && (
                  <p className="mt-1 text-sm text-muted-foreground">Next: {h.nextKnow}</p>
                )}
              </li>
            ))}
            {handovers.length === 0 && (
              <li className="text-sm text-muted-foreground">No handovers yet.</li>
            )}
          </ul>
          <p className="mt-4 flex gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Private notes are only shown to their author. In this browser version that's handled in
            the app; a connected service must enforce it on the server.
          </p>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl">Important contacts</h2>
            <ContactDialog />
          </div>
          <ul className="mt-4 space-y-2.5">
            {contacts.map((c) => (
              <li
                key={c.id}
                className="flex items-start gap-3 rounded-2xl border border-border p-4"
              >
                <Phone className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {c.name} <span className="font-normal text-muted-foreground">· {c.role}</span>
                  </p>
                  {c.phone ? (
                    <a href={`tel:${c.phone}`} className="text-sm text-primary hover:underline">
                      {c.phone}
                    </a>
                  ) : (
                    <p className="text-sm text-muted-foreground">No number added</p>
                  )}
                  {c.note && <p className="mt-0.5 text-sm text-muted-foreground">{c.note}</p>}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${c.name}`}
                  onClick={() => delContact.mutate(c.id)}
                >
                  <Trash2 className="size-4" aria-hidden /> Remove
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Add real, checked details for your care team.
          </p>
        </SurfaceCard>
      </div>
      <div className="pb-10" />
    </>
  );
}

function InviteDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [relation, setRelation] = useState("");
  const [kind, setKind] = useState<"family" | "professional">("family");
  const [permission, setPermission] = useState<TeamPermission>("Can view");
  const [error, setError] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState("");
  const [copied, setCopied] = useState(false);
  const save = useMutation({
    mutationFn: () =>
      createInvitation(email, kind, {
        relationship: relation,
        permission: permission === "Owner" ? "Can view" : permission,
      }),
    onSuccess: (invitation) => {
      setCreatedLink(makeInviteLink(invitation.invite_token));
      setError(null);
      void qc.invalidateQueries({ queryKey: ["care-team"] });
      toast.success("Invitation link ready", {
        description: "No email was sent. Share the link with the invited person.",
      });
    },
    onError: (cause) =>
      setError(cause instanceof Error ? cause.message : "Couldn't create the invitation."),
  });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Add a valid email address.");
    setError(null);
    save.mutate();
  };
  const close = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setCreatedLink("");
      setCopied(false);
      setError(null);
      setEmail("");
      setRelation("");
    }
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(createdLink);
      setCopied(true);
      toast.success("Invitation link copied");
    } catch {
      setCopied(false);
      setError("Copy wasn't available. Select and copy the invitation link above.");
    }
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus /> Invite
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg rounded-3xl bg-popover">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {createdLink ? "Invitation link ready" : "Invite to the care team"}
          </DialogTitle>
          <DialogDescription>
            {createdLink
              ? "Share this link directly with the person at the invited email address. No email has been sent."
              : "Create a private invitation link for a family member or care professional."}
          </DialogDescription>
        </DialogHeader>
        {createdLink ? (
          <div className="space-y-4">
            <p className="rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">
              The recipient must open the link and sign in or register using{" "}
              <strong>{email}</strong>. Account linking records the connection only; the selected
              permission does not enable access to private care data.
            </p>
            <div className="space-y-2">
              <Label htmlFor="invite-link">Invitation link</Label>
              <Input
                id="invite-link"
                readOnly
                value={createdLink}
                className="h-11 rounded-xl bg-surface-raised"
                onFocus={(event) => event.currentTarget.select()}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" onClick={() => void copyLink()}>
                <Copy aria-hidden /> {copied ? "Copied" : "Copy invitation link"}
              </Button>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Done
                </Button>
              </DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="inv-rel">Relationship</Label>
                <Input
                  id="inv-rel"
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                  placeholder="e.g. Granddaughter"
                  maxLength={40}
                  className="h-11 rounded-xl bg-surface-raised"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-kind">Account type</Label>
              <select
                id="inv-kind"
                value={kind}
                onChange={(event) => setKind(event.target.value as "family" | "professional")}
                className="h-11 w-full rounded-xl border border-input bg-surface-raised px-3 text-base"
              >
                <option value="family">Family member</option>
                <option value="professional">Care professional</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-email">Email</Label>
              <Input
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={120}
                className="h-11 rounded-xl bg-surface-raised"
              />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Permission</legend>
              {(["Can view", "Can edit"] as const).map((p) => (
                <label
                  key={p}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors",
                    permission === p ? "border-primary bg-primary-soft/50" : "border-border",
                  )}
                >
                  <input
                    type="radio"
                    name="perm"
                    checked={permission === p}
                    onChange={() => setPermission(p)}
                    className="mt-1 accent-[var(--primary)]"
                  />
                  <span>
                    <span className="font-medium">{p}</span>
                    <span className="block text-sm text-muted-foreground">
                      {permissionHelp[p]}.
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            <p className="flex gap-2 rounded-2xl bg-muted/60 p-3 text-sm text-muted-foreground">
              Invitation emails are not sent. You'll receive a link to copy and share with the
              intended recipient.
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Creating link…" : "Create invitation link"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ContactDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", role: "", phone: "", note: "" });
  const save = useMutation({
    mutationFn: () =>
      addContact({
        name: f.name.trim(),
        role: f.role.trim() || "Contact",
        phone: f.phone.trim(),
        note: f.note.trim() || undefined,
      }),
    onSuccess: (n) => {
      qc.setQueryData(["contacts"], n);
      setOpen(false);
      setF({ name: "", role: "", phone: "", note: "" });
      toast.success("Contact added");
    },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Plus /> Add
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-3xl bg-popover">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Add a contact</DialogTitle>
          <DialogDescription>
            Doctor, pharmacy, neighbour — anyone useful to reach.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (f.name.trim()) save.mutate();
          }}
        >
          {(["name", "role", "phone"] as const).map((k) => (
            <div key={k} className="space-y-1.5">
              <Label htmlFor={`c-${k}`} className="capitalize">
                {k}
              </Label>
              <Input
                id={`c-${k}`}
                value={f[k]}
                onChange={(e) => setF({ ...f, [k]: e.target.value })}
                maxLength={80}
                className="h-11 rounded-xl bg-surface-raised"
              />
            </div>
          ))}
          <div className="space-y-1.5">
            <Label htmlFor="c-note">Note</Label>
            <Textarea
              id="c-note"
              value={f.note}
              onChange={(e) => setF({ ...f, note: e.target.value })}
              rows={2}
              maxLength={200}
              className="rounded-xl bg-surface-raised"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!f.name.trim()}>
              Save contact
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment | null }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState<Appointment>(
    appointment ?? { when: "", withWhom: "", place: "", notes: "" },
  );
  const save = useMutation({
    mutationFn: saveAppointment,
    onSuccess: (n) => {
      qc.setQueryData(["appointment"], n);
      setEditing(false);
      toast.success(n ? "Appointment saved" : "Appointment cleared");
    },
  });
  return (
    <SurfaceCard>
      <h2 className="flex items-center gap-2 text-xl">
        <CalendarDays className="size-5 text-primary" aria-hidden /> Next appointment
      </h2>
      {editing ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(f.when ? f : null);
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="ap-when">When</Label>
            <Input
              id="ap-when"
              type="datetime-local"
              value={f.when}
              onChange={(e) => setF({ ...f, when: e.target.value })}
              className="h-11 rounded-xl bg-surface-raised"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-with">With</Label>
            <Input
              id="ap-with"
              value={f.withWhom}
              onChange={(e) => setF({ ...f, withWhom: e.target.value })}
              className="h-11 rounded-xl bg-surface-raised"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-where">Where</Label>
            <Input
              id="ap-where"
              value={f.place}
              onChange={(e) => setF({ ...f, place: e.target.value })}
              className="h-11 rounded-xl bg-surface-raised"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ap-notes">Notes</Label>
            <Textarea
              id="ap-notes"
              value={f.notes ?? ""}
              onChange={(e) => setF({ ...f, notes: e.target.value })}
              rows={2}
              className="rounded-xl bg-surface-raised"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit">Save</Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : appointment ? (
        <div className="mt-4">
          <p className="font-display text-2xl">
            {new Date(appointment.when).toLocaleString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "long",
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
          <p className="mt-1">{appointment.withWhom}</p>
          <p className="text-sm text-muted-foreground">{appointment.place}</p>
          {appointment.notes && (
            <p className="mt-3 rounded-2xl bg-muted/60 p-3 text-sm">{appointment.notes}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setF(appointment);
                setEditing(true);
              }}
            >
              Edit
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/weekly">Prepare with weekly overview</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-muted-foreground">No appointment saved.</p>
          <Button variant="soft" className="mt-3" onClick={() => setEditing(true)}>
            <Plus /> Add appointment
          </Button>
        </div>
      )}
    </SurfaceCard>
  );
}

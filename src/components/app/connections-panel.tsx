import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Info, Loader2, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { fieldCls } from "@/components/auth/auth-fields";
import { validateEmail } from "@/lib/password-rules";
import type { AppUser } from "@/services/auth";
import {
  addTrustedContact,
  createInvitation,
  deleteConnection,
  deleteTrustedContact,
  inviteLink,
  listConnections,
  listTrustedContacts,
  revokeConnection,
} from "@/services/connections";

async function copy(text: string) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(text);
    toast.success("Invitation link copied");
  } catch {
    toast.error("Couldn't copy — select the link instead.");
  }
}

export function ConnectionsPanel({ user }: { user: AppUser }) {
  const qc = useQueryClient();
  const connections = useQuery({ queryKey: ["connections", user.id], queryFn: listConnections });
  const isOlderAdult = user.role === "older_adult";
  const refresh = () => qc.invalidateQueries({ queryKey: ["connections", user.id] });
  const [newLink, setNewLink] = useState("");

  const [email, setEmail] = useState("");
  const [kind, setKind] = useState<"family" | "professional">(
    user.accountType === "professional_care" ? "professional" : "family",
  );
  const [emailErr, setEmailErr] = useState<string | null>(null);

  const invite = useMutation({
    mutationFn: () => createInvitation(email, kind),
    onSuccess: (c) => {
      setEmail("");
      setNewLink(inviteLink(c.invite_token));
      refresh();
      copy(inviteLink(c.invite_token));
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    if (!err && email.trim().toLowerCase() === user.email.toLowerCase())
      return setEmailErr("You can't invite your own email.");
    setEmailErr(err);
    if (!err) invite.mutate();
  };

  if (connections.isLoading)
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Loading connections…
      </p>
    );
  if (connections.error)
    return (
      <p className="text-sm text-destructive">
        Couldn't load connections: {(connections.error as Error).message}
      </p>
    );
  const list = connections.data ?? [];

  if (!isOlderAdult) {
    return (
      <div className="space-y-3 text-sm">
        {list.length === 0 ? (
          <p className="text-muted-foreground">
            You're not connected to anyone yet. An older adult can invite you from their Settings —
            open the link they send while signed in to this account.
          </p>
        ) : (
          list.map((c) => (
            <div key={c.id} className="rounded-2xl border border-border p-4">
              <p className="font-medium">
                {c.status === "active"
                  ? `Connected with ${c.inviter_name}`
                  : `Invitation ${c.status}`}
              </p>
              <p className="mt-1 text-muted-foreground">
                {c.kind === "family" ? "Family member" : "Care professional"}. Account linking does
                not provide access to private care records.
              </p>
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="flex gap-2 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Invitations link accounts only. Care records and private assessment results are not shared
        through these connections. You can end a connection at any time.
      </p>

      <form
        onSubmit={submit}
        className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"
        noValidate
      >
        <div className="space-y-2">
          <Label htmlFor="inv-email">Invite by email</Label>
          <Input
            id="inv-email"
            type="email"
            maxLength={255}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            aria-invalid={!!emailErr}
            className={fieldCls}
          />
        </div>
        <select
          aria-label="Connection type"
          value={kind}
          onChange={(e) => setKind(e.target.value as "family" | "professional")}
          className="h-12 rounded-xl border border-input bg-surface-raised px-3 text-base"
        >
          <option value="family">Family member</option>
          <option value="professional">Care professional</option>
        </select>
        <Button type="submit" size="lg" disabled={invite.isPending}>
          {invite.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <UserPlus />}{" "}
          Invite
        </Button>
        {emailErr && (
          <p role="alert" className="text-sm text-destructive sm:col-span-3">
            {emailErr}
          </p>
        )}
      </form>
      <p className="-mt-3 text-xs text-muted-foreground">
        Invitation emails aren't sent automatically yet — we copy a private link for you to share.
        It only works for the invited email address.
      </p>

      {newLink && (
        <div className="space-y-3 rounded-2xl border border-primary/30 bg-primary-soft/30 p-4">
          <p className="text-sm font-medium">Invitation link created for the intended recipient</p>
          <Input
            aria-label="Invitation link"
            readOnly
            value={newLink}
            onFocus={(event) => event.currentTarget.select()}
          />
          <Button type="button" variant="outline" onClick={() => copy(newLink)}>
            <Copy aria-hidden /> Copy invitation link
          </Button>
          <p className="text-xs text-muted-foreground">
            Ask them to open it and sign in or register using the invited email address. No email
            was sent.
          </p>
        </div>
      )}

      {list.length > 0 && (
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id} className="rounded-2xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{c.invite_email}</p>
                  <p className="text-sm text-muted-foreground">
                    {c.kind === "family" ? "Family member" : "Care professional"} · {c.status}
                  </p>
                </div>
                <div className="flex gap-1">
                  {c.status === "pending" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copy(inviteLink(c.invite_token))}
                    >
                      <Copy /> Copy link
                    </Button>
                  )}
                  {c.status === "active" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        revokeConnection(c.id).then(refresh, (e) => toast.error(e.message))
                      }
                    >
                      End connection
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Remove"
                    onClick={() =>
                      deleteConnection(c.id).then(refresh, (e) => toast.error(e.message))
                    }
                  >
                    <Trash2 aria-hidden /> Remove
                  </Button>
                </div>
              </div>
              {(c.status === "active" || c.status === "pending") && (
                <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                  {c.permission} preference recorded. Cross-account access to care records is not
                  available yet.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TrustedContactsPanel({ user }: { user: AppUser }) {
  const qc = useQueryClient();
  const contacts = useQuery({
    queryKey: ["trusted-contacts", user.id],
    queryFn: listTrustedContacts,
  });
  const [f, setF] = useState({
    name: "",
    relationship: "",
    phone: "",
    email: "",
    emergency_contact: false,
  });
  const [err, setErr] = useState<string | null>(null);
  const add = useMutation({
    mutationFn: () => addTrustedContact(f),
    onSuccess: () => {
      setF({ name: "", relationship: "", phone: "", email: "", emergency_contact: false });
      qc.invalidateQueries({ queryKey: ["trusted-contacts", user.id] });
      toast.success("Contact saved");
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (user.role !== "older_adult") return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr("A name is needed.");
    if (f.email.trim() && validateEmail(f.email)) return setErr(validateEmail(f.email));
    if (f.phone.trim() && !/^[+\d][\d\s()-]{5,29}$/.test(f.phone.trim()))
      return setErr("Enter a valid phone number.");
    setErr(null);
    add.mutate();
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Optional. A trusted contact doesn't get an account or see anything in Cogniscreen. Emergency
        notifications aren't available yet — marking someone below only records your choice for when
        they are.
      </p>
      {(contacts.data ?? []).length > 0 && (
        <ul className="space-y-2">
          {contacts.data!.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border p-3 text-sm"
            >
              <span>
                <span className="font-medium">{c.name}</span>
                {c.relationship && ` · ${c.relationship}`}
                <span className="block text-muted-foreground">
                  {[c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}
                  {c.emergency_contact && " · Emergency contact (future)"}
                </span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove ${c.name}`}
                onClick={() =>
                  deleteTrustedContact(c.id).then(
                    () => qc.invalidateQueries({ queryKey: ["trusted-contacts", user.id] }),
                    (e) => toast.error(e.message),
                  )
                }
              >
                <Trash2 aria-hidden /> Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="tc-name">Name</Label>
          <Input
            id="tc-name"
            maxLength={100}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            className={fieldCls}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tc-rel">
            Relationship <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="tc-rel"
            maxLength={60}
            value={f.relationship}
            onChange={(e) => setF({ ...f, relationship: e.target.value })}
            className={fieldCls}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tc-phone">
            Phone <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="tc-phone"
            type="tel"
            maxLength={30}
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
            className={fieldCls}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tc-email">
            Email <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="tc-email"
            type="email"
            maxLength={255}
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
            className={fieldCls}
          />
        </div>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <Switch
            checked={f.emergency_contact}
            onCheckedChange={(v) => setF({ ...f, emergency_contact: v })}
          />{" "}
          Nominate for future emergency notifications
        </label>
        {err && (
          <p role="alert" className="text-sm text-destructive sm:col-span-2">
            {err}
          </p>
        )}
        <Button
          type="submit"
          variant="outline"
          disabled={add.isPending}
          className="sm:col-span-2 sm:justify-self-start"
        >
          {add.isPending && <Loader2 className="animate-spin" aria-hidden />} Add trusted contact
        </Button>
      </form>
    </div>
  );
}

import { getCurrentUser } from "@/services/auth";
import { getSupabase } from "@/lib/supabase";
type ConnectionStatus = "pending" | "active" | "declined" | "revoked" | "expired";
export type ConnectionKind = "family" | "professional";
export type Connection = {
  id: string;
  created_at: string;
  emergency_notify: boolean;
  invite_email: string;
  invite_token: string;
  kind: ConnectionKind;
  member_id: string | null;
  older_adult_id: string;
  responded_at: string | null;
  share_appointments: boolean;
  share_care_plan: boolean;
  share_journal: boolean;
  share_life_story: boolean;
  share_recordings: boolean;
  status: ConnectionStatus;
  inviter_name: string;
  is_recipient: boolean;
  relationship: string;
  permission: "Can view" | "Can edit";
};
export type TrustedContact = {
  id: string;
  created_at: string;
  email: string | null;
  emergency_contact: boolean;
  name: string;
  owner_id: string;
  phone: string | null;
  relationship: string | null;
};
export type ShareKey =
  | "share_journal"
  | "share_recordings"
  | "share_life_story"
  | "share_care_plan"
  | "share_appointments"
  | "emergency_notify";
export const shareLabels: Record<ShareKey, string> = {
  share_journal: "Care journal",
  share_recordings: "Recordings",
  share_life_story: "Life story & memories",
  share_care_plan: "Care plan",
  share_appointments: "Appointments",
  emergency_notify: "Nominate for future emergency alerts",
};
async function owner() {
  const u = await getCurrentUser();
  if (!u) throw new Error("Please sign in again.");
  return u;
}
function map(r: any, u: any, invitation?: InvitationInfo | null): Connection {
  const isRecipient = r.accepted_by === u.id || r.responded_by === u.id;
  const expired = r.status === "pending" && Date.parse(r.expires_at) <= Date.now();
  return {
    id: r.id,
    created_at: r.created_at,
    emergency_notify: !!r.sharing?.emergency_notify,
    invite_email: r.email,
    invite_token: r.token,
    kind: r.kind,
    member_id: r.accepted_by,
    older_adult_id: r.owner_id,
    responded_at: r.responded_at ?? null,
    share_appointments: !!r.sharing?.share_appointments,
    share_care_plan: !!r.sharing?.share_care_plan,
    share_journal: !!r.sharing?.share_journal,
    share_life_story: !!r.sharing?.share_life_story,
    share_recordings: !!r.sharing?.share_recordings,
    status: expired ? "expired" : r.status === "accepted" ? "active" : r.status,
    inviter_name: isRecipient ? (invitation?.inviter_name ?? "Cogniscreen member") : u.name,
    is_recipient: isRecipient,
    relationship:
      r.sharing?.relationship ??
      (r.kind === "professional" ? "Care professional" : "Family member"),
    permission: r.sharing?.requested_permission === "Can edit" ? "Can edit" : "Can view",
  };
}
export async function listConnections(): Promise<Connection[]> {
  const u = await owner();
  const { data, error } = await getSupabase()
    .from("connections")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const recipientRows = (data ?? []).filter(
    (r) => r.accepted_by === u.id || r.responded_by === u.id,
  );
  const recipientInvitations = await Promise.all(
    recipientRows.map(async (r) => {
      const { data: invitation, error: invitationError } = await getSupabase().rpc(
        "get_invitation",
        { p_token: r.token },
      );
      if (invitationError) throw invitationError;
      const row = Array.isArray(invitation) ? invitation[0] : invitation;
      return [r.id, row ? ({ ...row, invite_email: u.email } as InvitationInfo) : null] as const;
    }),
  );
  const inviteById = new Map(recipientInvitations);
  return (data ?? []).map((r) => map(r, u, inviteById.get(r.id)));
}
export async function createInvitation(
  email: string,
  kind: ConnectionKind,
  options: { relationship?: string; permission?: "Can view" | "Can edit" } = {},
): Promise<Connection> {
  const u = await owner(),
    invite = email.trim().toLowerCase();
  if (!invite) throw new Error("Enter an email address.");
  if (invite === u.email.trim().toLowerCase())
    throw new Error("You can't invite your own email address.");
  const { data, error } = await getSupabase()
    .from("connections")
    .insert({
      owner_id: u.id,
      email: invite,
      kind,
      sharing: {
        relationship: options.relationship?.trim() || null,
        requested_permission: options.permission ?? "Can view",
      },
    })
    .select("*")
    .single();
  if (error) throw error;
  return map(data, u);
}
export async function updateSharing(id: string, patch: Partial<Record<ShareKey, boolean>>) {
  const { data, error: readError } = await getSupabase()
    .from("connections")
    .select("sharing")
    .eq("id", id)
    .single();
  if (readError) throw readError;
  const { error } = await getSupabase()
    .from("connections")
    .update({ sharing: { ...data.sharing, ...patch } })
    .eq("id", id);
  if (error) throw error;
}
export async function revokeConnection(id: string) {
  const { error } = await getSupabase()
    .from("connections")
    .update({ status: "revoked" })
    .eq("id", id);
  if (error) throw error;
}
export async function deleteConnection(id: string) {
  const { error } = await getSupabase().from("connections").delete().eq("id", id);
  if (error) throw error;
}
export function inviteLink(token: string) {
  return `${window.location.origin}/invite/${token}`;
}
export type InvitationInfo = {
  invite_email: string;
  inviter_name: string;
  kind: ConnectionKind;
  status: ConnectionStatus;
  relationship: string | null;
  requested_permission: "Can view" | "Can edit" | null;
};
export async function getInvitation(token: string): Promise<InvitationInfo | null> {
  await owner();
  const { data, error } = await getSupabase().rpc("get_invitation", { p_token: token });
  if (error) throw error;
  const r = Array.isArray(data) ? data[0] : data;
  return r
    ? {
        invite_email: "",
        inviter_name: r.inviter_name,
        kind: r.kind,
        status: r.status,
        relationship: r.relationship ?? null,
        requested_permission: r.requested_permission ?? null,
      }
    : null;
}
export async function respondInvitation(token: string, accept: boolean) {
  await owner();
  const { error } = await getSupabase().rpc("accept_invitation", {
    p_token: token,
    p_accept: accept,
  });
  if (error) throw error;
}
export async function listTrustedContacts(): Promise<TrustedContact[]> {
  const u = await owner();
  const { data, error } = await getSupabase()
    .from("contacts")
    .select("*")
    .eq("kind", "trusted")
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    created_at: r.created_at,
    email: r.email,
    emergency_contact: r.notes === "emergency",
    name: r.name,
    owner_id: u.id,
    phone: r.phone,
    relationship: r.relationship,
  }));
}
export type ContactInput = {
  name: string;
  relationship?: string;
  phone?: string;
  email?: string;
  emergency_contact: boolean;
};
export async function addTrustedContact(c: ContactInput) {
  const u = await owner();
  const { error } = await getSupabase()
    .from("contacts")
    .insert({
      user_id: u.id,
      name: c.name.trim(),
      relationship: c.relationship ?? null,
      phone: c.phone ?? null,
      email: c.email ?? null,
      notes: c.emergency_contact ? "emergency" : null,
      kind: "trusted",
    });
  if (error) throw error;
}
export async function deleteTrustedContact(id: string) {
  const { error } = await getSupabase()
    .from("contacts")
    .delete()
    .eq("id", id)
    .eq("kind", "trusted");
  if (error) throw error;
}

import { getCurrentUser } from "@/services/auth";

const CONNECTIONS_KEY = "cogniscreen-local-connections";
const CONTACTS_KEY = "cogniscreen-local-trusted-contacts";

type ConnectionStatus = "pending" | "active" | "declined" | "revoked";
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

function read<T>(key: string): T[] {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]) {
  localStorage.setItem(key, JSON.stringify(value));
}

function randomId() {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

async function currentUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in again.");
  return user;
}

function visibleTo(connection: Connection, userId: string) {
  return connection.older_adult_id === userId || connection.member_id === userId;
}

export async function listConnections(): Promise<Connection[]> {
  const user = await currentUser();
  return read<Connection>(CONNECTIONS_KEY)
    .filter((connection) => visibleTo(connection, user.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function createInvitation(email: string, kind: ConnectionKind): Promise<Connection> {
  const user = await currentUser();
  const inviteEmail = email.trim().toLowerCase();
  if (!inviteEmail) throw new Error("Enter an email address.");
  const connections = read<Connection>(CONNECTIONS_KEY);
  if (
    connections.some(
      (connection) =>
        connection.older_adult_id === user.id &&
        connection.invite_email === inviteEmail &&
        connection.kind === kind &&
        connection.status === "pending",
    )
  ) {
    throw new Error("You've already invited this email.");
  }
  const connection: Connection = {
    id: randomId(),
    created_at: new Date().toISOString(),
    emergency_notify: false,
    invite_email: inviteEmail,
    invite_token: randomId(),
    kind,
    member_id: null,
    older_adult_id: user.id,
    responded_at: null,
    share_appointments: false,
    share_care_plan: false,
    share_journal: false,
    share_life_story: false,
    share_recordings: false,
    status: "pending",
    inviter_name: user.name,
  };
  write(CONNECTIONS_KEY, [...connections, connection]);
  return connection;
}

export async function updateSharing(id: string, patch: Partial<Record<ShareKey, boolean>>) {
  const user = await currentUser();
  const connections = read<Connection>(CONNECTIONS_KEY);
  const connection = connections.find((candidate) => candidate.id === id);
  if (!connection || connection.older_adult_id !== user.id)
    throw new Error("Connection not found.");
  write(
    CONNECTIONS_KEY,
    connections.map((candidate) => (candidate.id === id ? { ...candidate, ...patch } : candidate)),
  );
}

export async function revokeConnection(id: string) {
  const user = await currentUser();
  const connections = read<Connection>(CONNECTIONS_KEY);
  const connection = connections.find((candidate) => candidate.id === id);
  if (!connection || connection.older_adult_id !== user.id)
    throw new Error("Connection not found.");
  write(
    CONNECTIONS_KEY,
    connections.map((candidate) =>
      candidate.id === id
        ? { ...candidate, status: "revoked" as const, responded_at: new Date().toISOString() }
        : candidate,
    ),
  );
}

export async function deleteConnection(id: string) {
  const user = await currentUser();
  const connections = read<Connection>(CONNECTIONS_KEY);
  const connection = connections.find((candidate) => candidate.id === id);
  if (!connection || !visibleTo(connection, user.id)) throw new Error("Connection not found.");
  write(
    CONNECTIONS_KEY,
    connections.filter((candidate) => candidate.id !== id),
  );
}

export function inviteLink(token: string) {
  return `${window.location.origin}/invite/${token}`;
}

export async function getInvitation(token: string) {
  const user = await currentUser();
  const invitation = read<Connection>(CONNECTIONS_KEY).find(
    (connection) =>
      connection.invite_token === token &&
      connection.invite_email === user.email.trim().toLowerCase(),
  );
  if (!invitation) return null;
  return {
    invite_email: invitation.invite_email,
    inviter_name: invitation.inviter_name,
    kind: invitation.kind,
    status: invitation.status,
  };
}

export async function respondInvitation(token: string, accept: boolean) {
  const user = await currentUser();
  const connections = read<Connection>(CONNECTIONS_KEY);
  const invitation = connections.find(
    (connection) =>
      connection.invite_token === token &&
      connection.invite_email === user.email.trim().toLowerCase(),
  );
  if (!invitation) throw new Error("This invitation was not found for your signed-in email.");
  if (invitation.status !== "pending")
    throw new Error(`This invitation is already ${invitation.status}.`);
  write(
    CONNECTIONS_KEY,
    connections.map((connection) =>
      connection.id === invitation.id
        ? {
            ...connection,
            status: accept ? ("active" as const) : ("declined" as const),
            member_id: accept ? user.id : null,
            responded_at: new Date().toISOString(),
          }
        : connection,
    ),
  );
}

export async function listTrustedContacts(): Promise<TrustedContact[]> {
  const user = await currentUser();
  return read<TrustedContact>(CONTACTS_KEY)
    .filter((contact) => contact.owner_id === user.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export type ContactInput = {
  name: string;
  relationship?: string;
  phone?: string;
  email?: string;
  emergency_contact: boolean;
};

export async function addTrustedContact(c: ContactInput) {
  const user = await currentUser();
  const name = c.name.trim();
  if (!name) throw new Error("Enter a contact name.");
  const contact: TrustedContact = {
    id: randomId(),
    created_at: new Date().toISOString(),
    email: c.email?.trim().toLowerCase() || null,
    emergency_contact: c.emergency_contact,
    name,
    owner_id: user.id,
    phone: c.phone?.trim() || null,
    relationship: c.relationship?.trim() || null,
  };
  write(CONTACTS_KEY, [...read<TrustedContact>(CONTACTS_KEY), contact]);
}

export async function deleteTrustedContact(id: string) {
  const user = await currentUser();
  const contacts = read<TrustedContact>(CONTACTS_KEY);
  const contact = contacts.find(
    (candidate) => candidate.id === id && candidate.owner_id === user.id,
  );
  if (!contact) throw new Error("Trusted contact not found.");
  write(
    CONTACTS_KEY,
    contacts.filter((candidate) => candidate.id !== id),
  );
}

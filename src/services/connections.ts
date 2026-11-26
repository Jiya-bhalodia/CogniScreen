/**
 * Consent-based account connections and trusted contacts.
 * Nothing is shared by default: every share_* flag starts false and only the
 * older adult can change it (enforced by backend policies).
 * Emergency notifications are NOT operational yet — the flags only record the
 * older adult's nomination for a future feature.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Connection = Database["public"]["Tables"]["care_connections"]["Row"];
export type TrustedContact = Database["public"]["Tables"]["trusted_contacts"]["Row"];
export type ShareKey = "share_journal" | "share_recordings" | "share_life_story" | "share_care_plan" | "share_appointments" | "emergency_notify";

export const shareLabels: Record<ShareKey, string> = {
  share_journal: "Care journal",
  share_recordings: "Recordings",
  share_life_story: "Life story & memories",
  share_care_plan: "Care plan",
  share_appointments: "Appointments",
  emergency_notify: "Nominate for future emergency alerts",
};

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Please sign in again.");
  return data.user.id;
}

export async function listConnections(): Promise<Connection[]> {
  const { data, error } = await supabase.from("care_connections").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createInvitation(email: string, kind: "family" | "professional"): Promise<Connection> {
  const { data, error } = await supabase
    .from("care_connections")
    .insert({ older_adult_id: await uid(), invite_email: email.trim().toLowerCase(), kind })
    .select()
    .single();
  if (error) throw new Error(error.code === "23505" ? "You've already invited this email." : error.message);
  return data;
}

export async function updateSharing(id: string, patch: Partial<Record<ShareKey, boolean>>) {
  const { error } = await supabase.from("care_connections").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function revokeConnection(id: string) {
  const { error } = await supabase.from("care_connections").update({ status: "revoked" }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteConnection(id: string) {
  const { error } = await supabase.from("care_connections").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export function inviteLink(token: string) {
  return `${window.location.origin}/invite/${token}`;
}

export async function getInvitation(token: string) {
  const { data, error } = await supabase.rpc("get_invitation", { _token: token });
  if (error) throw new Error(error.message);
  return data?.[0] ?? null;
}

export async function respondInvitation(token: string, accept: boolean) {
  const { error } = await supabase.rpc("respond_invitation", { _token: token, _accept: accept });
  if (error) throw new Error(error.message);
}

export async function listTrustedContacts(): Promise<TrustedContact[]> {
  const { data, error } = await supabase.from("trusted_contacts").select("*").order("created_at");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export type ContactInput = { name: string; relationship?: string; phone?: string; email?: string; emergency_contact: boolean };

export async function addTrustedContact(c: ContactInput) {
  const { error } = await supabase.from("trusted_contacts").insert({
    owner_id: await uid(),
    name: c.name.trim(),
    relationship: c.relationship?.trim() || null,
    phone: c.phone?.trim() || null,
    email: c.email?.trim().toLowerCase() || null,
    emergency_contact: c.emergency_contact,
  });
  if (error) throw new Error(error.message);
}

export async function deleteTrustedContact(id: string) {
  const { error } = await supabase.from("trusted_contacts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

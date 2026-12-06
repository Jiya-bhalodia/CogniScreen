import { queryOptions } from "@tanstack/react-query";
import { getCurrentUser } from "@/services/auth";
import { getSupabase } from "@/lib/supabase";
import { setAuthorName, getAuthorName } from "./author";
import { visibleHandovers } from "@/lib/care-logic";
import {
  activityDefs,
  type ActivityKind,
  type ActivitySession,
  type Appointment,
  type AppointmentPrep,
  type CareProfile,
  type CareTask,
  type CheckIn,
  type Contact,
  type HandoverNote,
  type JournalEntry,
  type LifeMemory,
  type LifeStory,
  type Observation,
  type SafetyConfig,
  type TeamMember,
} from "./care-types";

export async function getCheckIns(): Promise<CheckIn[]> {
  const { data, error } = await getSupabase()
    .from("observations")
    .select("occurred_at,context")
    .eq("category", "Check-in")
    .order("occurred_at", { ascending: true });
  if (error) throw error;
  const weeks = new Map<string, { clarity: number[]; mood: number[]; sleep: number[] }>();
  for (const row of data ?? []) {
    const values = (row.context as Record<string, unknown> | null)?.["check_in"] as
      Partial<Pick<CheckIn, "clarity" | "mood" | "sleep">> | undefined;
    if (!values) continue;
    const date = new Date(row.occurred_at);
    const mondayOffset = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - mondayOffset);
    const week = date.toISOString().slice(0, 10);
    const entry = weeks.get(week) ?? { clarity: [], mood: [], sleep: [] };
    for (const key of ["clarity", "mood", "sleep"] as const) {
      const value = values[key];
      if (typeof value === "number" && Number.isFinite(value)) entry[key].push(value);
    }
    weeks.set(week, entry);
  }
  const average = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  return [...weeks.entries()].map(([week, values]) => ({
    week,
    clarity: average(values.clarity),
    mood: average(values.mood),
    sleep: average(values.sleep),
  }));
}
export async function getJournalEntries(): Promise<JournalEntry[]> {
  // This query can be invalidated globally on public routes. Resolve auth
  // before touching care tables; signed-out visitors have no journal data.
  const user = await getCurrentUser();
  if (!user) return [];
  const { state } = await load();
  return [
    ...state.observations.map((o) => ({
      id: o.id,
      time: o.occurredAt,
      title: o.title,
      note: o.note,
      tag: "Observation" as const,
      tone: "calm" as const,
    })),
    ...state.sessions.map((session) => ({
      id: session.id,
      time: session.completedAt ?? session.startedAt,
      title: session.activity,
      note: session.summary,
      tag: "Activity" as const,
      tone: "task" as const,
    })),
  ];
}
export const checkInsQuery = queryOptions({ queryKey: ["check-ins"], queryFn: getCheckIns });
export const journalQuery = queryOptions({
  queryKey: ["care-journal"],
  queryFn: getJournalEntries,
});

type CareState = {
  profile: CareProfile;
  tasks: CareTask[];
  observations: Observation[];
  sessions: ActivitySession[];
  team: TeamMember[];
  handovers: HandoverNote[];
  contacts: Contact[];
  appointment: Appointment | null;
  lifeStory: LifeStory;
  safety: SafetyConfig;
  appointmentPrep: AppointmentPrep;
};
const blankState = (user: { id: string; name: string }): CareState => ({
  profile: {
    id: `profile-${user.id}`,
    name: user.name,
    relationship: "",
    createdAt: new Date().toISOString(),
  },
  tasks: [],
  observations: [],
  sessions: [],
  team: [
    {
      id: `owner-${user.id}`,
      name: user.name,
      relation: "Account holder",
      role: "Primary caregiver",
      permission: "Owner",
    },
  ],
  handovers: [],
  contacts: [],
  appointment: null,
  lifeStory: {
    consent: false,
    preferredName: "",
    communication: "",
    routines: "",
    activities: "",
    music: "",
    places: "",
    topics: "",
    memories: [],
  },
  safety: { emergencyNumber: "", gpName: "", gpPhone: "", outOfHoursPhone: "" },
  appointmentPrep: {
    date: "",
    purpose: "",
    withWhom: "",
    questions: [],
    includedObservationIds: [],
    changes: "",
    concerns: "",
    followUps: [],
  },
});
async function current() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please sign in again.");
  return user;
}
async function load() {
  const user = await current();
  const db = getSupabase();
  const [tasks, obs, hand, contacts, profile, docs, conn] = await Promise.all([
    db.from("tasks").select("*").order("created_at", { ascending: false }),
    db.from("observations").select("*").order("occurred_at", { ascending: false }),
    db.from("handovers").select("*").order("created_at", { ascending: false }),
    db.from("contacts").select("*").eq("kind", "care"),
    db.from("profiles").select("care_profile").eq("id", user.id).maybeSingle(),
    db
      .from("care_documents")
      .select("kind,data")
      .in("kind", ["appointment", "appointment_prep", "life_story", "safety"]),
    db.from("connections").select("*").order("created_at", { ascending: false }),
  ]);
  for (const r of [tasks, obs, hand, contacts, profile, docs, conn]) if (r.error) throw r.error;
  const document = (kind: string) => docs.data?.find((d: any) => d.kind === kind)?.data;
  const careProfile = profile.data?.care_profile ?? {};
  const state = blankState(user);
  state.profile = { ...state.profile, ...careProfile };
  state.tasks = (tasks.data ?? []).map((r: any) => ({
    id: r.id,
    title: r.title,
    owner: r.owner ?? "",
    dueDate: r.due_date ?? "",
    priority: r.priority ?? "Normal",
    reminder: r.reminder ?? "None",
    kind: r.kind ?? "task",
    done: r.done,
    createdAt: r.created_at,
    note: r.notes ?? undefined,
  }));
  state.sessions = (obs.data ?? [])
    .filter((r: any) => r.category === "Activity")
    .map((r: any) => ({
      id: r.id,
      activity: r.context?.activity ?? "orientation",
      startedAt: r.created_at,
      completedAt: r.created_at,
      summary: r.body ?? "",
    }));
  state.observations = (obs.data ?? [])
    .filter((r: any) => r.category !== "Activity")
    .map((r: any) => ({
      id: r.id,
      category: r.category,
      title: r.title ?? "Observation",
      note: r.body ?? "",
      occurredAt: r.occurred_at,
      author: r.author ?? user.name,
      createdAt: r.created_at,
      context: r.context?.context,
      helped: r.context?.helped,
      forAppointment: r.flag_for_appointment || undefined,
    }));
  state.handovers = (hand.data ?? []).map((r: any) => ({
    id: r.id,
    author: r.author ?? user.name,
    createdAt: r.created_at,
    changed: r.body ?? "",
    nextKnow: "",
    visibility: r.visibility ?? "shared",
  }));
  state.contacts = (contacts.data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    role: r.relationship ?? "",
    phone: r.phone ?? undefined,
    note: r.notes ?? undefined,
  }));
  const appointmentData = document("appointment");
  state.appointment =
    !appointmentData || Object.keys(appointmentData).length === 0
      ? null
      : (appointmentData as Appointment);
  state.appointmentPrep =
    (document("appointment_prep") as AppointmentPrep | undefined) ?? state.appointmentPrep;
  state.lifeStory = { ...state.lifeStory, ...(document("life_story") ?? {}) };
  state.safety = { ...state.safety, ...(document("safety") ?? {}) };
  const connectionMembers = await Promise.all(
    (conn.data ?? []).map(async (r: any) => {
      const isRecipient = r.accepted_by === user.id || r.responded_by === user.id;
      let inviterName: string | undefined;
      if (isRecipient) {
        const { data: invitation, error: invitationError } = await db.rpc("get_invitation", {
          p_token: r.token,
        });
        if (invitationError) throw invitationError;
        const row = Array.isArray(invitation) ? invitation[0] : invitation;
        inviterName = row?.inviter_name;
      }
      const expired = r.status === "pending" && Date.parse(r.expires_at) <= Date.now();
      const status = expired ? "expired" : r.status;
      const relationship =
        r.sharing?.relationship ||
        (r.kind === "professional" ? "Care professional" : "Family member");
      return {
        id: r.id,
        name: isRecipient ? inviterName || "Cogniscreen member" : r.email,
        relation: relationship,
        role: r.kind === "professional" ? "Professional carer" : "Family member",
        permission: r.sharing?.requested_permission === "Can edit" ? "Can edit" : "Can view",
        email: isRecipient ? user.email : r.email,
        invitePending: status === "pending",
        inviteStatus: status,
        isRecipient,
      } as TeamMember;
    }),
  );
  state.team = [...state.team, ...connectionMembers];
  return { user, key: `cogniscreen:${user.id}:care`, state };
}
async function save(_key: string, state: CareState) {
  const user = await current(),
    db = getSupabase();
  const clear = async (table: string, filter = "user_id") => {
    const { error } = await db.from(table).delete().eq(filter, user.id);
    if (error) throw error;
  };
  await Promise.all([clear("tasks"), clear("handovers")]);
  const { error: observationDeleteError } = await db
    .from("observations")
    .delete()
    .eq("user_id", user.id)
    .neq("category", "Activity");
  if (observationDeleteError) throw observationDeleteError;
  const { error: contactDeleteError } = await db
    .from("contacts")
    .delete()
    .eq("user_id", user.id)
    .eq("kind", "care");
  if (contactDeleteError) throw contactDeleteError;
  const inserts = [
    state.tasks.length
      ? db
          .from("tasks")
          .insert(
            state.tasks.map((t) => ({
              id: t.id,
              user_id: user.id,
              title: t.title,
              notes: t.note ?? null,
              owner: t.owner,
              due_date: t.dueDate || null,
              priority: t.priority,
              reminder: t.reminder,
              kind: t.kind,
              done: t.done,
              created_at: t.createdAt,
            })),
          )
          .then(({ error }) => {
            if (error) throw error;
          })
      : Promise.resolve(),
    state.observations.length
      ? db
          .from("observations")
          .insert(
            state.observations.map((o) => ({
              id: o.id,
              user_id: user.id,
              author: o.author,
              category: o.category,
              title: o.title,
              body: o.note,
              occurred_at: o.occurredAt,
              flag_for_appointment: !!o.forAppointment,
              context: { context: o.context, helped: o.helped },
              created_at: o.createdAt,
            })),
          )
          .then(({ error }) => {
            if (error) throw error;
          })
      : Promise.resolve(),
    state.handovers.length
      ? db
          .from("handovers")
          .insert(
            state.handovers.map((h) => ({
              id: h.id,
              user_id: user.id,
              author: h.author,
              body: [h.changed, h.nextKnow, h.helped, h.interpretation].filter(Boolean).join("\n"),
              visibility: h.visibility,
              created_at: h.createdAt,
            })),
          )
          .then(({ error }) => {
            if (error) throw error;
          })
      : Promise.resolve(),
    state.contacts.length
      ? db
          .from("contacts")
          .insert(
            state.contacts.map((c) => ({
              id: c.id,
              user_id: user.id,
              name: c.name,
              relationship: c.role,
              phone: c.phone ?? null,
              notes: c.note ?? null,
              kind: "care",
            })),
          )
          .then(({ error }) => {
            if (error) throw error;
          })
      : Promise.resolve(),
  ];
  await Promise.all(inserts);
  const docs = [
    { kind: "appointment", data: state.appointment },
    { kind: "appointment_prep", data: state.appointmentPrep },
    { kind: "life_story", data: state.lifeStory },
    { kind: "safety", data: state.safety },
  ];
  for (const doc of docs) {
    const { error } = await db
      .from("care_documents")
      .upsert(
        { user_id: user.id, kind: doc.kind, data: doc.data ?? {} },
        { onConflict: "user_id,kind" },
      );
    if (error) throw error;
  }
  const { error } = await db
    .from("profiles")
    .update({ care_profile: state.profile })
    .eq("id", user.id);
  if (error) throw error;
}
const uid = (prefix: string) =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const byOccurred = (a: Observation, b: Observation) => b.occurredAt.localeCompare(a.occurredAt);
export function currentAuthor(): string {
  return getAuthorName();
}
export { setAuthorName };

export const profileQuery = queryOptions({
  queryKey: ["care-profile"],
  queryFn: async () => (await load()).state.profile,
});
export const tasksQuery = queryOptions({
  queryKey: ["care-tasks"],
  queryFn: async () => (await load()).state.tasks,
});
export const observationsQuery = queryOptions({
  queryKey: ["observations"],
  queryFn: async () => [...(await load()).state.observations].sort(byOccurred),
});
export const activitySessionsQuery = queryOptions({
  queryKey: ["activity-sessions"],
  queryFn: async () => (await load()).state.sessions,
});
export const activityDefsQuery = queryOptions({
  queryKey: ["activity-defs"],
  queryFn: async () => activityDefs,
});
export const teamQuery = queryOptions({
  queryKey: ["care-team"],
  queryFn: async () => (await load()).state.team,
});
export const handoversQuery = queryOptions({
  queryKey: ["handovers"],
  queryFn: async () => {
    const { state } = await load();
    return visibleHandovers(state.handovers, currentAuthor()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  },
});
export const contactsQuery = queryOptions({
  queryKey: ["contacts"],
  queryFn: async () => (await load()).state.contacts,
});
export const appointmentQuery = queryOptions({
  queryKey: ["appointment"],
  queryFn: async () => (await load()).state.appointment,
});
export const lifeStoryQuery = queryOptions({
  queryKey: ["life-story"],
  queryFn: async () => (await load()).state.lifeStory,
});
export const safetyQuery = queryOptions({
  queryKey: ["safety-config"],
  queryFn: async () => (await load()).state.safety,
});
export const appointmentPrepQuery = queryOptions({
  queryKey: ["appointment-prep"],
  queryFn: async () => (await load()).state.appointmentPrep,
});
export async function getTask(id: string): Promise<CareTask | undefined> {
  return (await load()).state.tasks.find((t) => t.id === id);
}
export type TaskInput = Pick<
  CareTask,
  "title" | "owner" | "dueDate" | "priority" | "reminder" | "kind"
> & { note?: string | undefined };
export async function addTask(input: TaskInput): Promise<CareTask[]> {
  const x = await load();
  x.state.tasks = [
    {
      ...input,
      id: uid("t"),
      title: input.title.trim(),
      note: input.note?.trim() || undefined,
      done: false,
      createdAt: new Date().toISOString(),
    },
    ...x.state.tasks,
  ];
  await save(x.key, x.state);
  return x.state.tasks;
}
export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<CareTask[]> {
  const x = await load();
  x.state.tasks = x.state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
  await save(x.key, x.state);
  return x.state.tasks;
}
export async function deleteTask(id: string): Promise<CareTask[]> {
  const x = await load();
  x.state.tasks = x.state.tasks.filter((t) => t.id !== id);
  await save(x.key, x.state);
  return x.state.tasks;
}
export async function toggleTask(id: string): Promise<CareTask[]> {
  const x = await load();
  x.state.tasks = x.state.tasks.map((t) =>
    t.id === id
      ? { ...t, done: !t.done, completedAt: !t.done ? new Date().toISOString() : undefined }
      : t,
  );
  await save(x.key, x.state);
  return x.state.tasks;
}
export type ObservationInput = Pick<Observation, "category" | "note" | "occurredAt" | "author"> & {
  title?: string;
  context?: string;
  helped?: string;
  forAppointment?: boolean;
};
const deriveTitle = (title: string | undefined, note: string) => {
  const t = title?.trim();
  if (t) return t;
  const words = note.trim().split(/\s+/).slice(0, 6).join(" ");
  return words.length < note.trim().length ? `${words}…` : words || "Observation";
};
export async function addObservation(input: ObservationInput): Promise<Observation[]> {
  const x = await load();
  x.state.observations = [
    {
      id: uid("o"),
      category: input.category,
      title: deriveTitle(input.title, input.note),
      note: input.note.trim(),
      occurredAt: input.occurredAt,
      context: input.context?.trim() || undefined,
      helped: input.helped?.trim() || undefined,
      forAppointment: input.forAppointment || undefined,
      author: input.author.trim() || x.user.name,
      createdAt: new Date().toISOString(),
    },
    ...x.state.observations,
  ];
  await save(x.key, x.state);
  return [...x.state.observations].sort(byOccurred);
}
export async function updateObservation(
  id: string,
  input: Omit<ObservationInput, "author">,
): Promise<Observation[]> {
  const x = await load();
  x.state.observations = x.state.observations.map((o) =>
    o.id !== id
      ? o
      : {
          ...o,
          category: input.category,
          title: deriveTitle(input.title, input.note),
          note: input.note.trim(),
          occurredAt: input.occurredAt,
          context: input.context?.trim() || undefined,
          helped: input.helped?.trim() || undefined,
          forAppointment: input.forAppointment || undefined,
          editedAt: new Date().toISOString(),
          editedBy: x.user.name,
        },
  );
  await save(x.key, x.state);
  return [...x.state.observations].sort(byOccurred);
}
export async function deleteObservation(id: string): Promise<Observation[]> {
  const x = await load();
  x.state.observations = x.state.observations.filter((o) => o.id !== id);
  await save(x.key, x.state);
  return [...x.state.observations].sort(byOccurred);
}
export async function draftInvite(input: {
  name: string;
  email: string;
  relation: string;
  permission: TeamMember["permission"];
}): Promise<TeamMember[]> {
  const kind = input.relation.toLowerCase().includes("professional") ? "professional" : "family";
  const { createInvitation } = await import("@/services/connections");
  await createInvitation(input.email, kind);
  return (await load()).state.team;
}
export async function removeMember(id: string): Promise<TeamMember[]> {
  const { deleteConnection } = await import("@/services/connections");
  await deleteConnection(id);
  return (await load()).state.team;
}
export async function addHandover(
  input: Omit<HandoverNote, "id" | "createdAt" | "author">,
): Promise<HandoverNote[]> {
  const x = await load();
  x.state.handovers = [
    { ...input, id: uid("h"), author: x.user.name, createdAt: new Date().toISOString() },
    ...x.state.handovers,
  ];
  await save(x.key, x.state);
  return visibleHandovers(x.state.handovers, x.user.name);
}
export async function addContact(input: Omit<Contact, "id">): Promise<Contact[]> {
  const x = await load();
  x.state.contacts = [...x.state.contacts, { ...input, id: uid("c") }];
  await save(x.key, x.state);
  return x.state.contacts;
}
export async function deleteContact(id: string): Promise<Contact[]> {
  const x = await load();
  x.state.contacts = x.state.contacts.filter((c) => c.id !== id);
  await save(x.key, x.state);
  return x.state.contacts;
}
export async function saveAppointment(next: Appointment | null): Promise<Appointment | null> {
  const x = await load();
  x.state.appointment = next;
  await save(x.key, x.state);
  return next;
}
export async function saveLifeStory(patch: Partial<LifeStory>): Promise<LifeStory> {
  const x = await load();
  x.state.lifeStory = { ...x.state.lifeStory, ...patch };
  await save(x.key, x.state);
  return x.state.lifeStory;
}
export async function addLifeMemory(input: { title: string; story: string }): Promise<LifeStory> {
  const x = await load();
  x.state.lifeStory.memories = [
    {
      id: uid("lm"),
      title: input.title.trim(),
      story: input.story.trim(),
      author: x.user.name,
      createdAt: new Date().toISOString(),
    },
    ...x.state.lifeStory.memories,
  ];
  await save(x.key, x.state);
  return x.state.lifeStory;
}
export async function updateLifeMemory(
  id: string,
  patch: Partial<Pick<LifeMemory, "title" | "story">>,
): Promise<LifeStory> {
  const x = await load();
  x.state.lifeStory.memories = x.state.lifeStory.memories.map((memory) =>
    memory.id === id
      ? {
          ...memory,
          title: patch.title?.trim() ?? memory.title,
          story: patch.story?.trim() ?? memory.story,
        }
      : memory,
  );
  await save(x.key, x.state);
  return x.state.lifeStory;
}
export async function deleteLifeMemory(id: string): Promise<LifeStory> {
  const x = await load();
  x.state.lifeStory.memories = x.state.lifeStory.memories.filter((m) => m.id !== id);
  await save(x.key, x.state);
  return x.state.lifeStory;
}
export async function saveSafety(next: SafetyConfig): Promise<SafetyConfig> {
  const x = await load();
  x.state.safety = { ...next };
  await save(x.key, x.state);
  return x.state.safety;
}
export async function saveActivitySession(input: {
  activity: ActivityKind;
  summary: string;
}): Promise<ActivitySession[]> {
  const user = await current();
  const db = getSupabase();
  const now = new Date().toISOString();
  const { error } = await db.from("observations").insert({
    user_id: user.id,
    author: user.name,
    category: "Activity",
    title: input.activity,
    body: input.summary,
    occurred_at: now,
    context: { activity: input.activity },
  });
  if (error) throw error;
  const { data, error: readError } = await db
    .from("observations")
    .select("*")
    .eq("category", "Activity")
    .order("occurred_at", { ascending: false });
  if (readError) throw readError;
  return (data ?? []).map((r: any) => ({
    id: r.id,
    activity: r.context?.activity ?? "orientation",
    startedAt: r.created_at,
    completedAt: r.created_at,
    summary: r.body ?? "",
  }));
}
export async function updateProfile(
  patch: Partial<Omit<CareProfile, "id" | "createdAt">>,
): Promise<CareProfile> {
  const x = await load();
  x.state.profile = { ...x.state.profile, ...patch };
  await save(x.key, x.state);
  return x.state.profile;
}
export async function saveAppointmentPrep(next: AppointmentPrep): Promise<AppointmentPrep> {
  const x = await load();
  x.state.appointmentPrep = structuredClone(next);
  await save(x.key, x.state);
  return x.state.appointmentPrep;
}
export async function exportCareData() {
  const user = await current(),
    db = getSupabase();
  const tables = [
    "profiles",
    "activity_results",
    "observations",
    "tasks",
    "handovers",
    "contacts",
    "care_documents",
    "connections",
  ] as const;
  const rows: Record<string, unknown> = {};
  for (const table of tables) {
    const col = table === "profiles" ? "id" : table === "connections" ? "owner_id" : "user_id";
    const { data, error } = await db.from(table).select("*").eq(col, user.id);
    if (error) throw error;
    rows[table] = data ?? [];
  }
  return { exportedAt: new Date().toISOString(), ...rows };
}
export async function clearSessionData(): Promise<void> {
  const x = await load();
  await save(x.key, blankState(x.user));
}
export async function deleteAllMyData(): Promise<void> {
  const user = await current(),
    db = getSupabase();
  for (const table of [
    "activity_results",
    "observations",
    "tasks",
    "handovers",
    "contacts",
    "care_documents",
  ]) {
    const { error } = await db.from(table).delete().eq("user_id", user.id);
    if (error) throw error;
  }
  const { error: connectionError } = await db.from("connections").delete().eq("owner_id", user.id);
  if (connectionError) throw connectionError;
  const { error } = await db
    .from("profiles")
    .update({ care_profile: {}, onboarding: {}, preferences: {}, onboarded: false })
    .eq("id", user.id);
  if (error) throw error;
}

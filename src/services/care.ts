import { queryOptions } from "@tanstack/react-query";
import { readJson, writeJson } from "@/lib/services/storage";
import { getCurrentUser } from "@/services/auth";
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
  return [];
}
export async function getJournalEntries(): Promise<JournalEntry[]> {
  return [];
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
  const key = `cogniscreen:${user.id}:care`;
  return { user, key, state: readJson<CareState>(key, blankState(user)) };
}
const save = (key: string, state: CareState) => writeJson(key, state);
const uid = (prefix: string) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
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
  save(x.key, x.state);
  return x.state.tasks;
}
export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<CareTask[]> {
  const x = await load();
  x.state.tasks = x.state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
  save(x.key, x.state);
  return x.state.tasks;
}
export async function deleteTask(id: string): Promise<CareTask[]> {
  const x = await load();
  x.state.tasks = x.state.tasks.filter((t) => t.id !== id);
  save(x.key, x.state);
  return x.state.tasks;
}
export async function toggleTask(id: string): Promise<CareTask[]> {
  const x = await load();
  x.state.tasks = x.state.tasks.map((t) =>
    t.id === id
      ? { ...t, done: !t.done, completedAt: !t.done ? new Date().toISOString() : undefined }
      : t,
  );
  save(x.key, x.state);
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
  save(x.key, x.state);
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
  save(x.key, x.state);
  return [...x.state.observations].sort(byOccurred);
}
export async function deleteObservation(id: string): Promise<Observation[]> {
  const x = await load();
  x.state.observations = x.state.observations.filter((o) => o.id !== id);
  save(x.key, x.state);
  return [...x.state.observations].sort(byOccurred);
}
export async function draftInvite(input: {
  name: string;
  email: string;
  relation: string;
  permission: TeamMember["permission"];
}): Promise<TeamMember[]> {
  const x = await load();
  x.state.team = [
    ...x.state.team,
    {
      id: uid("m"),
      name: input.name.trim(),
      email: input.email.trim(),
      relation: input.relation.trim() || "Family",
      role: "Family member",
      permission: input.permission,
      invitePending: true,
    },
  ];
  save(x.key, x.state);
  return x.state.team;
}
export async function removeMember(id: string): Promise<TeamMember[]> {
  const x = await load();
  x.state.team = x.state.team.filter((m) => m.id !== id || m.permission === "Owner");
  save(x.key, x.state);
  return x.state.team;
}
export async function addHandover(
  input: Omit<HandoverNote, "id" | "createdAt" | "author">,
): Promise<HandoverNote[]> {
  const x = await load();
  x.state.handovers = [
    { ...input, id: uid("h"), author: x.user.name, createdAt: new Date().toISOString() },
    ...x.state.handovers,
  ];
  save(x.key, x.state);
  return visibleHandovers(x.state.handovers, x.user.name);
}
export async function addContact(input: Omit<Contact, "id">): Promise<Contact[]> {
  const x = await load();
  x.state.contacts = [...x.state.contacts, { ...input, id: uid("c") }];
  save(x.key, x.state);
  return x.state.contacts;
}
export async function deleteContact(id: string): Promise<Contact[]> {
  const x = await load();
  x.state.contacts = x.state.contacts.filter((c) => c.id !== id);
  save(x.key, x.state);
  return x.state.contacts;
}
export async function saveAppointment(next: Appointment | null): Promise<Appointment | null> {
  const x = await load();
  x.state.appointment = next;
  save(x.key, x.state);
  return next;
}
export async function saveLifeStory(patch: Partial<LifeStory>): Promise<LifeStory> {
  const x = await load();
  x.state.lifeStory = { ...x.state.lifeStory, ...patch };
  save(x.key, x.state);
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
  save(x.key, x.state);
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
  save(x.key, x.state);
  return x.state.lifeStory;
}
export async function deleteLifeMemory(id: string): Promise<LifeStory> {
  const x = await load();
  x.state.lifeStory.memories = x.state.lifeStory.memories.filter((m) => m.id !== id);
  save(x.key, x.state);
  return x.state.lifeStory;
}
export async function saveSafety(next: SafetyConfig): Promise<SafetyConfig> {
  const x = await load();
  x.state.safety = { ...next };
  save(x.key, x.state);
  return x.state.safety;
}
export async function saveActivitySession(input: {
  activity: ActivityKind;
  summary: string;
}): Promise<ActivitySession[]> {
  const x = await load();
  x.state.sessions = [
    {
      id: uid("s"),
      activity: input.activity,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      summary: input.summary,
    },
    ...x.state.sessions,
  ];
  save(x.key, x.state);
  return x.state.sessions;
}
export async function updateProfile(
  patch: Partial<Omit<CareProfile, "id" | "createdAt">>,
): Promise<CareProfile> {
  const x = await load();
  x.state.profile = { ...x.state.profile, ...patch };
  save(x.key, x.state);
  return x.state.profile;
}
export async function saveAppointmentPrep(next: AppointmentPrep): Promise<AppointmentPrep> {
  const x = await load();
  x.state.appointmentPrep = structuredClone(next);
  save(x.key, x.state);
  return x.state.appointmentPrep;
}
export async function exportCareData() {
  const x = await load();
  return {
    exportedAt: new Date().toISOString(),
    notice: "Information saved in this browser on this device; it is not sent to a server.",
    ...x.state,
  };
}
export async function clearSessionData(): Promise<void> {
  const x = await load();
  save(x.key, blankState(x.user));
}

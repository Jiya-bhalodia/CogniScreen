import { queryOptions } from "@tanstack/react-query";
import {
  activityDefs,
  demoAppointment,
  demoAppointmentPrep,
  type AppointmentPrep,
  demoCareProfile,
  demoCheckIns,
  demoContacts,
  demoHandovers,
  demoJournal,
  demoLifeStory,
  demoObservations,
  demoSafety,
  demoTasks,
  demoTeam,
  type ActivityKind,
  type ActivitySession,
  type Appointment,
  type CareProfile,
  type CareTask,
  type CheckIn,
  type Contact,
  type HandoverNote,
  type JournalEntry,
  type LifeStory,
  type Observation,
  type SafetyConfig,
  type TeamMember,
} from "./demo-data";
import { setAuthorName, getAuthorName } from "./author";
import { visibleHandovers } from "@/lib/care-logic";
/**
 * Data-access boundary. Every screen reads through these functions so a real
 * backend can be connected here without touching UI code. Currently demo data
 * held in memory — changes last until the page reloads.
 */

export const IS_DEMO = true;

// ---------- Landing-page data (unchanged) ----------

export async function getCheckIns(): Promise<CheckIn[]> {
  return demoCheckIns;
}

export async function getJournalEntries(): Promise<JournalEntry[]> {
  return demoJournal;
}

export const checkInsQuery = queryOptions({ queryKey: ["check-ins"], queryFn: getCheckIns });
export const journalQuery = queryOptions({ queryKey: ["care-journal"], queryFn: getJournalEntries });

// ---------- Application state (in-memory demo) ----------

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
let profile: CareProfile = { ...demoCareProfile };
let tasks: CareTask[] = clone(demoTasks);
let observations: Observation[] = clone(demoObservations);
let sessions: ActivitySession[] = [];
let team: TeamMember[] = clone(demoTeam);
let handovers: HandoverNote[] = clone(demoHandovers);
let contacts: Contact[] = clone(demoContacts);
let appointment: Appointment | null = { ...demoAppointment };
let lifeStory: LifeStory = clone(demoLifeStory);
let safety: SafetyConfig = { ...demoSafety };
let appointmentPrep: AppointmentPrep = clone(demoAppointmentPrep);

/** Name of the signed-in user, used as the author label. */
export function currentAuthor(): string {
  return getAuthorName();
}
export { setAuthorName };

function listHandovers(): HandoverNote[] {
  return visibleHandovers(handovers, currentAuthor()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const byOccurred = (a: Observation, b: Observation) => b.occurredAt.localeCompare(a.occurredAt);
const uid = (p: string) => `${p}-${crypto.randomUUID()}`;

export const profileQuery = queryOptions({ queryKey: ["care-profile"], queryFn: async () => profile });
export const tasksQuery = queryOptions({ queryKey: ["care-tasks"], queryFn: async () => tasks });
export const observationsQuery = queryOptions({ queryKey: ["observations"], queryFn: async () => [...observations].sort(byOccurred) });
export const activitySessionsQuery = queryOptions({ queryKey: ["activity-sessions"], queryFn: async () => sessions });
export const activityDefsQuery = queryOptions({ queryKey: ["activity-defs"], queryFn: async () => activityDefs });
export const teamQuery = queryOptions({ queryKey: ["care-team"], queryFn: async () => team });
/** Filters private notes to their author. Real enforcement belongs on the backend. */
export const handoversQuery = queryOptions({
  queryKey: ["handovers"],
  queryFn: async () => listHandovers(),
});
export const contactsQuery = queryOptions({ queryKey: ["contacts"], queryFn: async () => contacts });
export const appointmentQuery = queryOptions({ queryKey: ["appointment"], queryFn: async () => appointment });
export const lifeStoryQuery = queryOptions({ queryKey: ["life-story"], queryFn: async () => lifeStory });
export const safetyQuery = queryOptions({ queryKey: ["safety-config"], queryFn: async () => safety });

export async function getTask(id: string): Promise<CareTask | undefined> {
  return tasks.find((t) => t.id === id);
}

// ----- Tasks -----
export type TaskInput = Pick<CareTask, "title" | "owner" | "dueDate" | "priority" | "reminder" | "kind"> & { note?: string | undefined };

export async function addTask(input: TaskInput): Promise<CareTask[]> {
  tasks = [{ ...input, id: uid("t"), title: input.title.trim(), note: input.note?.trim() || undefined, done: false, createdAt: new Date().toISOString() }, ...tasks];
  return tasks;
}
export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<CareTask[]> {
  tasks = tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
  return tasks;
}
export async function deleteTask(id: string): Promise<CareTask[]> {
  tasks = tasks.filter((t) => t.id !== id);
  return tasks;
}
export async function toggleTask(id: string): Promise<CareTask[]> {
  tasks = tasks.map((t) => (t.id === id ? { ...t, done: !t.done, completedAt: !t.done ? new Date().toISOString() : undefined } : t));
  return tasks;
}

// ----- Observations -----
export type ObservationInput = Pick<Observation, "category" | "note" | "occurredAt" | "author"> & {
  title?: string | undefined; context?: string | undefined; helped?: string | undefined; forAppointment?: boolean | undefined;
};

const deriveTitle = (title: string | undefined, note: string) => {
  const t = title?.trim();
  if (t) return t;
  const words = note.trim().split(/\s+/).slice(0, 6).join(" ");
  return words.length < note.trim().length ? `${words}…` : words || "Observation";
};

export async function addObservation(input: ObservationInput): Promise<Observation[]> {
  observations = [{
    id: uid("o"), category: input.category, title: deriveTitle(input.title, input.note), note: input.note.trim(),
    occurredAt: input.occurredAt, context: input.context?.trim() || undefined, helped: input.helped?.trim() || undefined,
    forAppointment: input.forAppointment || undefined, author: input.author.trim() || currentAuthor(), createdAt: new Date().toISOString(),
  }, ...observations];
  return [...observations].sort(byOccurred);
}

/** Edits keep the original author and createdAt; editedAt/editedBy mark the change. */
export async function updateObservation(id: string, input: Omit<ObservationInput, "author">): Promise<Observation[]> {
  observations = observations.map((o) => o.id !== id ? o : {
    ...o, category: input.category, title: deriveTitle(input.title, input.note), note: input.note.trim(), occurredAt: input.occurredAt,
    context: input.context?.trim() || undefined, helped: input.helped?.trim() || undefined, forAppointment: input.forAppointment || undefined,
    editedAt: new Date().toISOString(), editedBy: currentAuthor(),
  });
  return [...observations].sort(byOccurred);
}
export async function deleteObservation(id: string): Promise<Observation[]> {
  observations = observations.filter((o) => o.id !== id);
  return [...observations].sort(byOccurred);
}

// ----- Team, handovers, contacts -----
export async function draftInvite(input: { name: string; email: string; relation: string; permission: TeamMember["permission"] }): Promise<TeamMember[]> {
  team = [...team, { id: uid("m"), name: input.name.trim(), email: input.email.trim(), relation: input.relation.trim() || "Family", role: "Family member", permission: input.permission, invitePending: true }];
  return team;
}
export async function removeMember(id: string): Promise<TeamMember[]> {
  team = team.filter((m) => m.id !== id || m.permission === "Owner");
  return team;
}
export async function addHandover(input: Omit<HandoverNote, "id" | "createdAt" | "author">): Promise<HandoverNote[]> {
  handovers = [{ ...input, id: uid("h"), author: currentAuthor(), createdAt: new Date().toISOString() }, ...handovers];
  return listHandovers();
}
export async function addContact(input: Omit<Contact, "id">): Promise<Contact[]> {
  contacts = [...contacts, { ...input, id: uid("c") }];
  return contacts;
}
export async function deleteContact(id: string): Promise<Contact[]> {
  contacts = contacts.filter((c) => c.id !== id);
  return contacts;
}
export async function saveAppointment(next: Appointment | null): Promise<Appointment | null> {
  appointment = next;
  return appointment;
}

// ----- Life story & safety -----
export async function saveLifeStory(patch: Partial<LifeStory>): Promise<LifeStory> {
  lifeStory = { ...lifeStory, ...patch };
  return lifeStory;
}
export async function addLifeMemory(input: { title: string; story: string }): Promise<LifeStory> {
  lifeStory = { ...lifeStory, memories: [{ id: uid("lm"), title: input.title.trim(), story: input.story.trim(), author: currentAuthor(), createdAt: new Date().toISOString() }, ...lifeStory.memories] };
  return lifeStory;
}
export async function deleteLifeMemory(id: string): Promise<LifeStory> {
  lifeStory = { ...lifeStory, memories: lifeStory.memories.filter((m) => m.id !== id) };
  return lifeStory;
}
export async function saveSafety(next: SafetyConfig): Promise<SafetyConfig> {
  safety = { ...next };
  return safety;
}

export async function saveActivitySession(input: { activity: ActivityKind; summary: string }): Promise<ActivitySession[]> {
  sessions = [
    { id: uid("s"), activity: input.activity, startedAt: new Date().toISOString(), completedAt: new Date().toISOString(), summary: input.summary },
    ...sessions,
  ];
  return sessions;
}

export async function updateProfile(patch: Partial<Omit<CareProfile, "id" | "createdAt">>): Promise<CareProfile> {
  profile = { ...profile, ...patch };
  return profile;
}

/** Settings: restore the initial sample data. */
export async function resetDemoData(): Promise<void> {
  profile = { ...demoCareProfile };
  tasks = clone(demoTasks);
  observations = clone(demoObservations);
  sessions = [];
  team = clone(demoTeam);
  handovers = clone(demoHandovers);
  contacts = clone(demoContacts);
  appointment = { ...demoAppointment };
  appointmentPrep = clone(demoAppointmentPrep);
  lifeStory = clone(demoLifeStory);
  safety = { ...demoSafety };
}

// ---------- Appointment preparation ----------

export const appointmentPrepQuery = queryOptions({ queryKey: ["appointment-prep"], queryFn: async () => clone(appointmentPrep) });

export async function saveAppointmentPrep(next: AppointmentPrep): Promise<AppointmentPrep> {
  appointmentPrep = clone(next);
  return clone(appointmentPrep);
}

// ---------- Privacy: export / clear ----------

/** Everything this demo session holds, for the "export my data" screen. */
export async function exportCareData() {
  return {
    exportedAt: new Date().toISOString(),
    notice: "Demo data from this browser session. No server copy exists.",
    profile, tasks, observations, activitySessions: sessions, team, handovers, contacts, appointment, appointmentPrep, lifeStory, safety,
  };
}

/** Empties the in-memory session data. Nothing exists on a server to delete. */
export async function clearSessionData(): Promise<void> {
  tasks = []; observations = []; sessions = []; handovers = []; contacts = [];
  appointment = null; appointmentPrep = { ...clone(demoAppointmentPrep), questions: [], purpose: "", withWhom: "", date: "" };
  lifeStory = clone(demoLifeStory); safety = { ...demoSafety };
  team = team.filter((m) => m.permission === "Owner");
}

/**
 * DEMO DATA — clearly illustrative, not real people, records or measurements.
 * All sample models live here so a real backend can replace them in one place.
 */

// ---------- Landing-page preview data ----------

export type CheckIn = { week: string; clarity: number; mood: number; sleep: number };

export const demoCheckIns: CheckIn[] = [
  { week: "Wk 1", clarity: 72, mood: 68, sleep: 61 },
  { week: "Wk 2", clarity: 74, mood: 70, sleep: 64 },
  { week: "Wk 3", clarity: 71, mood: 66, sleep: 58 },
  { week: "Wk 4", clarity: 75, mood: 73, sleep: 66 },
  { week: "Wk 5", clarity: 77, mood: 75, sleep: 70 },
  { week: "Wk 6", clarity: 76, mood: 78, sleep: 72 },
];

export type JournalEntry = {
  id: string;
  time: string;
  title: string;
  note: string;
  tag: "Mood" | "Routine" | "Observation" | "Activity";
  tone: "warm" | "task" | "calm";
};

/** Sample care-journal day — clearly labelled demo content. */
export const demoJournal: JournalEntry[] = [
  { id: "j1", time: "8:15", title: "Morning went smoothly", note: "Slept well and enjoyed breakfast on the porch — asked about the garden twice.", tag: "Mood", tone: "warm" },
  { id: "j2", time: "11:00", title: "Midday reminder set", note: "Daniel set a reminder so afternoon doses stay on schedule.", tag: "Routine", tone: "task" },
  { id: "j3", time: "14:30", title: "A little searching for words", note: "Paused mid-sentence a couple of times during the phone call. Gentle, no distress.", tag: "Observation", tone: "calm" },
  { id: "j4", time: "17:45", title: "Evening walk together", note: "Two laps of the block with Maya, and a good appetite at dinner.", tag: "Activity", tone: "warm" },
];

// ---------- Application models ----------

export type AppUser = { id: string; name: string; email: string };

export type CareProfile = {
  id: string;
  name: string;
  relationship: string;
  dateOfBirth?: string | undefined;
  notes?: string | undefined;
  /** User-provided context only — never inferred, never a clinical record. */
  background?: string | undefined;
  createdAt: string;
};

export type ObservationCategory =
  | "Memory"
  | "Communication"
  | "Sleep"
  | "Mood"
  | "Appetite"
  | "Daily activities"
  | "Confusion"
  | "Other";

export type Observation = {
  id: string;
  category: ObservationCategory;
  /** Short label; derived from the note when left empty. */
  title: string;
  /** What was noticed. */
  note: string;
  /** When it happened (approximate, user-entered). */
  occurredAt: string;
  context?: string | undefined;
  helped?: string | undefined;
  author: string;
  /** When the entry was first written — never changed by edits. */
  createdAt: string;
  editedAt?: string | undefined;
  editedBy?: string | undefined;
  /** Caregiver flagged this to raise at an appointment. */
  forAppointment?: boolean | undefined;
};

export type TaskPriority = "Low" | "Normal" | "High";
export type TaskReminder = "None" | "Morning of" | "Day before";

export type CareTask = {
  id: string;
  title: string;
  owner: string;
  /** Local calendar date, YYYY-MM-DD. */
  dueDate: string;
  priority: TaskPriority;
  reminder: TaskReminder;
  kind: "task" | "medication";
  done: boolean;
  completedAt?: string | undefined;
  note?: string | undefined;
  createdAt: string;
};

export type TeamPermission = "Owner" | "Can edit" | "Can view";
export type TeamMember = {
  id: string;
  name: string;
  relation: string;
  role: "Primary caregiver" | "Family member" | "Professional carer" | "Friend";
  permission: TeamPermission;
  email?: string | undefined;
  /** Invitation drafted in the app but not delivered — no invite service yet. */
  invitePending?: boolean | undefined;
};

export type HandoverNote = {
  id: string;
  author: string;
  createdAt: string;
  changed: string;
  nextKnow: string;
  helped?: string | undefined;
  /** Author's interpretation, kept separate from observed facts. */
  interpretation?: string | undefined;
  visibility: "shared" | "private";
};

export type Contact = { id: string; name: string; role: string; phone?: string | undefined; note?: string | undefined };

export type Appointment = { when: string; withWhom: string; place: string; notes?: string | undefined };

export type LifeMemory = { id: string; title: string; story: string; author: string; createdAt: string };
export type LifeStory = {
  consent: boolean;
  preferredName: string;
  communication: string;
  routines: string;
  activities: string;
  music: string;
  places: string;
  topics: string;
  memories: LifeMemory[];
};

export type SafetyConfig = {
  /** Left empty by default: Cogniscreen never guesses local numbers. */
  emergencyNumber: string;
  gpName: string;
  gpPhone: string;
  outOfHoursPhone: string;
};

export type ActivityKind = "orientation" | "visual-memory" | "verbal-fluency";

export type ActivityDef = {
  id: ActivityKind;
  title: string;
  description: string;
  duration: string;
  /** Plain-language framing, shown before starting. */
  framing: string;
};

export type ActivitySession = {
  id: string;
  activity: ActivityKind;
  startedAt: string;
  completedAt: string | null;
  /** Plain-language note saved to the journal — no scores, no clinical labels. */
  summary: string;
};

// ---------- Initial sample state ----------

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const dayOffset = (d: number) => {
  const x = new Date();
  x.setDate(x.getDate() + d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export const demoUser: AppUser = { id: "u-demo", name: "Maya", email: "maya@example.com" };

export const demoCareProfile: CareProfile = {
  id: "p-demo",
  name: "Mum",
  relationship: "Mother",
  notes: "Enjoys the garden, evening walks and phone calls with the grandchildren.",
  createdAt: hoursAgo(24 * 21),
};

export const demoTasks: CareTask[] = [
  { id: "t1", title: "Prepare questions for the next appointment", owner: "Maya", dueDate: dayOffset(1), priority: "High", reminder: "Day before", kind: "task", done: false, note: "Ask about the sleep pattern and this month's notes.", createdAt: hoursAgo(50) },
  { id: "t2", title: "Update the family handover note", owner: "Daniel", dueDate: dayOffset(0), priority: "Normal", reminder: "Morning of", kind: "task", done: false, createdAt: hoursAgo(30) },
  { id: "t3", title: "Review the weekly care summary", owner: "Maya", dueDate: dayOffset(-2), priority: "Normal", reminder: "None", kind: "task", done: true, completedAt: hoursAgo(40), createdAt: hoursAgo(70) },
  { id: "t4", title: "Collect repeat prescription from the pharmacy", owner: "Daniel", dueDate: dayOffset(-1), priority: "Normal", reminder: "None", kind: "medication", done: false, note: "As listed on the prescription — no changes.", createdAt: hoursAgo(80) },
  { id: "t5", title: "Garden afternoon with Ruth", owner: "Ruth", dueDate: dayOffset(4), priority: "Low", reminder: "None", kind: "task", done: false, createdAt: hoursAgo(20) },
];

export const demoObservations: Observation[] = [
  { id: "o1", category: "Sleep", title: "Restful night", note: "Went to bed a little earlier than usual and slept through. Bright at breakfast.", occurredAt: hoursAgo(14), author: "Maya", createdAt: hoursAgo(13), helped: "Warm drink and the radio on low." },
  { id: "o2", category: "Communication", title: "A few word-finding pauses", note: "Searched for two words during the call, picked both up again after a moment. No distress.", occurredAt: hoursAgo(28), context: "Long phone call, late afternoon.", forAppointment: true, author: "Daniel", createdAt: hoursAgo(27) },
  { id: "o3", category: "Daily activities", title: "Morning walk routine held", note: "Two laps of the block before it got warm. Asked to go again after lunch.", occurredAt: hoursAgo(52), author: "Maya", createdAt: hoursAgo(51) },
  { id: "o4", category: "Mood", title: "Lovely visit with the grandchildren", note: "Very animated afterwards, told the story of the visit twice with a smile.", occurredAt: hoursAgo(76), author: "Maya", createdAt: hoursAgo(75) },
  { id: "o5", category: "Sleep", title: "Up twice in the night", note: "Woke around 2am and 4am, settled again after a few minutes each time.", occurredAt: hoursAgo(100), context: "Builders next door started early that week.", author: "Ruth", createdAt: hoursAgo(96) },
  { id: "o6", category: "Appetite", title: "Smaller lunch", note: "Ate about half of lunch, finished a full dinner.", occurredAt: hoursAgo(24 * 9), author: "Maya", createdAt: hoursAgo(24 * 9) },
  { id: "o7", category: "Memory", title: "Asked about the appointment again", note: "Asked three times in the morning when the appointment was. Calm once the calendar was on the fridge.", occurredAt: hoursAgo(24 * 10), helped: "Writing it on the fridge calendar.", forAppointment: true, author: "Daniel", createdAt: hoursAgo(24 * 10) },
];

export const demoTeam: TeamMember[] = [
  { id: "m1", name: "Maya", relation: "Daughter", role: "Primary caregiver", permission: "Owner", email: "maya@example.com" },
  { id: "m2", name: "Daniel", relation: "Son", role: "Family member", permission: "Can edit" },
  { id: "m3", name: "Ruth", relation: "Neighbour & friend", role: "Friend", permission: "Can view" },
];

export const demoHandovers: HandoverNote[] = [
  { id: "h1", author: "Daniel", createdAt: hoursAgo(26), changed: "Afternoon call went well; a couple of word-finding pauses.", nextKnow: "Prescription still needs collecting.", helped: "Taking the call in the quiet kitchen.", visibility: "shared" },
  { id: "h2", author: "Maya", createdAt: hoursAgo(60), changed: "Walk routine is holding.", nextKnow: "Builders next door may be noisy in the mornings.", interpretation: "I think the noise may be part of the early waking — worth watching.", visibility: "shared" },
  { id: "h3", author: "Maya", createdAt: hoursAgo(40), changed: "Feeling stretched this week.", nextKnow: "Remind myself to ask Daniel for Thursday.", visibility: "private" },
  { id: "h4", author: "Daniel", createdAt: hoursAgo(45), changed: "Private note from Daniel.", nextKnow: "Not visible to other team members.", visibility: "private" },
];

export const demoContacts: Contact[] = [
  { id: "c1", name: "Dr. A. Example", role: "GP (sample)", phone: "", note: "Add the real practice number." },
  { id: "c2", name: "Ruth", role: "Neighbour", phone: "", note: "Has a spare key." },
];

export const demoAppointment: Appointment = { when: `${dayOffset(3)}T10:30`, withWhom: "Memory clinic (sample)", place: "Add the address", notes: "Bring the weekly overview." };

export const demoLifeStory: LifeStory = {
  consent: false,
  preferredName: "",
  communication: "",
  routines: "",
  activities: "",
  music: "",
  places: "",
  topics: "",
  memories: [],
};

export const demoSafety: SafetyConfig = { emergencyNumber: "", gpName: "", gpPhone: "", outOfHoursPhone: "" };

export const activityDefs: ActivityDef[] = [
  {
    id: "orientation",
    title: "Orientation questions",
    description: "Three gentle questions about today — time, season and company. There are no right or wrong answers.",
    duration: "About 5 minutes",
    framing: "This is a calm conversation, not a test. Answers are saved to the care journal so you can notice patterns over time.",
  },
  {
    id: "visual-memory",
    title: "Visual memory",
    description: "A small set of everyday objects appears briefly, then you note which ones you remember.",
    duration: "About 8 minutes",
    framing: "A light memory exercise — like a picture version of 'what did we buy today?'. Nothing is scored.",
  },
  {
    id: "verbal-fluency",
    title: "Verbal fluency",
    description: "Name as many words as you can that start with one letter, at whatever pace feels comfortable.",
    duration: "About 3 minutes",
    framing: "A word game, not a performance. Stop any time — the pause button is always there.",
  },
];

export type FollowUp = { id: string; text: string; done: boolean };
export type AppointmentPrep = {
  date: string;
  purpose: string;
  withWhom: string;
  questions: string[];
  /** Observation IDs the caregiver chose to include — nothing is included by default. */
  includedObservationIds: string[];
  changes: string;
  concerns: string;
  followUps: FollowUp[];
};

export const demoAppointmentPrep: AppointmentPrep = {
  date: demoAppointment.when,
  purpose: "Routine memory-clinic review (sample)",
  withWhom: demoAppointment.withWhom,
  questions: ["What should we watch for between now and the next visit?", "Who should we contact if things change suddenly?"],
  includedObservationIds: [],
  changes: "",
  concerns: "",
  followUps: [],
};

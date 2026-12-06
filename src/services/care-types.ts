export type CheckIn = { week: string; clarity: number; mood: number; sleep: number };
export type JournalEntry = {
  id: string;
  time: string;
  title: string;
  note: string;
  tag: "Mood" | "Routine" | "Observation" | "Activity";
  tone: "warm" | "task" | "calm";
};
export type AppUser = { id: string; name: string; email: string };
export type CareProfile = {
  id: string;
  name: string;
  relationship: string;
  dateOfBirth?: string | undefined;
  notes?: string | undefined;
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
  title: string;
  note: string;
  occurredAt: string;
  context?: string | undefined;
  helped?: string | undefined;
  author: string;
  createdAt: string;
  editedAt?: string | undefined;
  editedBy?: string | undefined;
  forAppointment?: boolean | undefined;
};
export type TaskPriority = "Low" | "Normal" | "High";
export type TaskReminder = "None" | "Morning of" | "Day before";
export type CareTask = {
  id: string;
  title: string;
  owner: string;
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
  invitePending?: boolean;
  inviteStatus?: "pending" | "accepted" | "declined" | "revoked" | "expired";
  isRecipient?: boolean;
};
export type HandoverNote = {
  id: string;
  author: string;
  createdAt: string;
  changed: string;
  nextKnow: string;
  helped?: string | undefined;
  interpretation?: string | undefined;
  visibility: "shared" | "private";
};
export type Contact = {
  id: string;
  name: string;
  role: string;
  phone?: string | undefined;
  note?: string | undefined;
};
export type Appointment = { when: string; withWhom: string; place: string; notes?: string };
export type LifeMemory = {
  id: string;
  title: string;
  story: string;
  author: string;
  createdAt: string;
};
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
  framing: string;
};
export type ActivitySession = {
  id: string;
  activity: ActivityKind;
  startedAt: string;
  completedAt: string | null;
  summary: string;
};
export type FollowUp = { id: string; text: string; done: boolean };
export type AppointmentPrep = {
  date: string;
  purpose: string;
  withWhom: string;
  questions: string[];
  includedObservationIds: string[];
  changes: string;
  concerns: string;
  followUps: FollowUp[];
};

export const activityDefs: ActivityDef[] = [
  {
    id: "orientation",
    title: "Orientation questions",
    description:
      "Three gentle questions about today — time, season and company. There are no right or wrong answers.",
    duration: "About 5 minutes",
    framing:
      "This is a calm conversation, not a test. Answers are saved to the care journal so you can notice patterns over time.",
  },
  {
    id: "visual-memory",
    title: "Visual memory",
    description:
      "A small set of everyday objects appears briefly, then you note which ones you remember.",
    duration: "About 8 minutes",
    framing:
      "A light memory exercise — like a picture version of 'what did we buy today?'. Nothing is scored.",
  },
  {
    id: "verbal-fluency",
    title: "Verbal fluency",
    description:
      "Name as many words as you can that start with one letter, at whatever pace feels comfortable.",
    duration: "About 3 minutes",
    framing: "A word game, not a performance. Stop any time — the pause button is always there.",
  },
];

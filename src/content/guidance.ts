/**
 * Caregiver guidance topics.
 * STATUS: ILLUSTRATIVE SAMPLE CONTENT — not yet reviewed by a clinician.
 * Replace with reviewed, sourced material before launch and set `reviewed`.
 */
export type GuidanceTopic = {
  id: string;
  title: string;
  summary: string;
  explanation: string;
  suggestions: string[];
  nextSteps: string[];
  whenToSeekAdvice: string[];
  reviewed: false;
  source?: string;
};

const SEEK_COMMON =
  "Any sudden change — over hours or a few days — in confusion, alertness or behaviour: contact a doctor promptly, as it can have other causes that need checking.";

export const guidanceTopics: GuidanceTopic[] = [
  {
    id: "repeated-questions",
    title: "Repeated questions",
    summary: "Answering the same question again, without losing patience with yourself.",
    explanation:
      "Asking the same thing several times is often a sign that the answer didn't stay, or that the question is really about a feeling — worry, uncertainty, wanting reassurance.",
    suggestions: [
      "Answer briefly and kindly, as if it's the first time.",
      "Respond to the feeling as well: “You're wondering about today — it's all arranged.”",
      "A visible note, calendar or whiteboard can carry the answer for you.",
      "It's okay to gently change the subject to something enjoyable.",
    ],
    nextSteps: [
      "Note in the journal when questions come up most.",
      "Try one written prompt for a week and see if it helps.",
    ],
    whenToSeekAdvice: ["If repeated questions come with new distress or fear.", SEEK_COMMON],
    reviewed: false,
  },
  {
    id: "difficult-conversations",
    title: "Difficult conversations",
    summary: "Talking about driving, money, help at home or changes ahead.",
    explanation:
      "Some topics touch on independence and identity. The aim is usually a shared decision, made over several gentle conversations rather than one.",
    suggestions: [
      "Pick a calm time and a familiar place.",
      "Lead with what matters to them — safety, staying at home, family.",
      "Offer choices rather than instructions.",
      "Pause if it becomes upsetting; you can return to it.",
    ],
    nextSteps: [
      "Write down the one point you most want to cover.",
      "Ask a trusted person or professional to join if helpful.",
    ],
    whenToSeekAdvice: [
      "If safety is at risk now, such as with driving or leaving the stove on.",
      "For legal or financial planning, speak to a qualified adviser.",
    ],
    reviewed: false,
  },
  {
    id: "sleep-routines",
    title: "Changes in sleep routines",
    summary: "Night waking, early rising or daytime dozing.",
    explanation:
      "Sleep can shift for many reasons — light, noise, pain, daytime activity, medicines or mood. Noticing patterns is more useful than any single night.",
    suggestions: [
      "Keep a steady wind-down routine.",
      "Daylight and a little activity during the day can help.",
      "Keep night-time interactions quiet and reassuring.",
    ],
    nextSteps: [
      "Record sleep notes in the journal for a week or two.",
      "Bring the notes to the next appointment.",
    ],
    whenToSeekAdvice: [
      "If sleep changes suddenly or comes with pain, breathlessness or new confusion.",
      "Never change medicine timing without asking a doctor or pharmacist.",
    ],
    reviewed: false,
  },
  {
    id: "refusal",
    title: "Refusal of everyday activities",
    summary: "When washing, dressing or eating is turned down.",
    explanation:
      "A “no” often has a reason — feeling rushed, cold, embarrassed, unwell or unsure what's being asked. It is rarely about you.",
    suggestions: [
      "Step back and try again a little later.",
      "Break the task into one small step at a time.",
      "Offer two simple choices.",
      "Respect dignity: privacy, warmth, their own pace.",
    ],
    nextSteps: [
      "Note what time of day and what approach went better.",
      "Share what works in the handover.",
    ],
    whenToSeekAdvice: [
      "If refusing food or drink continues for more than a day or two.",
      "If refusal comes with signs of pain or illness.",
    ],
    reviewed: false,
  },
  {
    id: "familiar-routines",
    title: "Maintaining familiar routines",
    summary: "Small, steady structures that make days feel predictable.",
    explanation:
      "Familiar patterns can reduce the effort of each day. Routines work best when they follow the person's lifelong habits.",
    suggestions: [
      "Keep key moments at similar times — meals, walks, calls.",
      "Use the Life Story section to note lifelong preferences.",
      "Change one thing at a time.",
    ],
    nextSteps: ["Write the daily rhythm into the care plan.", "Share it with anyone who helps."],
    whenToSeekAdvice: ["If a routine suddenly becomes much harder to follow."],
    reviewed: false,
  },
  {
    id: "meaningful-activities",
    title: "Meaningful activities & reminiscence",
    summary: "Time together that feels purposeful and enjoyable.",
    explanation:
      "Activities that connect to someone's interests and history can bring comfort and connection. Enjoyment matters more than completing anything.",
    suggestions: [
      "Look through photos or music from earlier years together.",
      "Join in practical tasks they've always enjoyed.",
      "Follow their lead; stop if it's tiring or upsetting.",
    ],
    nextSteps: [
      "Add favourite music, places and topics to the Life Story.",
      "Note what brought a smile.",
    ],
    whenToSeekAdvice: [
      "If memories bring strong distress, a professional can suggest gentler approaches.",
    ],
    reviewed: false,
  },
  {
    id: "sharing-responsibilities",
    title: "Sharing responsibilities with family",
    summary: "Spreading the load so no one carries it all.",
    explanation:
      "Care often falls to one person by default. Making tasks visible helps others offer specific help.",
    suggestions: [
      "Assign named tasks in the care plan rather than asking for “help”.",
      "Use handover notes so everyone has the same picture.",
      "Agree how decisions get made.",
    ],
    nextSteps: ["Invite family to the care team.", "Hold a short regular check-in."],
    whenToSeekAdvice: [
      "If disagreement is stopping decisions, a social worker or mediator may help.",
    ],
    reviewed: false,
  },
  {
    id: "caregiver-wellbeing",
    title: "Looking after your own wellbeing",
    summary: "You matter too. Rest is part of care.",
    explanation:
      "Caring is demanding. Tiredness, frustration and sadness are common, and none of them mean you're doing it wrong.",
    suggestions: [
      "Protect small breaks — even 15 minutes.",
      "Say yes when help is offered, and be specific.",
      "Keep one thing that's just for you.",
    ],
    nextSteps: [
      "Write a private note about how you're doing.",
      "Look up local carer support groups.",
    ],
    whenToSeekAdvice: [
      "If you feel overwhelmed, hopeless or unable to cope, speak to your own doctor.",
      "If you are in crisis, contact emergency services or a crisis line now.",
    ],
    reviewed: false,
  },
];

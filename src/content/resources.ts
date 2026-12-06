/**
 * Resource library content. Every entry is an editorial summary written for this
 * prototype. `review.status` stays "not-reviewed" until a qualified professional
 * has actually reviewed it — never mark an entry reviewed without that happening.
 * "Further reading" links point to the organisation's public page, not a citation
 * of a specific claim.
 */

export type ResourceCategory =
  | "Understanding dementia"
  | "Dementia types"
  | "Everyday care & communication"
  | "Preparing for appointments"
  | "Supporting caregivers"
  | "Changes & uncertainty"
  | "Finding support";

export const resourceCategories: ResourceCategory[] = [
  "Understanding dementia",
  "Dementia types",
  "Everyday care & communication",
  "Preparing for appointments",
  "Supporting caregivers",
  "Changes & uncertainty",
  "Finding support",
];

export type Resource = {
  slug: string;
  title: string;
  summary: string;
  category: ResourceCategory;
  /** Estimated from word count; omitted when not meaningful. */
  readingMinutes?: number;
  sections: { heading: string; body: string[] }[];
  source: { label: string; note: string };
  furtherReading?: { label: string; url: string }[];
  review: { status: "not-reviewed"; drafted: string; reviewer: null };
};

const editorial = {
  label: "Cogniscreen editorial summary",
  note: "Plain-language general education written for this prototype.",
};
const draft = { status: "not-reviewed" as const, drafted: "2026-10", reviewer: null };

const who = {
  label: "World Health Organization — Dementia fact sheet",
  url: "https://www.who.int/news-room/fact-sheets/detail/dementia",
};
const nia = {
  label: "US National Institute on Aging — Alzheimer's and dementia",
  url: "https://www.nia.nih.gov/health/alzheimers-and-dementia",
};
const alzuk = { label: "Alzheimer's Society (UK)", url: "https://www.alzheimers.org.uk/" };
const ardsi = {
  label: "Alzheimer's & Related Disorders Society of India",
  url: "https://ardsi.org/",
};

export const resources: Resource[] = [
  {
    slug: "what-is-dementia",
    title: "What dementia is — and what it isn't",
    summary:
      "Dementia is an umbrella term for changes in thinking, memory and daily functioning that are more than ordinary ageing.",
    category: "Understanding dementia",
    readingMinutes: 4,
    sections: [
      {
        heading: "An umbrella term",
        body: [
          "Dementia describes a group of symptoms — changes in memory, thinking, reasoning, language or behaviour — that are significant enough to affect everyday life. It is not a single disease, and it is not a normal part of growing older.",
          "Many different conditions can cause these symptoms. Some changes in memory have other, treatable causes, which is one reason a professional assessment matters.",
        ],
      },
      {
        heading: "What it isn't",
        body: [
          "Occasionally forgetting a name or misplacing keys is common at any age. Only a qualified clinician can assess whether changes point to dementia or something else.",
        ],
      },
      {
        heading: "Why noticing matters",
        body: [
          "Writing down what you notice — when, how often, what helped — can make conversations with professionals clearer. Observations are your perspective, not a diagnosis.",
        ],
      },
    ],
    source: editorial,
    furtherReading: [who, nia],
    review: draft,
  },
  {
    slug: "types-of-dementia-overview",
    title: "Different types of dementia: a general overview",
    summary:
      "Alzheimer's disease, vascular dementia, Lewy body dementia and frontotemporal dementia are among the most commonly described types.",
    category: "Dementia types",
    readingMinutes: 5,
    sections: [
      {
        heading: "Before you read",
        body: [
          "This is general education. It cannot tell you which type, if any, applies to someone you care for. Symptoms overlap a great deal, and only a clinical assessment can determine a cause. Cogniscreen never infers a dementia type from observations or activities.",
        ],
      },
      {
        heading: "Commonly described types",
        body: [
          "Alzheimer's disease is the most frequently described cause of dementia.",
          "Vascular dementia is associated with reduced blood flow to the brain.",
          "Dementia with Lewy bodies and frontotemporal dementia are other recognised forms. Some people have more than one type (often called mixed dementia).",
        ],
      },
      {
        heading: "Asking about it",
        body: [
          "If you'd like to understand what's behind the changes you're seeing, it's reasonable to ask a clinician what assessments they recommend and what the results mean.",
        ],
      },
    ],
    source: editorial,
    furtherReading: [nia, alzuk],
    review: draft,
  },
  {
    slug: "calm-communication",
    title: "Gentle communication in everyday moments",
    summary:
      "Small adjustments — one question at a time, a calm pace, fewer corrections — can make conversations easier for everyone.",
    category: "Everyday care & communication",
    readingMinutes: 4,
    sections: [
      {
        heading: "Slow the pace",
        body: [
          "Speak calmly, use short sentences and leave time for an answer. Offer one question or choice at a time.",
        ],
      },
      {
        heading: "Connection over correction",
        body: [
          "If a detail is wrong but harmless, responding to the feeling behind it often matters more than the fact. Every person is different — notice what seems to help your family member.",
        ],
      },
      {
        heading: "Reduce distractions",
        body: [
          "A quieter room, good lighting and facing the person can make it easier to follow a conversation.",
        ],
      },
    ],
    source: editorial,
    furtherReading: [alzuk],
    review: draft,
  },
  {
    slug: "daily-routines",
    title: "Building routines that feel steady",
    summary:
      "Predictable rhythms for meals, rest and activity can reduce stress for both the person and the caregiver.",
    category: "Everyday care & communication",
    readingMinutes: 3,
    sections: [
      {
        heading: "Familiar rhythms",
        body: [
          "Keeping meals, walks and rest at similar times each day can help the day feel more predictable.",
          "Build in activities the person has long enjoyed — music, gardening, prayer, cooking — adapted to what feels comfortable now.",
        ],
      },
      {
        heading: "Leave room for flexibility",
        body: ["Good days and harder days both happen. A routine is a support, not a test."],
      },
    ],
    source: editorial,
    review: draft,
  },
  {
    slug: "preparing-for-an-appointment",
    title: "Preparing for a medical appointment",
    summary:
      "A short list of questions and a few recent, specific observations can make limited appointment time more useful.",
    category: "Preparing for appointments",
    readingMinutes: 4,
    sections: [
      {
        heading: "Before you go",
        body: [
          "Write down your top three questions. Note recent changes with approximate dates and examples, and list current medicines.",
          "Cogniscreen's appointment preparation page can help you organise this — it remains your own summary, not a clinical report.",
        ],
      },
      {
        heading: "During the visit",
        body: [
          "It's fine to ask the clinician to slow down, repeat or write something down. Ask what the next steps are and who to contact with questions.",
        ],
      },
      {
        heading: "Afterwards",
        body: [
          "Record follow-up actions while they're fresh, and share them with the family members who need to know.",
        ],
      },
    ],
    source: editorial,
    furtherReading: [nia],
    review: draft,
  },
  {
    slug: "caring-for-the-caregiver",
    title: "Looking after yourself as a caregiver",
    summary:
      "Caregiving is demanding. Rest, support and asking for help are part of caring well, not a sign of failing.",
    category: "Supporting caregivers",
    readingMinutes: 4,
    sections: [
      {
        heading: "Notice your own limits",
        body: [
          "Tiredness, frustration and grief are common feelings for caregivers. They don't mean you're doing it wrong.",
        ],
      },
      {
        heading: "Share the load",
        body: [
          "Even small, regular help — another family member covering one evening a week — can make a difference. Clear handovers make sharing easier.",
        ],
      },
      {
        heading: "If you're struggling",
        body: [
          "If you feel overwhelmed or unsafe, speak to a doctor, a counsellor or a local support helpline. In an emergency, contact your local emergency number.",
        ],
      },
    ],
    source: editorial,
    furtherReading: [alzuk, ardsi],
    review: draft,
  },
  {
    slug: "living-with-uncertainty",
    title: "Living with change and uncertainty",
    summary:
      "Changes can be gradual and uneven. It's normal not to know what comes next — and it's okay to ask professionals what to expect.",
    category: "Changes & uncertainty",
    readingMinutes: 3,
    sections: [
      {
        heading: "Uneven days",
        body: [
          "Abilities can vary from day to day and even within a day. A single difficult day doesn't necessarily mean a lasting change.",
        ],
      },
      {
        heading: "Asking about the future",
        body: [
          "Every person's experience is different. Cogniscreen doesn't predict how anyone's health will change; a clinician who knows the person is best placed to talk about what may lie ahead.",
        ],
      },
    ],
    source: editorial,
    review: draft,
  },
  {
    slug: "finding-support",
    title: "Finding professional and community support",
    summary:
      "Doctors, memory services, social workers, support groups and helplines can each help in different ways.",
    category: "Finding support",
    readingMinutes: 3,
    sections: [
      {
        heading: "Where to start",
        body: [
          "A family doctor or general practitioner is often the first step and can refer to specialist services.",
          "National and local dementia organisations frequently run helplines, information services and caregiver groups.",
        ],
      },
      {
        heading: "Community",
        body: [
          "Support groups — in person or online — can connect you with people who understand what you're going through.",
        ],
      },
    ],
    source: editorial,
    furtherReading: [ardsi, alzuk, who],
    review: draft,
  },
];

export function getResource(slug: string): Resource | undefined {
  return resources.find((r) => r.slug === slug);
}

/** Pure filter used by the library page (tested). */
export function filterResources(
  list: Resource[],
  opts: {
    query: string;
    category: ResourceCategory | "All";
    bookmarkedOnly: boolean;
    bookmarks: string[];
  },
): Resource[] {
  const q = opts.query.trim().toLowerCase();
  return list.filter((r) => {
    if (opts.category !== "All" && r.category !== opts.category) return false;
    if (opts.bookmarkedOnly && !opts.bookmarks.includes(r.slug)) return false;
    if (!q) return true;
    return [r.title, r.summary, r.category, ...r.sections.flatMap((s) => [s.heading, ...s.body])]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
}

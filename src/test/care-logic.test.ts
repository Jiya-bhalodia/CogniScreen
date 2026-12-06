import { describe, expect, it } from "vitest";
import { taskState, weeklySummary, visibleHandovers } from "@/lib/care-logic";
import type { CareTask, Observation } from "@/services/care-types";

const now = new Date(2026, 9, 30, 12, 0, 0);
const obs = (
  id: string,
  daysAgo: number,
  category: Observation["category"] = "Sleep",
): Observation => ({
  id,
  category,
  title: id,
  note: id,
  author: "Maya",
  occurredAt: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
  createdAt: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
});

describe("task states", () => {
  it("past due and not done is Overdue", () =>
    expect(taskState({ done: false, dueDate: "2026-10-29" }, now)).toBe("Overdue"));
  it("today or tomorrow is Due soon", () => {
    expect(taskState({ done: false, dueDate: "2026-10-30" }, now)).toBe("Due soon");
    expect(taskState({ done: false, dueDate: "2026-10-31" }, now)).toBe("Due soon");
  });
  it("two or more days away is Upcoming", () =>
    expect(taskState({ done: false, dueDate: "2026-11-01" }, now)).toBe("Upcoming"));
  it("done is Completed even when past due", () =>
    expect(taskState({ done: true, dueDate: "2026-10-01" }, now)).toBe("Completed"));
});

describe("weekly overview", () => {
  it("does not compare periods when the previous week has too few entries", () => {
    const s = weeklySummary([obs("a", 1), obs("b", 2), obs("c", 3), obs("d", 8)], [], now);
    expect(s.canCompare).toBe(false);
    expect(s.changes).toEqual([]);
  });
  it("describes count changes neutrally when both weeks have enough entries", () => {
    const s = weeklySummary(
      [
        obs("a", 1),
        obs("b", 2),
        obs("c", 3, "Mood"),
        obs("d", 8, "Mood"),
        obs("e", 9, "Mood"),
        obs("f", 10, "Mood"),
      ],
      [] as CareTask[],
      now,
    );
    expect(s.canCompare).toBe(true);
    expect(s.changes).toContain(
      "You recorded more sleep-related observations this week (2) than the week before (0).",
    );
    expect(s.changes).toContain(
      "You recorded fewer mood-related observations this week (1) than the week before (3).",
    );
  });
});

describe("handover privacy", () => {
  it("hides other people's private notes", () => {
    const notes = [
      { id: 1, author: "Maya", visibility: "private" as const },
      { id: 2, author: "Daniel", visibility: "private" as const },
      { id: 3, author: "Daniel", visibility: "shared" as const },
    ];
    expect(visibleHandovers(notes, "Maya").map((n) => n.id)).toEqual([1, 3]);
  });
});

import { filterResources, resources } from "@/content/resources";

describe("resource library filter", () => {
  it("search matches article text", () => {
    const r = filterResources(resources, {
      query: "routine",
      category: "All",
      bookmarkedOnly: false,
      bookmarks: [],
    });
    expect(r.map((x) => x.slug)).toContain("daily-routines");
  });
  it("category filter excludes other categories", () => {
    const r = filterResources(resources, {
      query: "",
      category: "Dementia types",
      bookmarkedOnly: false,
      bookmarks: [],
    });
    expect(r.every((x) => x.category === "Dementia types")).toBe(true);
    expect(r.length).toBe(1);
  });
  it("saved-only shows just bookmarks", () => {
    const r = filterResources(resources, {
      query: "",
      category: "All",
      bookmarkedOnly: true,
      bookmarks: ["finding-support"],
    });
    expect(r.map((x) => x.slug)).toEqual(["finding-support"]);
  });
  it("no resource is marked as professionally reviewed", () => {
    expect(
      resources.every((x) => x.review.status === "not-reviewed" && x.review.reviewer === null),
    ).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { objects } from "@/data/objects";
import {
  averageMemoryScore,
  memoryStudySecondsRemaining,
  MEMORY_STUDY_SECONDS,
  createDelayedOptions,
  createMemoryTargets,
  createRecallOptions,
  scoreRecall,
  toggleSelection,
} from "@/lib/memory-activity";

const fixedRandom = () => 0.25;

describe("visual memory activity rules", () => {
  it("uses a 30-second study period that does not restart on refresh", () => {
    expect(MEMORY_STUDY_SECONDS).toBe(30);
    expect(memoryStudySecondsRemaining(1000, 11000)).toBe(20);
    expect(memoryStudySecondsRemaining(1000, 31000)).toBe(0);
  });
  it("includes the 64 requested items in their six categories", () => {
    expect(objects).toHaveLength(64);
    expect(new Set(objects.map((item) => item.category))).toEqual(
      new Set([
        "Animals",
        "Food",
        "Everyday objects",
        "Nature",
        "Arts and leisure",
        "Transport and places",
      ]),
    );
    expect(new Set(objects.map((item) => item.id)).size).toBe(64);
    expect(objects.every((item) => item.label.length > 0 && item.emoji.length > 0)).toBe(true);
  });

  it("chooses five different targets spanning at least three categories", () => {
    const targets = createMemoryTargets(fixedRandom);

    expect(targets).toHaveLength(5);
    expect(new Set(targets.map((item) => item.id)).size).toBe(5);
    expect(new Set(targets.map((item) => item.category)).size).toBeGreaterThanOrEqual(3);
  });

  it("builds 16 recall choices from five targets and eleven other items", () => {
    const targets = createMemoryTargets(fixedRandom);
    const options = createRecallOptions(
      targets.map((item) => item.id),
      fixedRandom,
    );

    expect(options).toHaveLength(16);
    expect(new Set(options.map((item) => item.id)).size).toBe(16);
    expect(options.filter((item) => targets.some((target) => target.id === item.id))).toHaveLength(
      5,
    );
  });

  it("builds ten delayed choices with five new items", () => {
    const targets = createMemoryTargets(fixedRandom);
    const targetIds = targets.map((item) => item.id);
    const recall = createRecallOptions(targetIds, fixedRandom);
    const delayed = createDelayedOptions(
      targetIds,
      recall.map((item) => item.id),
      fixedRandom,
    );

    expect(delayed).toHaveLength(10);
    expect(new Set(delayed.map((item) => item.id)).size).toBe(10);
    expect(delayed.filter((item) => targetIds.includes(item.id))).toHaveLength(5);
    expect(
      delayed.every(
        (item) => targetIds.includes(item.id) || !recall.some((prior) => prior.id === item.id),
      ),
    ).toBe(true);
  });

  it("allows five selections, rejects a sixth, and allows clearing a selection", () => {
    const five = ["a", "b", "c", "d", "e"];
    expect(toggleSelection(five, "f")).toEqual({ selected: five, limitReached: true });
    expect(toggleSelection(five, "c")).toEqual({
      selected: ["a", "b", "d", "e"],
      limitReached: false,
    });
  });

  it("scores correct picks minus half a point per wrong pick, out of five", () => {
    expect(
      scoreRecall(["a", "b", "c", "d", "e"], ["a", "b", "wrong-1", "wrong-2", "wrong-3"]),
    ).toBe(10);
  });

  it("floors a negative recall total at zero", () => {
    expect(
      scoreRecall(
        ["a", "b", "c", "d", "e"],
        ["wrong-1", "wrong-2", "wrong-3", "wrong-4", "wrong-5"],
      ),
    ).toBe(0);
  });

  it("rounds the mean of recall and delayed-recall scores", () => {
    expect(averageMemoryScore(72, 85)).toBe(79);
    expect(averageMemoryScore(72, null)).toBeNull();
  });
});

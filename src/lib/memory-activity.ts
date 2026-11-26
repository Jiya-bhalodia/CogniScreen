import { objects, type MemoryObject } from "@/data/objects";

export const MEMORY_STUDY_SECONDS = 30;
export const MEMORY_SELECTION_LIMIT = 5;

export type RandomSource = () => number;

function takeRandom<T>(items: T[], count: number, random: RandomSource): T[] {
  const pool = [...items];
  const picked: T[] = [];

  while (picked.length < count && pool.length > 0) {
    const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    const item = pool.splice(index, 1)[0];
    if (item !== undefined) picked.push(item);
  }

  return picked;
}

function shuffle<T>(items: T[], random: RandomSource): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.min(index, Math.floor(random() * (index + 1)));
    const current = shuffled[index];
    const replacement = shuffled[swapIndex];
    if (current === undefined || replacement === undefined) continue;
    shuffled[index] = replacement;
    shuffled[swapIndex] = current;
  }
  return shuffled;
}

export function createMemoryTargets(random: RandomSource = Math.random): MemoryObject[] {
  const categories = [...new Set(objects.map((item) => item.category))];
  const selectedCategories = takeRandom(categories, 3, random);
  const selected = selectedCategories.flatMap((category) =>
    takeRandom(
      objects.filter((item) => item.category === category),
      1,
      random,
    ),
  );
  const selectedIds = new Set(selected.map((item) => item.id));
  const remaining = objects.filter((item) => !selectedIds.has(item.id));

  return shuffle([...selected, ...takeRandom(remaining, 5 - selected.length, random)], random);
}

export function createRecallOptions(
  targetIds: string[],
  random: RandomSource = Math.random,
): MemoryObject[] {
  const targets = objects.filter((item) => targetIds.includes(item.id));
  const targetSet = new Set(targets.map((item) => item.id));
  const distractors = takeRandom(
    objects.filter((item) => !targetSet.has(item.id)),
    11,
    random,
  );
  return shuffle([...targets, ...distractors], random);
}

export function createDelayedOptions(
  targetIds: string[],
  earlierOptionIds: string[],
  random: RandomSource = Math.random,
): MemoryObject[] {
  const targets = objects.filter((item) => targetIds.includes(item.id));
  const excluded = new Set([...targetIds, ...earlierOptionIds]);
  const newItems = takeRandom(
    objects.filter((item) => !excluded.has(item.id)),
    5,
    random,
  );
  return shuffle([...targets, ...newItems], random);
}

export function toggleSelection(
  selected: string[],
  id: string,
  limit = MEMORY_SELECTION_LIMIT,
): {
  selected: string[];
  limitReached: boolean;
} {
  if (selected.includes(id)) {
    return { selected: selected.filter((itemId) => itemId !== id), limitReached: false };
  }
  if (selected.length >= limit) return { selected, limitReached: true };
  return { selected: [...selected, id], limitReached: false };
}

export function scoreRecall(targetIds: string[], selectedIds: string[]): number {
  const targets = new Set(targetIds);
  const selected = new Set(selectedIds);
  if (targets.size === 0) return 0;

  let correct = 0;
  let wrong = 0;
  selected.forEach((id) => {
    if (targets.has(id)) correct += 1;
    else wrong += 1;
  });

  return Math.round((Math.max(0, correct - wrong * 0.5) / 5) * 100);
}

export function averageMemoryScore(
  recallScore: number | null,
  delayedScore: number | null,
): number | null {
  if (recallScore === null || delayedScore === null) return null;
  return Math.round((recallScore + delayedScore) / 2);
}
/** Uses a persisted start time so reloading does not restart the study period. */
export function memoryStudySecondsRemaining(startedAt: number, now = Date.now()): number {
  return Math.max(
    0,
    Math.min(MEMORY_STUDY_SECONDS, MEMORY_STUDY_SECONDS - Math.floor((now - startedAt) / 1000)),
  );
}

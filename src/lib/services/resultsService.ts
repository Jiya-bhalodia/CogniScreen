import { readJson, writeJson } from "./storage";
import { getCurrentUser } from "@/services/auth";

export interface ActivityResult {
  id: string;
  user_id: string;
  /** 0-100 integers */
  cognitive_score: number;
  memory_score: number;
  speech_score: number;
  transcript: string;
  details: Record<string, unknown>;
  /** ISO timestamp */
  timestamp: string;
}

export interface ResultsService {
  save(
    result: Omit<ActivityResult, "id" | "timestamp"> &
      Partial<Pick<ActivityResult, "id" | "timestamp">>,
  ): Promise<ActivityResult>;
  list(): Promise<ActivityResult[]>;
  get(id: string): Promise<ActivityResult | null>;
  remove(id: string): Promise<void>;
}

const KEY = "cogniscreen-results";
async function scopedResults() {
  const user = await getCurrentUser();
  return { userId: user?.id ?? "signed-out", key: `${KEY}:${user?.id ?? "signed-out"}` };
}
export const clampScore = (n: number) =>
  Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));

// TODO: connect backend
export const localResultsService: ResultsService = {
  async save(input) {
    const result: ActivityResult = {
      ...input,
      id:
        input.id ??
        (typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : String(Date.now())),
      timestamp: input.timestamp ?? new Date().toISOString(),
      cognitive_score: clampScore(input.cognitive_score),
      memory_score: clampScore(input.memory_score),
      speech_score: clampScore(input.speech_score),
    };
    const scope = await scopedResults();
    const all = readJson<ActivityResult[]>(scope.key, []).filter((r) => r.id !== result.id);
    writeJson(scope.key, [{ ...result, user_id: scope.userId }, ...all]);
    return result;
  },
  async list() {
    const scope = await scopedResults();
    return readJson<ActivityResult[]>(scope.key, []).sort((a, b) =>
      b.timestamp.localeCompare(a.timestamp),
    );
  },
  async get(id) {
    const scope = await scopedResults();
    return readJson<ActivityResult[]>(scope.key, []).find((r) => r.id === id) ?? null;
  },
  async remove(id) {
    const scope = await scopedResults();
    writeJson(
      scope.key,
      readJson<ActivityResult[]>(scope.key, []).filter((r) => r.id !== id),
    );
  },
};

export const resultsService: ResultsService = localResultsService;

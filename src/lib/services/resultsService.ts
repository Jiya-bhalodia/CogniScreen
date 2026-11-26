import { readJson, writeJson } from "./storage";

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
  save(result: Omit<ActivityResult, "id" | "timestamp"> & Partial<Pick<ActivityResult, "id" | "timestamp">>): Promise<ActivityResult>;
  list(): Promise<ActivityResult[]>;
  get(id: string): Promise<ActivityResult | null>;
  remove(id: string): Promise<void>;
}

const KEY = "cogniscreen-results";
export const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));

// TODO: connect backend
export const localResultsService: ResultsService = {
  async save(input) {
    const result: ActivityResult = {
      ...input,
      id: input.id ?? (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())),
      timestamp: input.timestamp ?? new Date().toISOString(),
      cognitive_score: clampScore(input.cognitive_score),
      memory_score: clampScore(input.memory_score),
      speech_score: clampScore(input.speech_score),
    };
    const all = readJson<ActivityResult[]>(KEY, []).filter((r) => r.id !== result.id);
    writeJson(KEY, [result, ...all]);
    return result;
  },
  async list() {
    return readJson<ActivityResult[]>(KEY, []).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },
  async get(id) {
    return readJson<ActivityResult[]>(KEY, []).find((r) => r.id === id) ?? null;
  },
  async remove(id) {
    writeJson(KEY, readJson<ActivityResult[]>(KEY, []).filter((r) => r.id !== id));
  },
};

export const resultsService: ResultsService = localResultsService;

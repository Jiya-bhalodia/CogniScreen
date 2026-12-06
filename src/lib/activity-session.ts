import { useSyncExternalStore } from "react";
import { readJson, writeJson } from "@/lib/services/storage";
import type { SpeechAnalysisResult } from "@/lib/services/speechService";

export type SpeechResult = SpeechAnalysisResult | null;
export type SessionScores = {
  cognitive: number | null;
  memory: number | null;
  speech: number | null;
};

export type ActivitySession = {
  cognitiveAnswers: Record<string, string>;
  cognitiveScreenIndex: number;
  memoryTargets: string[];
  /** 3 words to remember, asked again later */
  cognitiveWords: string[];
  recallSelection: string[];
  recallOptions: string[];
  delayedOptions: string[];
  recallScore: number | null;
  delayedScore: number | null;
  recallSubmitted: boolean;
  delayedSubmitted: boolean;
  memoryStudyStartedAt: number | null;
  speechPrompt: string | null;
  speechResult: SpeechResult;
  speechSkipped: boolean;
  delayedSelection: string[];
  scores: SessionScores;
  reasoningAnswers: string[];
  reasoningQuestions: string[];
  cognitiveDetails: Record<string, number>;
  cognitive_score: number | null;
  savedResultId: string | null;
  startedAt: string | null;
};

const KEY = "cogniscreen-activity-session";
let scopedKey = KEY;
export const emptySession: ActivitySession = {
  cognitiveAnswers: {},
  cognitiveScreenIndex: 0,
  memoryTargets: [],
  cognitiveWords: [],
  recallSelection: [],
  speechResult: null,
  speechSkipped: false,
  delayedSelection: [],
  scores: { cognitive: null, memory: null, speech: null },
  reasoningAnswers: [],
  reasoningQuestions: [],
  cognitiveDetails: {},
  cognitive_score: null,
  savedResultId: null,
  startedAt: null,
  recallOptions: [],
  delayedOptions: [],
  recallScore: null,
  delayedScore: null,
  recallSubmitted: false,
  delayedSubmitted: false,
  memoryStudyStartedAt: null,
  speechPrompt: null,
};

let state: ActivitySession = emptySession;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const raw = window.localStorage.getItem("cogniscreen-local-session");
  const session = raw ? (JSON.parse(raw) as { id?: string }) : null;
  scopedKey = session?.id ? `${KEY}:${session.id}` : KEY;
  state = { ...emptySession, ...readJson<Partial<ActivitySession>>(scopedKey, {}) };
}

if (typeof window !== "undefined") {
  window.addEventListener("cogniscreen-auth-change", () => {
    loaded = false;
    ensureLoaded();
    listeners.forEach((listener) => listener());
  });
}

export const sessionStore = {
  get(): ActivitySession {
    ensureLoaded();
    return state;
  },
  set(patch: Partial<ActivitySession> | ((s: ActivitySession) => Partial<ActivitySession>)) {
    ensureLoaded();
    const p = typeof patch === "function" ? patch(state) : patch;
    state = { ...state, ...p };
    writeJson(scopedKey, state);
    listeners.forEach((l) => l());
  },
  reset() {
    state = { ...emptySession, startedAt: new Date().toISOString() };
    writeJson(scopedKey, state);
    listeners.forEach((l) => l());
  },
  clearCompleted(resultId: string) {
    state = { ...emptySession, savedResultId: resultId };
    writeJson(scopedKey, state);
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

/** In-progress activity state, persisted so a refresh never loses progress. */
export function useActivitySession() {
  const s = useSyncExternalStore(sessionStore.subscribe, sessionStore.get, () => emptySession);
  return [s, sessionStore.set] as const;
}

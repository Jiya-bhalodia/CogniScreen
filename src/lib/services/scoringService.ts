import { scoreRecall } from "@/lib/memory-activity";
import type { ActivitySession } from "@/lib/activity-session";

export type CognitiveAnswers = Record<string, string>;
export type CognitiveScoreDetails = {
  orientation: number;
  place: number;
  serialSevens: number;
  wordRecall: number;
  sentenceRepetition: number;
  letterFluency: number;
  animalFluency: number;
  reasoning: number;
  total: number;
  cognitive_score: number;
};

export function levenshteinDistance(left: string, right: string): number {
  const a = Array.from(left);
  const b = Array.from(right);
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }

  return previous[b.length] ?? 0;
}

export function seasonForIndianMonth(month: number): string {
  if (month >= 3 && month <= 5) return "Summer";
  if (month >= 6 && month <= 9) return "Monsoon";
  if (month >= 10 && month <= 11) return "Autumn";
  if (month === 12 || month === 1) return "Winter";
  if (month === 2) return "Spring";
  return "";
}

const cleanWords = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

function scoreFluency(values: string[], thresholds: number[]): number {
  const unique = new Set(values.map(cleanWords).filter(Boolean));
  const count = unique.size;
  const score = thresholds.findIndex((threshold) => count > threshold);
  return score === -1 ? 0 : 7 - score;
}

function scoreSentence(answer: string, expected: string): number {
  const normalizedAnswer = answer
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .trim();
  const normalizedExpected = expected
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "")
    .trim();
  const distance = levenshteinDistance(normalizedAnswer, normalizedExpected);
  if (distance <= 2) return 2;
  if (distance <= 6) return 1;
  return 0;
}

// TODO: AI-based scoring of the open-ended answers will replace these simple checks later.
function scoreCorrectAnswers(
  answers: CognitiveAnswers,
  session: ActivitySession,
): CognitiveScoreDetails {
  const today = new Date();
  const day = today.toLocaleDateString("en-US", { weekday: "long" });
  const month = today.toLocaleDateString("en-US", { month: "long" });
  const year = String(today.getFullYear());
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const monthNumber = today.getMonth() + 1;
  const orientation =
    Number(answers["day"]?.trim().toLocaleLowerCase() === day.toLocaleLowerCase()) +
    Number(answers["month"]?.trim().toLocaleLowerCase() === month.toLocaleLowerCase()) +
    Number(answers["year"]?.trim() === year) +
    Number(
      answers["season"]?.trim().toLocaleLowerCase() ===
        seasonForIndianMonth(monthNumber).toLocaleLowerCase(),
    );
  const place = ["city", "state", "country"].reduce(
    (points, key) => points + Number((answers[key] ?? "").trim().length >= 2),
    0,
  );
  const expectedSerial = ["93", "86", "79", "72", "65"];
  const serialSevens = expectedSerial.reduce(
    (points, expected, index) =>
      points + Number(answers[`serial${index + 1}`]?.trim() === expected),
    0,
  );
  const wordRecall = session.cognitiveWords.reduce((points, word, index) => {
    const given = answers[`recall${index + 1}`] ?? "";
    return (
      points +
      Number(
        levenshteinDistance(cleanWords(given), cleanWords(word)) <= 2 &&
          cleanWords(given).length > 0,
      )
    );
  }, 0);
  const sentenceRepetition = scoreSentence(
    answers["sentence"] ?? "",
    answers["sentencePrompt"] ?? "",
  );
  const letterValues = (answers["letterWords"] ?? "")
    .split(/[\s,;]+/)
    .filter(Boolean)
    .filter((word) => cleanWords(word).startsWith(cleanWords(answers["letter"] ?? "")));
  const letterFluency = scoreFluency(letterValues, [14, 10, 7, 5, 3, 1, 0]);
  const animalFluency = scoreFluency(
    (answers["animalWords"] ?? "").split(/[\s,;]+/).filter(Boolean),
    [16, 13, 10, 7, 5, 2, 0],
  );
  const reasoning = session.reasoningAnswers.reduce((points, expected, index) => {
    const given = (answers[`reasoning${index + 1}`] ?? "").trim().toLocaleLowerCase();
    return points + Number(given !== "" && given === expected.trim().toLocaleLowerCase()) * 2;
  }, 0);
  const total =
    orientation +
    place +
    serialSevens +
    wordRecall +
    sentenceRepetition +
    letterFluency +
    animalFluency +
    reasoning;

  return {
    orientation,
    place,
    serialSevens,
    wordRecall,
    sentenceRepetition,
    letterFluency,
    animalFluency,
    reasoning,
    total,
    cognitive_score: Math.round((total / 37) * 100),
  };
}

export async function scoreCognitiveWithAI(
  answers: CognitiveAnswers,
  session: ActivitySession,
): Promise<{ score: number; details: CognitiveScoreDetails & { ai_scored: boolean } }> {
  const local = scoreCorrectAnswers(answers, session);
  try {
    const { getSupabase } = await import("@/lib/supabase");
    const {
      data: { session: authSession },
    } = await getSupabase().auth.getSession();
    if (!authSession?.access_token) throw new Error("No session");
    const words = (v: string) =>
      v
        .split(/[\s,;]+/)
        .filter(Boolean)
        .slice(0, 60);
    const response = await fetch("/api/score", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authSession.access_token}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        target_words: session.cognitiveWords,
        typed_words: [1, 2, 3].map((n) => answers[`recall${n}`] ?? ""),
        target_sentence: answers["sentencePrompt"] ?? "",
        typed_sentence: answers["sentence"] ?? "",
        letter: answers["letter"] ?? "",
        letter_words: words(answers["letterWords"] ?? ""),
        animal_words: words(answers["animalWords"] ?? ""),
        city: answers["city"] ?? "",
        state: answers["state"] ?? "",
        country: answers["country"] ?? "",
      }),
    });
    if (!response.ok) throw new Error("AI scoring failed");
    const { validateAIScoreResponse, mergeAIScore } = await import("@/lib/services/aiScore");
    const parsed = validateAIScoreResponse(await response.json());
    if (!parsed.success) throw new Error("Invalid score");
    const ai = parsed.data;
    ai.letter_valid = Math.min(
      ai.letter_valid,
      new Set(words(answers["letterWords"] ?? "").map((x) => x.trim().toLowerCase())).size,
    );
    ai.animals_valid = Math.min(
      ai.animals_valid,
      new Set(words(answers["animalWords"] ?? "").map((x) => x.trim().toLowerCase())).size,
    );
    const details = mergeAIScore(local, ai);
    return { score: details.cognitive_score, details };
  } catch {
    return { score: local.cognitive_score, details: { ...local, ai_scored: false } };
  }
}

export interface ScoringService {
  scoreCognitive(answers: CognitiveAnswers, session: ActivitySession): number;
  scoreMemory(targets: string[], selected: string[]): number;
  scoreSpeech(transcript: string): number;
}

export const scoringService: ScoringService = {
  scoreCognitive(answers, session) {
    return scoreCorrectAnswers(answers, session).cognitive_score;
  },
  scoreMemory(targets, selected) {
    return scoreRecall(targets, selected);
  },
  scoreSpeech(transcript) {
    const words = transcript.trim().split(/\s+/).filter(Boolean);
    const uniqueWords = new Set(words.map((word) => word.toLocaleLowerCase())).size;
    return Math.min(100, Math.round((uniqueWords / 30) * 100));
  },
};

export function getCognitiveScoreDetails(
  answers: CognitiveAnswers,
  session: ActivitySession,
): CognitiveScoreDetails {
  return scoreCorrectAnswers(answers, session);
}

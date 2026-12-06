import { describe, expect, it } from "vitest";
import {
  getCognitiveScoreDetails,
  levenshteinDistance,
  seasonForIndianMonth,
} from "@/lib/services/scoringService";
import { emptySession, type ActivitySession } from "@/lib/activity-session";

function makeSession(overrides: Partial<ActivitySession> = {}): ActivitySession {
  return {
    ...emptySession,
    cognitiveAnswers: {},
    cognitiveWords: ["apple", "chair", "river"],
    reasoningAnswers: ["12", "30", "20"],
    reasoningQuestions: ["What is 5 + 7?", "How much is 3 × 10?", "What number comes next?"],
    cognitiveDetails: {},
    cognitive_score: null,
    ...overrides,
  };
}

describe("cognitive scoring helpers", () => {
  it("maps the Indian calendar months to the requested seasons", () => {
    expect([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2].map(seasonForIndianMonth)).toEqual([
      "Summer",
      "Summer",
      "Summer",
      "Monsoon",
      "Monsoon",
      "Monsoon",
      "Monsoon",
      "Autumn",
      "Autumn",
      "Winter",
      "Winter",
      "Spring",
    ]);
  });

  it("counts exact answers across the sections and normalizes the total out of 37", () => {
    const today = new Date();
    const answers: Record<string, string> = {
      day: today.toLocaleDateString("en-US", { weekday: "long" }),
      month: today.toLocaleDateString("en-US", { month: "long" }),
      year: String(today.getFullYear()),
      season: seasonForIndianMonth(today.getMonth() + 1),
      city: "Pune",
      state: "Gujarat",
      country: "India",
      serial1: "93",
      serial2: "86",
      serial3: "79",
      serial4: "72",
      serial5: "65",
      sentence: "Actions speak louder than words!",
      sentencePrompt: "Actions speak louder than words.",
      letter: "B",
      letterWords: "ball bird book boat",
      animalWords: "ant bear cat dog eel fox goat",
      recall1: "apple",
      recall2: "chair",
      recall3: "river",
      reasoning1: "12",
      reasoning2: "30",
      reasoning3: "20",
    };
    const result = getCognitiveScoreDetails(answers, makeSession());
    expect(result).toMatchObject({
      orientation: 4,
      place: 3,
      serialSevens: 5,
      wordRecall: 3,
      sentenceRepetition: 2,
      letterFluency: 3,
      animalFluency: 3,
      reasoning: 6,
      total: 29,
    });
    expect(result.cognitive_score).toBe(Math.round((29 / 37) * 100));
  });

  it("accepts up to two edits for recalled words and ignores sentence case and punctuation", () => {
    expect(levenshteinDistance("apple", "aple")).toBe(1);
    expect(
      getCognitiveScoreDetails(
        {
          recall1: "aple",
          sentence: "all that glitters is not gold!",
          sentencePrompt: "All that glitters is not gold.",
        },
        makeSession(),
      ).wordRecall,
    ).toBe(1);
    expect(
      getCognitiveScoreDetails(
        {
          sentence: "ALL THAT GLITTERS IS NOT GOLD!!",
          sentencePrompt: "All that glitters is not gold.",
        },
        makeSession(),
      ).sentenceRepetition,
    ).toBe(2);
  });

  it("scores only unique fluency entries and enforces the starting letter", () => {
    const result = getCognitiveScoreDetails(
      { letter: "C", letterWords: "cat car cow cat dog", animalWords: "cat dog cat" },
      makeSession(),
    );
    expect(result.letterFluency).toBe(2);
    expect(result.animalFluency).toBe(1);
  });
});

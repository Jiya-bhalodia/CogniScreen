import { describe, expect, it } from "vitest";
import {
  validateAIScoreResponse,
  mergeAIScore,
  type AIScoreResponse,
} from "@/lib/services/aiScore";
import type { CognitiveScoreDetails } from "@/lib/services/scoringService";
const valid: AIScoreResponse = {
  word_recall: [1, 0, 1],
  sentence_score: 2,
  letter_valid: 8,
  animals_valid: 7,
  place: { city: 1, state: 1, country: 1 },
};
const local: CognitiveScoreDetails = {
  orientation: 4,
  place: 0,
  serialSevens: 5,
  wordRecall: 0,
  sentenceRepetition: 0,
  letterFluency: 0,
  animalFluency: 0,
  reasoning: 6,
  total: 15,
  cognitive_score: 41,
};
describe("AI scoring response", () => {
  it("accepts the contract and rejects out of range fields", () => {
    expect(validateAIScoreResponse(valid).success).toBe(true);
    expect(validateAIScoreResponse({ ...valid, sentence_score: 3 }).success).toBe(false);
  });
  it("merges only the AI-scored sections into the 37 point total", () => {
    const result = mergeAIScore(local, valid);
    expect(result).toMatchObject({
      orientation: 4,
      serialSevens: 5,
      reasoning: 6,
      wordRecall: 2,
      sentenceRepetition: 2,
      place: 3,
      ai_scored: true,
    });
    expect(result.total).toBe(
      result.orientation +
        result.serialSevens +
        result.reasoning +
        result.wordRecall +
        result.sentenceRepetition +
        result.place +
        result.letterFluency +
        result.animalFluency,
    );
  });
});

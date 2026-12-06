import { z } from "zod";
import type { CognitiveScoreDetails } from "./scoringService";
export const aiScoreResponseSchema = z.object({
  word_recall: z.tuple([
    z.union([z.literal(0), z.literal(1)]),
    z.union([z.literal(0), z.literal(1)]),
    z.union([z.literal(0), z.literal(1)]),
  ]),
  sentence_score: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  letter_valid: z.number().int().min(0),
  animals_valid: z.number().int().min(0),
  place: z.object({
    city: z.union([z.literal(0), z.literal(1)]),
    state: z.union([z.literal(0), z.literal(1)]),
    country: z.union([z.literal(0), z.literal(1)]),
  }),
});
export type AIScoreResponse = z.infer<typeof aiScoreResponseSchema>;
export function validateAIScoreResponse(value: unknown) {
  return aiScoreResponseSchema.safeParse(value);
}
export function mergeAIScore(local: CognitiveScoreDetails, ai: AIScoreResponse) {
  const fluency = (count: number, thresholds: number[]) =>
    Math.max(0, Math.min(7, 7 - thresholds.findIndex((t) => count > t)));
  const details = {
    ...local,
    wordRecall: ai.word_recall.reduce<number>((a, b) => a + b, 0),
    sentenceRepetition: ai.sentence_score,
    letterFluency: fluency(ai.letter_valid, [14, 10, 7, 5, 3, 1, 0]),
    animalFluency: fluency(ai.animals_valid, [16, 13, 10, 7, 5, 2, 0]),
    place: ai.place.city + ai.place.state + ai.place.country,
    total: 0,
    cognitive_score: 0,
    ai_scored: true,
  };
  details.total =
    details.orientation +
    details.place +
    details.serialSevens +
    details.wordRecall +
    details.sentenceRepetition +
    details.letterFluency +
    details.animalFluency +
    details.reasoning;
  details.cognitive_score = Math.round((details.total / 37) * 100);
  return details;
}

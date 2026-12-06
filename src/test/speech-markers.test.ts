import { describe, expect, it } from "vitest";
import { computeSpeechMarkers } from "@/routes/api.speech";
describe("computeSpeechMarkers", () => {
  it("measures words, pauses, repetitions and fillers from timestamps", () => {
    const result = computeSpeechMarkers(
      [
        { word: "Well", start: 0, end: 0.3 },
        { word: "um", start: 1, end: 1.2 },
        { word: "well", start: 1.5, end: 1.8 },
        { word: "today", start: 3.6, end: 4 },
      ],
      "Well um well today, you know.",
    );
    expect(result.word_count).toBe(4);
    expect(result.unique_words).toBe(3);
    expect(result.markers).toEqual({
      speech_rate: 60,
      long_pauses: 1,
      repetitions: 0,
      filler_words: 2,
      avg_pause: 1.25,
      total_pauses: 2,
    });
    expect(result.score).toBe(37);
  });
});

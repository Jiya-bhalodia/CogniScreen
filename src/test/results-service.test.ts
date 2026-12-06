import { describe, expect, it } from "vitest";
import { mapActivityResult } from "@/lib/services/resultsService";
describe("activity result mapping", () => {
  it("uses created_at as timestamp and maps skipped speech to zero", () => {
    expect(
      mapActivityResult({
        id: "r1",
        user_id: "u1",
        cognitive_score: 62,
        memory_score: 71,
        speech_score: null,
        transcript: null,
        details: null,
        created_at: "2026-01-02T03:04:05Z",
      }),
    ).toEqual({
      id: "r1",
      user_id: "u1",
      cognitive_score: 62,
      memory_score: 71,
      speech_score: 0,
      transcript: "",
      details: {},
      timestamp: "2026-01-02T03:04:05Z",
    });
  });
});
